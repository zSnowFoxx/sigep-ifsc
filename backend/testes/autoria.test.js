const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

// Registro docente 1 é do docente 10; acompanhamento 1 é do autor 10, o 2 é do sistema (sem autor).
// Encaminhamento 1 está aberto; o 2, finalizado.
let alterados;
let permissoes;
beforeEach(() => {
  alterados = [];
  permissoes = [];
  criados = [];
});

stub('models/rbac.model.js', { findPermissoesDoUsuario: async () => permissoes });
stub('models/conselho.model.js', { findById: async (id) => ({ id }) });
stub('models/registroDocente.model.js', {
  FIELDS: ['titulo'],
  findOne: async (conselhoId, id) => (Number(id) === 1 ? { id: 1, docente_id: 10 } : null),
  update: async (conselhoId, id) => {
    alterados.push(['registro', id]);
    return { id };
  },
  remove: async (conselhoId, id) => {
    if (Number(id) !== 1) return false;
    alterados.push(['registro-removido', id]);
    return true;
  }
});

// Envolvidos (no banco, a regra é a consulta SQL do model): 1 é do usuário 10, 2 do usuário 20.
const encaminhamentos = { 1: { id: 1, status: 'em_andamento' }, 2: { id: 2, status: 'finalizado' } };
const envolvidos = { 1: [10], 2: [10, 20] };
let criados;
stub('models/encaminhamento.model.js', {
  FIELDS: ['status'],
  findById: async (id) => encaminhamentos[id] ?? null,
  findAll: async () => Object.values(encaminhamentos),
  findEnvolvidos: async (usuarioId) => Object.values(encaminhamentos).filter((e) => envolvidos[e.id].includes(usuarioId)),
  usuarioEnvolvido: async (id, usuarioId) => (encaminhamentos[id] ? envolvidos[id].includes(usuarioId) : null),
  create: async (dados) => {
    criados.push(dados);
    return { id: 3, ...dados };
  },
  update: async (id) => {
    alterados.push(['encaminhamento', id]);
    return encaminhamentos[id];
  },
  remove: async (id) => {
    alterados.push(['encaminhamento-removido', id]);
    return true;
  }
});
stub('models/acompanhamento.model.js', {
  FIELDS: ['relato'],
  findAll: async () => [{ encaminhamento_id: 1 }, { encaminhamento_id: 2 }],
  findAllByEncaminhamentos: async (ids) => ids.map((id) => ({ encaminhamento_id: id })),
  findOne: async (encaminhamentoId, id) => ({ 1: { id: 1, autor_id: 10 }, 2: { id: 2, autor_id: null } })[id] ?? null,
  create: async () => ({ id: 9 }),
  update: async (encaminhamentoId, id) => {
    alterados.push(['acompanhamento', id]);
    return { id };
  },
  remove: async (encaminhamentoId, id) => {
    alterados.push(['acompanhamento-removido', id]);
    return true;
  }
});
stub('utils/notificacoes.js', { notificarEncaminhamentoCriado: async () => {} });

const registros = require('../src/controllers/registroDocente.controller');
const acompanhamentos = require('../src/controllers/acompanhamento.controller');
const encaminhamentoCtrl = require('../src/controllers/encaminhamento.controller');

// Executa o handler e devolve o erro (ou undefined se respondeu com sucesso).
function chamar(handler, params, user = { id: 10 }, body = {}) {
  return new Promise((resolve) => {
    const fim = () => resolve(undefined);
    const res = { json: fim, send: fim, end: fim, status: () => res };
    handler({ params, body, user }, res, resolve);
  });
}

test('registro docente: só o autor altera ou exclui', async () => {
  assert.equal(await chamar(registros.update, { conselhoId: 1, id: 1 }), undefined);
  assert.equal((await chamar(registros.update, { conselhoId: 1, id: 1 }, { id: 99 }))?.statusCode, 403);
  assert.equal((await chamar(registros.remove, { conselhoId: 1, id: 1 }, { id: 99 }))?.statusCode, 403);
  assert.deepEqual(alterados, [['registro', 1]]);
});

