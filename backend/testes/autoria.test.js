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

const encaminhamentos = { 1: { id: 1, status: 'em_andamento' }, 2: { id: 2, status: 'finalizado' } };
stub('models/encaminhamento.model.js', {
  FIELDS: ['status'],
  findById: async (id) => encaminhamentos[id] ?? null,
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
