const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub, executar } = require('./helpers');

// Conselhos em memória: 1 aberto (final), 2 encerrado, 3 aberto (intermediário).
let conselhos;
let semParecer;
let atualizados;
let congelados;
let removidos;
let permissoes;
const presente = () => [{ usuarioId: 10, presente: true }];
beforeEach(() => {
  conselhos = {
    1: { id: 1, tipo: 2, status: 'em_andamento', servidores: presente() },
    2: { id: 2, tipo: 2, status: 'encerrado', servidores: presente() },
    3: { id: 3, tipo: 1, status: 'em_andamento', servidores: presente() }
  };
  semParecer = 0;
  atualizados = [];
  congelados = [];
  removidos = [];
  permissoes = ['conselhos.ver'];
});

stub('middlewares/autorizar.js', { permissoesDe: async () => new Set(permissoes) });
stub('models/cursoPedagogico.model.js', { findContextoPorTurmas: async () => [] });
stub('models/preConselho.model.js', {
  garantirLink: async () => ({ token: 'tok', ativo: true }),
  setLinkAtivo: async () => ({ token: 'tok', ativo: false }),
  transferirParaConselho: async () => ({ turmasTransferidas: 0 })
});

stub('models/conselho.model.js', {
  findById: async (id) => conselhos[id] ?? null,
  findAll: async () => Object.values(conselhos),
  // Vinculado = convocado (o coordenador do curso vem da consulta SQL, não do stub).
  findVinculados: async (usuarioId) =>
    Object.values(conselhos).filter((c) => c.servidores.some((s) => s.usuarioId === usuarioId)),
  usuarioVinculado: async (id, usuarioId) =>
    conselhos[id] ? conselhos[id].servidores.some((s) => s.usuarioId === usuarioId) : null,
  countAlunosSemParecer: async () => semParecer,
  update: async (id, campos) => {
    atualizados.push(id);
    return { ...conselhos[id], ...campos };
  },
  remove: async (id) => {
    removidos.push(id);
    return true;
  }
});
stub('models/ata.model.js', {
  congelarAta: async (conselho, opts) => {
    congelados.push({ id: conselho.id, responsavelId: opts?.responsavelId ?? null });
    return { conselho, hashDocumento: 'hash-teste' };
  },
  // Dados mínimos de uma ata congelada, para a rota de emissão gerar o PDF de verdade.
  obterDadosAtaParaEmissao: async (conselho) => ({
    conselho: { ...conselho, nome: 'Conselho Final TDS', turmaIds: [1], servidores: [{ usuarioId: 10, presente: true }] },
    registro: {},
    encaminhamentos: [],
    numeroAta: 1,
    campus: null,
    turmas: new Map([[1, { id: 1, nome: 'TDS 2026.1' }]]),
    servidores: new Map([[10, { id: 10, siape: '1001', nome: 'Profa. Ana', cargo: 'Professor' }]]),
    alunos: new Map(),
    demandas: [],
    deliberacoes: [],
    retificacoes: [],
    abonos: [],
    coordenacao: [],
    matriculados: new Map([[1, 0]]),
    riscosPorTurma: new Map([[1, []]]),
    assinaturas: [],
    hashDocumento: 'a'.repeat(64)
  })
});
stub('utils/notificacoes.js', {
  notificarConselhoCriado: async () => {},
  notificarConselhoEncerrado: async () => {}
});

stub('utils/convocacao.js', {
  enviarConvocacoes: async () => ({ enviados: 0, semEmail: 0, falhas: 0 }),
  enviarConvocacoesDaAlteracao: async () => {}
});

const bloquearConselhoEncerrado = require('../src/middlewares/bloquearConselhoEncerrado');
const controller = require('../src/controllers/conselho.controller');

// Executa o handler do controller e devolve o erro (ou undefined se respondeu com sucesso).
function atualizar(id, body, user = { id: 10 }) {
  return new Promise((resolve) => {
    const res = { json: () => resolve(undefined), status: () => res };
    controller.update({ params: { id }, body, user }, res, resolve);
  });
}

test('conselho encerrado: rotas aninhadas recusam escrita', async () => {
  const erro = await executar(bloquearConselhoEncerrado, { method: 'POST', params: { conselhoId: 2 } });
  assert.equal(erro?.statusCode, 409);
});

test('conselho encerrado: leitura continua liberada', async () => {
  assert.equal(await executar(bloquearConselhoEncerrado, { method: 'GET', params: { conselhoId: 2 } }), undefined);
});

test('conselho aberto: rotas aninhadas aceitam escrita', async () => {
  assert.equal(await executar(bloquearConselhoEncerrado, { method: 'PUT', params: { conselhoId: 1 } }), undefined);
});

test('conselho encerrado não pode ser alterado nem reaberto', async () => {
  const erro = await atualizar(2, { status: 'em_andamento' });
  assert.equal(erro?.statusCode, 409);
  assert.deepEqual(atualizados, []);
});

test('conselho final não encerra com aluno sem parecer', async () => {
  semParecer = 3;
  const erro = await atualizar(1, { status: 'encerrado' });
  assert.equal(erro?.statusCode, 409);
  assert.match(erro.message, /3 aluno\(s\) ainda sem parecer/);
  assert.deepEqual(atualizados, []);
});

test('conselho final encerra quando todos têm parecer e congela o snapshot da ata', async () => {
  assert.equal(await atualizar(1, { status: 'encerrado' }, { id: 42 }), undefined);
  assert.deepEqual(atualizados, [1]);
  assert.deepEqual(congelados, [{ id: 1, responsavelId: 42 }]);
});

