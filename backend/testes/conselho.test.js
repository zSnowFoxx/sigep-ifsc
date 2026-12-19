const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub, executar } = require('./helpers');

// Conselhos em memória: 1 aberto (final), 2 encerrado, 3 aberto (intermediário).
let conselhos;
let semParecer;
let atualizados;
let congelados;
beforeEach(() => {
  conselhos = {
    1: { id: 1, tipo: 2, status: 'em_andamento' },
    2: { id: 2, tipo: 2, status: 'encerrado' },
    3: { id: 3, tipo: 1, status: 'em_andamento' }
  };
  semParecer = 0;
  atualizados = [];
  congelados = [];
});

stub('models/conselho.model.js', {
  findById: async (id) => conselhos[id] ?? null,
  countAlunosSemParecer: async () => semParecer,
  update: async (id, campos) => {
    atualizados.push(id);
    return { ...conselhos[id], ...campos };
  }
});
stub('models/ata.model.js', {
  congelarAta: async (conselho, opts) => {
    congelados.push({ id: conselho.id, responsavelId: opts?.responsavelId ?? null });
    return { conselho, hashDocumento: 'hash-teste' };
  }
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
