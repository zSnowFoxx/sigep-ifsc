const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub, executar } = require('./helpers');
const { PADRAO, CHAVES, SENSIVEIS } = require('../src/utils/rbac');

// Usuários de teste com as permissões da matriz inicial de cada perfil.
const PERMISSOES = {
  1: PADRAO['Coordenador de Curso'],
  2: PADRAO.Professor,
  3: PADRAO['Equipe Pedagógica/NAE'],
  4: ['conselhos.ver', 'conselhos.gerenciar'] // perfil personalizado: gerencia, mas não registra
};
const CONVOCADOS = [{ usuarioId: 1, presente: null }, { usuarioId: 2, presente: null }];
stub('models/rbac.model.js', { findPermissoesDoUsuario: async (id) => PERMISSOES[id] ?? [] });
stub('models/conselho.model.js', {
  findById: async (id) => (id === '9' ? { id: 9, servidores: CONVOCADOS } : null),
  usuarioVinculado: async () => false
});

const { exigir, porMetodo, naEscrita, autorizarCadastroUsuario } = require('../src/middlewares/autorizar');
const autorizarAtualizacaoConselho = require('../src/middlewares/autorizarConselho');

const coordenador = { id: 1, siape: '1000' };
const professor = { id: 2, siape: '2000' };
const nae = { id: 3, siape: '3000' };
const gestorSemRegistro = { id: 4, siape: '4000' };

const status = async (middleware, req) => (await executar(middleware, { body: {}, params: {}, ...req }))?.statusCode;

test('matriz inicial só usa chaves do catálogo', () => {
  for (const [perfil, chaves] of Object.entries(PADRAO)) {
    for (const chave of chaves) assert.ok(CHAVES.has(chave), `${perfil}: ${chave}`);
  }
});

test('matriz inicial: perfis do autocadastro não têm permissões sensíveis', () => {
  for (const perfil of ['Professor', 'Servidor Geral']) {
    assert.deepEqual(PADRAO[perfil].filter((c) => SENSIVEIS.has(c)), [], perfil);
  }
});

test('exigir: recusa quem não tem a permissão e libera quem tem', async () => {
  const auditoria = exigir('auditoria.ver');
  assert.equal(await status(auditoria, { method: 'GET', user: professor }), 403);
  assert.equal(await status(auditoria, { method: 'GET', user: coordenador }), undefined);
});

test('porMetodo: atendimentos são do NAE (leitura e escrita)', async () => {
  const atendimentos = porMetodo({ leitura: 'atendimentos.ver', escrita: 'atendimentos.registrar' });
  assert.equal(await status(atendimentos, { method: 'GET', user: professor }), 403);
  assert.equal(await status(atendimentos, { method: 'GET', user: coordenador }), 403);
  assert.equal(await status(atendimentos, { method: 'GET', user: nae }), undefined);
  assert.equal(await status(atendimentos, { method: 'POST', user: nae }), undefined);
});

test('porMetodo: leitura com qualquer uma das permissões da lista', async () => {
  const encaminhamentos = porMetodo({ leitura: ['encaminhamentos.ver', 'conselhos.ver'], escrita: 'encaminhamentos.registrar' });
  assert.equal(await status(encaminhamentos, { method: 'GET', user: gestorSemRegistro }), undefined);
  assert.equal(await status(encaminhamentos, { method: 'POST', user: gestorSemRegistro }), 403);
  assert.equal(await status(encaminhamentos, { method: 'POST', user: professor }), undefined);
});

test('naEscrita: leitura pública, escrita exige a permissão', async () => {
  const cursos = naEscrita(exigir('cadastros.gerenciar'));
  assert.equal(await status(cursos, { method: 'GET' }), undefined);
  assert.equal(await status(cursos, { method: 'POST', user: professor }), 403);
  assert.equal(await status(cursos, { method: 'POST', user: coordenador }), undefined);
});

test('usuários: sem usuarios.gerenciar, só o próprio nome e e-mail', async () => {
  const proprio = { method: 'PUT', user: professor, params: { siape: '2000' } };
  assert.equal(await status(autorizarCadastroUsuario, { ...proprio, body: { nome: 'Novo', email: 'a@b.c' } }), undefined);
  for (const campo of ['perfilId', 'funcaoIds', 'senha']) {
    assert.equal(await status(autorizarCadastroUsuario, { ...proprio, body: { [campo]: 1 } }), 403, campo);
  }
  assert.equal(await status(autorizarCadastroUsuario, { method: 'PUT', user: professor, params: { siape: '1000' } }), 403);
  assert.equal(await status(autorizarCadastroUsuario, { method: 'POST', user: professor }), 403);
  assert.equal(await status(autorizarCadastroUsuario, { method: 'DELETE', user: professor, params: { siape: '1000' } }), 403);
});

