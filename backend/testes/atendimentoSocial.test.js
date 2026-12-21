const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub, executar } = require('./helpers');
const { CONCESSOES, CHAVES } = require('../src/utils/rbac');

// Banco falso: responde pelo texto da consulta. funcoesDoUsuario simula usuarios_funcoes.
let funcoesDoUsuario = [];
let linhasResumo = [];
const consultas = [];
stub('config/database.js', {
  query: async (sql, params) => {
    consultas.push({ sql, params });
    if (/^\s*CREATE TABLE/i.test(sql)) return [[]];
    if (sql.includes('COUNT(*) AS total FROM perfis_permissoes')) return [[{ total: 1 }]];
    if (sql.includes('FROM perfis_permissoes_aplicadas')) return [CONCESSOES.map((c) => ({ permissao: c.id }))];
    if (sql.includes('JOIN perfis_permissoes pp')) return [[{ permissao: 'conselhos.ver', perfil: 'Servidor Geral' }]];
    if (sql.includes('FROM usuarios_funcoes')) {
      return [funcoesDoUsuario.filter((nome) => params[1].includes(nome)).map((nome) => ({ nome }))];
    }
    if (sql.includes('FROM atendimentos_sociais a') && sql.includes('conselhos_turmas')) return [linhasResumo];
    throw new Error(`consulta inesperada: ${sql}`);
  }
});

const rbacModel = require('../src/models/rbac.model');
const atendimentoSocialModel = require('../src/models/atendimentoSocial.model');
const { validateCreate, validateUpdate } = require('../src/validators/atendimentoSocial.validator');

test('a permissão do Atendimento Social vem da função Assistente Social, não do perfil', async () => {
  funcoesDoUsuario = ['Professor(a)'];
  assert.deepEqual(await rbacModel.findPermissoesDoUsuario(7), ['conselhos.ver']);

  funcoesDoUsuario = ['Assistente Social'];
  assert.deepEqual(await rbacModel.findPermissoesDoUsuario(7), ['conselhos.ver', 'atendimento_social.registrar']);
});

test('atendimento_social.registrar fica fora do catálogo: não pode ser dada a um perfil', () => {
  assert.equal(CHAVES.has('atendimento_social.registrar'), false);
});

const VALIDO = {
  alunoId: 5,
  dataAtendimento: '2026-03-10',
  modalidade: 'presencial',
  motivo: 'Questões familiares',
  descricao: 'Relato da demanda',
  duvidas: ''
};

const validar = async (middleware, body) => (await executar(middleware, { body }))?.details ?? [];

test('formulário completo é aceito', async () => {
  assert.deepEqual(await validar(validateCreate, VALIDO), []);
});

test('campos obrigatórios, opções fixas e data não futura', async () => {
  const erros = await validar(validateCreate, {});
  assert.equal(erros.length, 5);

  assert.equal((await validar(validateCreate, { ...VALIDO, modalidade: 'carta' })).length, 1);
  assert.equal((await validar(validateCreate, { ...VALIDO, motivo: 'Qualquer coisa' })).length, 1);
  assert.equal((await validar(validateCreate, { ...VALIDO, dataAtendimento: '2026-02-30' })).length, 1);
  assert.equal((await validar(validateCreate, { ...VALIDO, dataAtendimento: '2999-01-01' })).length, 1);
});

test('motivo "Outros" exige descrever qual', async () => {
  assert.equal((await validar(validateCreate, { ...VALIDO, motivo: 'Outros' })).length, 1);
  assert.deepEqual(await validar(validateCreate, { ...VALIDO, motivo: 'Outros', motivoOutro: 'Moradia' }), []);
});

test('edição aceita só os campos alterados', async () => {
  assert.deepEqual(await validar(validateUpdate, { modalidade: 'online' }), []);
  assert.equal((await validar(validateUpdate, {})).length, 1);
});

test('resumo do conselho: por aluno, sem descrição, dúvidas nem texto de "Outros"', async () => {
  linhasResumo = [
    { aluno_id: 1, data_atendimento: '2026-04-02', modalidade: 'online', motivo: 'Outros' },
    { aluno_id: 1, data_atendimento: '2026-03-01', modalidade: 'presencial', motivo: 'Saúde e bem-estar' },
    { aluno_id: 2, data_atendimento: '2026-03-15', modalidade: 'telefonico', motivo: 'Dificuldades acadêmicas' }
  ];
  const resumo = await atendimentoSocialModel.resumoDoConselho(9);
  assert.deepEqual(resumo, [
    {
      alunoId: 1,
      total: 2,
      atendimentos: [
        { data: '2026-04-02', modalidade: 'online', motivo: 'Outros' },
        { data: '2026-03-01', modalidade: 'presencial', motivo: 'Saúde e bem-estar' }
      ]
    },
    { alunoId: 2, total: 1, atendimentos: [{ data: '2026-03-15', modalidade: 'telefonico', motivo: 'Dificuldades acadêmicas' }] }
  ]);

  const sql = consultas.findLast((c) => c.sql.includes('conselhos_turmas')).sql;
  for (const coluna of ['descricao', 'duvidas', 'motivo_outro', 'servidor_id']) {
    assert.ok(!sql.includes(coluna), `o resumo não pode ler ${coluna}`);
  }
});
