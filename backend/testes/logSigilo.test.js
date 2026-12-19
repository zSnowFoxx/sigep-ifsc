const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

let permissoes;
let filtrosRecebidos;
beforeEach(() => {
  permissoes = ['auditoria.ver'];
  filtrosRecebidos = null;
});

const logs = [
  { id_log: 1, tabela_afetada: 'atendimentos', dados_anteriores: null, dados_novos: { relato: 'conteúdo sigiloso' } },
  { id_log: 2, tabela_afetada: 'cursos', dados_anteriores: null, dados_novos: { nome: 'TDS' } }
];
stub('middlewares/autorizar.js', { permissoesDe: async () => new Set(permissoes) });
stub('models/logAuditoria.model.js', {
  findAll: async (filtros) => {
    filtrosRecebidos = filtros;
    return { itens: logs, total: 2, pagina: 1, limite: 50 };
  },
  findById: async (id) => logs.find((l) => l.id_log === Number(id)) ?? null
});

const controller = require('../src/controllers/logAuditoria.controller');
const responder = (handler, req) =>
  new Promise((resolve) => handler({ filtros: {}, params: {}, ...req }, { json: (c) => resolve(c.data) }, resolve));

test('log de auditoria: sem atendimentos.ver, o evento aparece mas sem o conteúdo sigiloso', async () => {
  const { itens } = await responder(controller.getAll, {});
  assert.deepEqual(filtrosRecebidos.tabelasOcultas, ['atendimentos']);
  assert.equal(itens[0].dados_novos, null);
  assert.equal(itens[0].sigiloso, true);
  assert.deepEqual(itens[1].dados_novos, { nome: 'TDS' });

  const detalhe = await responder(controller.getById, { params: { id: 1 } });
  assert.equal(detalhe.dados_novos, null);
});

test('log de auditoria: com atendimentos.ver, o conteúdo aparece', async () => {
  permissoes = ['auditoria.ver', 'atendimentos.ver'];
  const { itens } = await responder(controller.getAll, {});
  assert.deepEqual(filtrosRecebidos.tabelasOcultas, []);
  assert.equal(itens[0].dados_novos.relato, 'conteúdo sigiloso');
});