test('usuários: com usuarios.gerenciar, altera o perfil de qualquer conta', async () => {
  const req = { method: 'PUT', user: nae, params: { siape: '2000' }, body: { perfilId: 1 } };
  assert.equal(await status(autorizarCadastroUsuario, req), undefined);
});

test('conselho: conselhos.registrar grava só a presença dos convocados', async () => {
  const presenca = { servidores: [{ usuarioId: 1, presente: true }, { usuarioId: 2, presente: false }] };
  assert.equal(await status(autorizarAtualizacaoConselho, { method: 'PUT', user: professor, params: { id: '9' }, body: presenca }), undefined);
});

test('conselho: sem conselhos.gerenciar não encerra nem muda participantes', async () => {
  const req = { method: 'PUT', user: professor, params: { id: '9' } };
  assert.equal(await status(autorizarAtualizacaoConselho, { ...req, body: { status: 'encerrado' } }), 403);
  const outros = { servidores: [{ usuarioId: 1 }, { usuarioId: 2 }, { usuarioId: 3 }] };
  assert.equal(await status(autorizarAtualizacaoConselho, { ...req, body: outros }), 403);
});

test('conselho: conselhos.gerenciar altera tudo, mesmo sem conselhos.registrar', async () => {
  const req = { method: 'PUT', user: gestorSemRegistro, params: { id: '9' }, body: { status: 'encerrado' } };
  assert.equal(await status(autorizarAtualizacaoConselho, req), undefined);
});

test('concessões batem com o PADRAO; só a Equipe Pedagógica/NAE vê todos os conselhos e encaminhamentos', () => {
  const { CONCESSOES } = require('../src/utils/rbac');
  assert.equal(new Set(CONCESSOES.map((c) => c.id)).size, CONCESSOES.length);
  for (const c of CONCESSOES) {
    assert.ok(CHAVES.has(c.chave), c.id);
    for (const perfil of c.perfis) assert.ok(PADRAO[perfil].includes(c.chave), `${c.id} em ${perfil}`);
  }
  for (const chave of ['alunos.ver_todos', 'conselhos.ver_todos', 'encaminhamentos.ver_todos']) {
    const com = Object.entries(PADRAO).filter(([, chaves]) => chaves.includes(chave));
    assert.deepEqual(com.map(([perfil]) => perfil), ['Equipe Pedagógica/NAE'], chave);
  }
  assert.ok(PADRAO['Equipe Pedagógica/NAE'].includes('permissoes.gerenciar'));
});

test('permissões de atendimento (conteúdo sigiloso) só cabem na Equipe Pedagógica/NAE', () => {
  const { permitidaNoPerfil } = require('../src/utils/rbac');
  for (const chave of ['atendimentos.ver', 'atendimentos.registrar']) {
    assert.equal(permitidaNoPerfil(chave, 'Equipe Pedagógica/NAE'), true);
    for (const perfil of ['Coordenador de Curso', 'Professor', 'Servidor Geral']) {
      assert.equal(permitidaNoPerfil(chave, perfil), false, `${chave} em ${perfil}`);
    }
  }
  assert.equal(permitidaNoPerfil('auditoria.ver', 'Coordenador de Curso'), true);
  // O PADRAO respeita a restrição.
  for (const [perfil, chaves] of Object.entries(PADRAO)) {
    assert.ok(chaves.every((c) => permitidaNoPerfil(c, perfil)), perfil);
  }
});

test('escopo acadêmico: ?conselhoId abre os dados de quem é convocado ou tem conselhos.ver_todos', async () => {
  const { resolverEscopoAcademico } = require('../src/middlewares/acessoAluno');
  const req = (perms, conselhoId) => ({
    user: { id: 99 },
    query: { conselhoId: String(conselhoId) },
    permissoesPromise: Promise.resolve(new Set(perms))
  });
  // Usuário 99 não é convocado no conselho 1 (stub de conselho.model deste arquivo).
  await assert.rejects(resolverEscopoAcademico(req(['conselhos.ver'], 1)), { statusCode: 403 });
  assert.deepEqual(await resolverEscopoAcademico(req(['conselhos.ver', 'conselhos.ver_todos'], 1)), {
    verTodos: false,
    usuarioId: 99,
    conselhoId: 1
  });
});