test('conselho intermediário encerra sem exigir pareceres e congela o snapshot da ata', async () => {
  semParecer = 5;
  assert.equal(await atualizar(3, { status: 'encerrado' }, { id: 7 }), undefined);
  assert.deepEqual(congelados, [{ id: 3, responsavelId: 7 }]);
});

test('conselho não encerra sem nenhum participante presente', async () => {
  conselhos[3].servidores = [{ usuarioId: 10, presente: false }, { usuarioId: 11, presente: null }];
  const erro = await atualizar(3, { status: 'encerrado' });
  assert.equal(erro?.statusCode, 409);
  assert.match(erro.message, /presença/);
  assert.deepEqual(congelados, []);

  // Presença enviada no mesmo PUT do encerramento vale.
  assert.equal(await atualizar(3, { status: 'encerrado', servidores: [{ usuarioId: 10, presente: true }] }), undefined);
});

test('presente omitido no corpo mantém a presença já gravada ao encerrar', async () => {
  assert.equal(await atualizar(3, { status: 'encerrado', servidores: [{ usuarioId: 10 }] }), undefined);
  assert.deepEqual(congelados, [{ id: 3, responsavelId: 10 }]);
});

test('conselho encerrado não pode ser excluído; aberto pode', async () => {
  const excluir = (id) =>
    new Promise((resolve) => {
      const res = { json: () => resolve(undefined), send: () => resolve(undefined), status: () => res, end: () => resolve(undefined) };
      controller.remove({ params: { id }, user: { id: 10 } }, res, resolve);
    });
  const erro = await excluir(2);
  assert.equal(erro?.statusCode, 409);
  assert.deepEqual(removidos, []);
  assert.equal(await excluir(3), undefined);
  assert.deepEqual(removidos, [3]);
});

test('atualizar conselho sem encerrar não congela a ata', async () => {
  assert.equal(await atualizar(1, { nome: 'Novo nome' }), undefined);
  assert.deepEqual(congelados, []);
});

test('validação do local: presencial exige local, remoto exige link http(s)', async () => {
  const { validateCreate } = require('../src/validators/conselho.validator');
  const base = { nome: 'C', tipo: 1 };
  const erro = async (extra) => (await executar(validateCreate, { body: { ...base, ...extra } }))?.details ?? [];

  assert.deepEqual(await erro({ modalidade: 'presencial', local: 'Sala 1' }), []);
  assert.deepEqual(await erro({ modalidade: 'remoto', linkReuniao: 'https://meet.google.com/x' }), []);
  assert.ok((await erro({ modalidade: 'presencial' })).some((e) => e.includes('local')));
  assert.ok((await erro({ modalidade: 'remoto' })).some((e) => e.includes('link')));
  assert.ok((await erro({ modalidade: 'hibrido', local: 'Sala 1' })).some((e) => e.includes('link')));
  assert.ok((await erro({ modalidade: 'remoto', linkReuniao: 'javascript:alert(1)' })).some((e) => e.includes('http')));
  assert.ok((await erro({ modalidade: 'virtual' })).some((e) => e.includes('modalidade')));
});

test('emissão da ata: conselho encerrado gera PDF; aberto responde 409', async () => {
  const { PassThrough } = require('node:stream');

  const emitir = (id) =>
    new Promise((resolve) => {
      const res = new PassThrough();
      const cabecalhos = {};
      const partes = [];
      res.setHeader = (nome, valor) => {
        cabecalhos[nome] = valor;
      };
      res.on('data', (parte) => partes.push(parte));
      res.on('end', () => resolve({ erro: null, cabecalhos, corpo: Buffer.concat(partes) }));
      controller.ata({ params: { id }, query: {}, user: { id: 10 } }, res, (erro) => resolve({ erro }));
    });

  const ok = await emitir(2);
  assert.equal(ok.erro, null);
  assert.equal(ok.cabecalhos['Content-Type'], 'application/pdf');
  assert.equal(ok.corpo.subarray(0, 5).toString(), '%PDF-');

  const aberto = await emitir(1);
  assert.equal(aberto.erro?.statusCode, 409);
});

test('listagem: sem conselhos.ver_todos, só os conselhos em que foi convocado', async () => {
  conselhos[3].servidores = [{ usuarioId: 20, presente: null }];
  const listar = (user) =>
    new Promise((resolve) => controller.getAll({ user }, { json: (corpo) => resolve(corpo.data.map((c) => c.id)) }, resolve));

  assert.deepEqual(await listar({ id: 10 }), [1, 2]);
  assert.deepEqual(await listar({ id: 20 }), [3]);
  permissoes = ['conselhos.ver', 'conselhos.ver_todos'];
  assert.deepEqual(await listar({ id: 20 }), [1, 2, 3]);
});

test('acesso a um conselho: 403 sem vínculo, 404 segue para a rota, ver_todos libera', async () => {
  const { exigirAcessoConselho } = require('../src/middlewares/acessoConselho');
  const acessar = (id, user) => new Promise((resolve) => exigirAcessoConselho({ user }, {}, resolve, id));

  assert.equal(await acessar(1, { id: 10 }), undefined);
  assert.equal((await acessar(1, { id: 99 }))?.statusCode, 403);
  assert.equal(await acessar(404, { id: 99 }), undefined);
  permissoes = ['conselhos.ver', 'conselhos.ver_todos'];
  assert.equal(await acessar(1, { id: 99 }), undefined);
});
