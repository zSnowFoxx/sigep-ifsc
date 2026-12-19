const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

let permissoes;
let conselhoVinculado;
let alunoVisivel;
let notaVisivel;
let disciplinaVisivel;
let turmaVisivel;
let diarioVisivel;
let escopoRecebido;

beforeEach(() => {
  permissoes = [];
  conselhoVinculado = false;
  alunoVisivel = false;
  notaVisivel = false;
  disciplinaVisivel = false;
  turmaVisivel = false;
  diarioVisivel = false;
  escopoRecebido = null;
});

stub('middlewares/autorizar.js', {
  permissoesDe: async () => new Set(permissoes)
});

stub('models/conselho.model.js', {
  usuarioVinculado: async () => conselhoVinculado
});

stub('models/aluno.model.js', {
  findAll: async (escopo) => {
    escopoRecebido = escopo;
    return [{ id: 1, nome: 'Aluno Teste', turmaIds: [10] }];
  },
  findById: async (id) => (Number(id) === 1 ? { id: 1, nome: 'Aluno Teste', turmaIds: [10] } : null),
  usuarioPodeVer: async (_id, escopo) => {
    escopoRecebido = escopo;
    return alunoVisivel;
  }
});

stub('models/notaFrequencia.model.js', {
  FIELDS: [],
  findAll: async (escopo) => {
    escopoRecebido = escopo;
    return [];
  },
  findById: async (id) => (Number(id) === 5 ? { id: 5, matricula_id: 1, diario_id: 2 } : null),
  usuarioPodeVer: async (_id, escopo) => {
    escopoRecebido = escopo;
    return notaVisivel;
  }
});

stub('models/disciplina.model.js', {
  findAll: async (escopo) => {
    escopoRecebido = escopo;
    return [{ id: 10, nome: 'Algoritmos', curso_id: 1 }];
  },
  findById: async (id) => (Number(id) === 10 ? { id: 10, nome: 'Algoritmos', curso_id: 1 } : null),
  usuarioPodeVer: async (_id, escopo) => {
    escopoRecebido = escopo;
    return disciplinaVisivel;
  }
});

stub('models/turma.model.js', {
  findAll: async (escopo) => {
    escopoRecebido = escopo;
    return [{ id: 20, nome: 'TDS 1ª Fase', curso_id: 1 }];
  },
  findById: async (id) => (Number(id) === 20 ? { id: 20, nome: 'TDS 1ª Fase', curso_id: 1 } : null),
  usuarioPodeVer: async (_id, escopo) => {
    escopoRecebido = escopo;
    return turmaVisivel;
  }
});

stub('models/diario.model.js', {
  findAll: async (escopo) => {
    escopoRecebido = escopo;
    return [{ id: 30, codigo: 'D001', turma_id: 20 }];
  },
  findById: async (id) => (Number(id) === 30 ? { id: 30, codigo: 'D001', turma_id: 20 } : null),
  usuarioPodeVer: async (_id, escopo) => {
    escopoRecebido = escopo;
    return diarioVisivel;
  }
});

stub('models/curso.model.js', {
  findAll: async (escopo) => {
    escopoRecebido = escopo;
    return [{ id: 1, nome: 'TDS' }];
  },
  findById: async (id) => (Number(id) === 1 ? { id: 1, nome: 'TDS' } : null),
  usuarioPodeVer: async (_id, escopo) => {
    escopoRecebido = escopo;
    return turmaVisivel;
  }
});
stub('models/cursoPedagogico.model.js', { findAll: async () => [] });

const { resolverEscopoAcademico } = require('../src/middlewares/acessoAluno');
const alunoController = require('../src/controllers/aluno.controller');
const notaController = require('../src/controllers/notaFrequencia.controller');
const disciplinaController = require('../src/controllers/disciplina.controller');
const turmaController = require('../src/controllers/turma.controller');
const diarioController = require('../src/controllers/diario.controller');
const cursoController = require('../src/controllers/curso.controller');

function chamar(handler, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve({ err: null, res: this });
        return this;
      }
    };
    handler(req, res, (err) => resolve({ err, res }));
  });
}