test('registro docente: quem gerencia conselhos corrige o de outro docente', async () => {
  permissoes = ['conselhos.gerenciar'];
  assert.equal(await chamar(registros.remove, { conselhoId: 1, id: 1 }, { id: 99 }), undefined);
  assert.deepEqual(alterados, [['registro-removido', 1]]);
});

test('registro docente inexistente continua 404', async () => {
  assert.equal((await chamar(registros.update, { conselhoId: 1, id: 5 }))?.statusCode, 404);
  assert.equal((await chamar(registros.remove, { conselhoId: 1, id: 5 }))?.statusCode, 404);
});

test('acompanhamento: só o autor altera; o do sistema não muda', async () => {
  assert.equal(await chamar(acompanhamentos.update, { encaminhamentoId: 1, id: 1 }), undefined);
  assert.equal((await chamar(acompanhamentos.update, { encaminhamentoId: 1, id: 1 }, { id: 99 }))?.statusCode, 403);
  assert.equal((await chamar(acompanhamentos.remove, { encaminhamentoId: 1, id: 2 }))?.statusCode, 403);
  assert.deepEqual(alterados, [['acompanhamento', 1]]);
});

test('encaminhamento finalizado: histórico e encaminhamento ficam congelados', async () => {
  assert.equal((await chamar(acompanhamentos.create, { encaminhamentoId: 2 }))?.statusCode, 409);
  assert.equal((await chamar(acompanhamentos.update, { encaminhamentoId: 2, id: 1 }))?.statusCode, 409);
  assert.equal((await chamar(encaminhamentoCtrl.update, { id: 2 }, { id: 10 }, { status: 'em_andamento' }))?.statusCode, 409);
  assert.equal((await chamar(encaminhamentoCtrl.remove, { id: 2 }))?.statusCode, 409);
  assert.deepEqual(alterados, []);

  // Aberto continua aceitando relato novo.
  assert.equal(await chamar(acompanhamentos.create, { encaminhamentoId: 1 }), undefined);
});

// Devolve o corpo da resposta (data) ou o erro.
function dados(handler, req) {
  return new Promise((resolve) => {
    const res = { json: (corpo) => resolve(corpo.data), status: () => res };
    handler(req, res, resolve);
  });
}

test('encaminhamentos: sem ver_todos, lista e histórico só dos envolvidos', async () => {
  const ids = async (user) => (await dados(encaminhamentoCtrl.getAll, { user })).map((e) => e.id);
  const historico = async (user) =>
    (await dados(acompanhamentos.getAllFromAllEncaminhamentos, { user })).map((a) => a.encaminhamento_id);

  assert.deepEqual(await ids({ id: 20 }), [2]);
  assert.deepEqual(await historico({ id: 20 }), [2]);
  assert.deepEqual(await ids({ id: 99 }), []);
  permissoes = ['encaminhamentos.ver_todos'];
  assert.deepEqual(await ids({ id: 99 }), [1, 2]);
  assert.deepEqual(await historico({ id: 99 }), [1, 2]);
});

test('encaminhamento: 403 sem envolvimento, inexistente segue para o 404, ver_todos libera', async () => {
  const { exigirAcessoEncaminhamento } = require('../src/middlewares/acessoEncaminhamento');
  const acessar = (id, user) => new Promise((resolve) => exigirAcessoEncaminhamento({ user }, {}, resolve, id));

  assert.equal(await acessar(1, { id: 10 }), undefined);
  assert.equal((await acessar(1, { id: 20 }))?.statusCode, 403);
  assert.equal(await acessar(404, { id: 20 }), undefined);
  permissoes = ['encaminhamentos.ver_todos'];
  assert.equal(await acessar(1, { id: 20 }), undefined);
});

test('encaminhamento novo guarda quem o abriu, que não vem do corpo', async () => {
  await chamar(encaminhamentoCtrl.create, {}, { id: 20 }, { criadoPor: 1 });
  assert.equal(criados[0].criadoPor, 20);
});
