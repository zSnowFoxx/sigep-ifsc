const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub, executar } = require('./helpers');

// Usuário 1 é gestor (Coordenador de Curso); usuário 2 é Professor.
const PERFIS = { 1: 'Coordenador de Curso', 2: 'Professor' };
stub('models/user.model.js', { findPerfilNomeById: async (id) => PERFIS[id] ?? null });

const { exigirGestaoNaEscrita, exigirGestaoOuProprioUsuario } = require('../src/middlewares/exigirGestao');

const gestor = { id: 1, siape: '1000' };
const professor = { id: 2, siape: '2000' };

test('cadastros: leitura liberada para qualquer perfil', async () => {
  assert.equal(await executar(exigirGestaoNaEscrita, { method: 'GET', user: professor }), undefined);
});

test('cadastros: escrita recusada para quem não é gestor', async () => {
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const erro = await executar(exigirGestaoNaEscrita, { method, user: professor, body: {} });
    assert.equal(erro?.statusCode, 403, method);
  }
});

test('cadastros: escrita liberada para gestor', async () => {
  assert.equal(await executar(exigirGestaoNaEscrita, { method: 'POST', user: gestor, body: {} }), undefined);
});

test('usuários: não gestor edita o próprio nome e e-mail', async () => {
  const req = { method: 'PUT', user: professor, params: { siape: '2000' }, body: { nome: 'Novo', email: 'a@b.c' } };
  assert.equal(await executar(exigirGestaoOuProprioUsuario, req), undefined);
});

test('usuários: não gestor não muda o próprio perfil, funções ou senha', async () => {
  for (const campo of ['perfilId', 'funcaoIds', 'senha']) {
    const req = { method: 'PUT', user: professor, params: { siape: '2000' }, body: { [campo]: 1 } };
    const erro = await executar(exigirGestaoOuProprioUsuario, req);
    assert.equal(erro?.statusCode, 403, campo);
  }
});

test('usuários: não gestor não altera, cria nem exclui outros usuários', async () => {
  const outros = [
    { method: 'PUT', params: { siape: '1000' }, body: { nome: 'X' } },
    { method: 'POST', params: {}, body: {} },
    { method: 'DELETE', params: { siape: '1000' }, body: {} }
  ];
  for (const req of outros) {
    const erro = await executar(exigirGestaoOuProprioUsuario, { ...req, user: professor });
    assert.equal(erro?.statusCode, 403, req.method);
  }
});

test('usuários: gestor altera o perfil de qualquer usuário', async () => {
  const req = { method: 'PUT', user: gestor, params: { siape: '2000' }, body: { perfilId: 1 } };
  assert.equal(await executar(exigirGestaoOuProprioUsuario, req), undefined);
});