test('usuário com alunos.ver_todos (Equipe Pedagógica/NAE) tem visão irrestrita', async () => {
  permissoes = ['alunos.ver_todos'];
  const escopo = await resolverEscopoAcademico({ user: { id: 4 }, query: {} });
  assert.deepEqual(escopo, { verTodos: true, usuarioId: null, conselhoId: null });
});

test('professor/coordenador sem alunos.ver_todos recebe escopo restrito ao próprio usuarioId', async () => {
  const escopo = await resolverEscopoAcademico({ user: { id: 8 }, query: {} });
  assert.deepEqual(escopo, { verTodos: false, usuarioId: 8, conselhoId: null });
});

test('com conselhoId na query: libera escopo do conselho se convocado e recusa com 403 se não convocado', async () => {
  conselhoVinculado = true;
  const escopo = await resolverEscopoAcademico({ user: { id: 8 }, query: { conselhoId: '12' } });
  assert.deepEqual(escopo, { verTodos: false, usuarioId: 8, conselhoId: 12 });

  conselhoVinculado = false;
  await assert.rejects(
    () => resolverEscopoAcademico({ user: { id: 8 }, query: { conselhoId: '12' } }),
    (err) => err.statusCode === 403
  );
});

test('alunoController.getById retorna 403 fora do curso/disciplinas e 200 quando autorizado', async () => {
  alunoVisivel = false;
  const { err: errNegado } = await chamar(alunoController.getById, {
    user: { id: 8 },
    params: { id: '1' },
    query: {}
  });
  assert.equal(errNegado?.statusCode, 403);
  assert.equal(escopoRecebido.usuarioId, 8);

  alunoVisivel = true;
  const { err, res } = await chamar(alunoController.getById, {
    user: { id: 8 },
    params: { id: '1' },
    query: {}
  });
  assert.equal(err, null);
  assert.equal(res.statusCode, 200);
});

test('notaController.getById retorna 403 quando nota não pertence ao curso coordenado nem à disciplina lecionada', async () => {
  notaVisivel = false;
  const { err } = await chamar(notaController.getById, {
    user: { id: 8 },
    params: { id: '5' },
    query: {}
  });
  assert.equal(err?.statusCode, 403);
});

test('disciplinaController: público (autocadastro) vê todas; autenticado sem alunos.ver_todos restringe ao curso', async () => {
  const { err: errPublico, res: resPublico } = await chamar(disciplinaController.getAll, { query: {} });
  assert.equal(errPublico, null);
  assert.equal(resPublico.statusCode, 200);
  assert.equal(escopoRecebido.verTodos, true);

  disciplinaVisivel = false;
  const { err: errNegado } = await chamar(disciplinaController.getById, {
    user: { id: 8 },
    params: { id: '10' },
    query: {}
  });
  assert.equal(errNegado?.statusCode, 403);
  assert.equal(escopoRecebido.usuarioId, 8);
});

test('turmaController e diarioController retornam 403 fora dos cursos do usuário e 200 quando autorizado', async () => {
  turmaVisivel = false;
  const { err: errTurma } = await chamar(turmaController.getById, {
    user: { id: 8 },
    params: { id: '20' },
    query: {}
  });
  assert.equal(errTurma?.statusCode, 403);

  diarioVisivel = false;
  const { err: errDiario } = await chamar(diarioController.getById, {
    user: { id: 8 },
    params: { id: '30' },
    query: {}
  });
  assert.equal(errDiario?.statusCode, 403);

  diarioVisivel = true;
  const { err: errOk, res: resOk } = await chamar(diarioController.getById, {
    user: { id: 8 },
    params: { id: '30' },
    query: {}
  });
  assert.equal(errOk, null);
  assert.equal(resOk.statusCode, 200);
});

test('cursoController: público vê todos; autenticado sem alunos.ver_todos restringe aos seus cursos', async () => {
  const { res: resPub } = await chamar(cursoController.getAll, { query: {} });
  assert.equal(resPub.statusCode, 200);
  assert.equal(escopoRecebido.verTodos, true);

  turmaVisivel = false;
  const { err: errNegado } = await chamar(cursoController.getById, {
    user: { id: 3 },
    params: { id: '1' },
    query: {}
  });
  assert.equal(errNegado?.statusCode, 403);
  assert.equal(escopoRecebido.usuarioId, 3);
});
