const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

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

let contextos;
let payloadGravado;
let queryHandler;

beforeEach(() => {
  contextos = [
    {
      cursoId: 1,
      cursoNome: 'Técnico em Desenvolvimento de Sistemas',
      coordenadorId: 3,
      periodoId: 3,
      periodoLabel: '2026.2',
      pedagogicoIds: [4, 14]
    }
  ];
  payloadGravado = null;
  queryHandler = async () => [[]];
});

stub('config/database.js', {
  query: (...args) => queryHandler(...args),
  getConnection: async () => ({
    beginTransaction: async () => {},
    query: (...args) => queryHandler(...args),
    commit: async () => {},
    rollback: async () => {},
    release: () => {}
  })
});

stub('models/conselho.model.js', {
  create: async (campos) => {
    payloadGravado = campos;
    return { id: 99, ...campos };
  }
});
stub('models/ata.model.js', {});
stub('models/preConselho.model.js', {
  garantirLink: async () => ({ token: 'tok', ativo: true }),
  setLinkAtivo: async () => ({ token: 'tok', ativo: false }),
  transferirParaConselho: async () => ({ turmasTransferidas: 0 })
});
stub('utils/notificacoes.js', {
  notificarConselhoCriado: async () => {},
  notificarConselhoEncerrado: async () => {}
});
stub('utils/convocacao.js', {
  enviarConvocacoes: async () => {},
  enviarConvocacoesDaAlteracao: async () => {}
});
stub('middlewares/acessoConselho.js', { podeVerTodos: async () => true });

const cursoPedagogicoModel = require('../src/models/cursoPedagogico.model');
const originalFindContexto = cursoPedagogicoModel.findContextoPorTurmas;
cursoPedagogicoModel.findContextoPorTurmas = async () => contextos;

const controller = require('../src/controllers/conselho.controller');

test('somente o coordenador do curso pode criar ou agendar conselho (recusa outros perfis e outros coordenadores)', async () => {
  const { err: errPed } = await chamar(controller.create, {
    user: { id: 4, perfilId: 3 },
    body: { nome: 'Intermediário TDS', tipo: 1, status: 'em_andamento', turmaIds: [10], servidores: [] }
  });
  assert.equal(errPed?.statusCode, 403);

  const { err: errOutroCoord } = await chamar(controller.create, {
    user: { id: 5, perfilId: 2 },
    body: { nome: 'Final TDS', tipo: 2, status: 'agendado', turmaIds: [10], servidores: [] }
  });
  assert.equal(errOutroCoord?.statusCode, 403);
});

test('bloqueia a criação do conselho se algum curso/semestre não tiver servidor da Equipe Pedagógica vinculado', async () => {
  contextos = [
    {
      cursoId: 1,
      cursoNome: 'Técnico em Desenvolvimento de Sistemas',
      coordenadorId: 3,
      periodoId: 3,
      periodoLabel: '2026.2',
      pedagogicoIds: []
    }
  ];

  const { err } = await chamar(controller.create, {
    user: { id: 3, perfilId: 2 },
    body: { nome: 'Intermediário TDS', tipo: 1, status: 'em_andamento', turmaIds: [10], servidores: [] }
  });
  assert.equal(err?.statusCode, 409);
  assert.match(err.message, /Equipe Pedagógica/);
  assert.match(err.message, /2026\.2/);
});

test('coordenador cria conselho e todos os membros da Equipe Pedagógica vinculados são convocados automaticamente', async () => {
  const { err, res } = await chamar(controller.create, {
    user: { id: 3, perfilId: 2 },
    body: {
      nome: 'Intermediário TDS 2026.2',
      tipo: 1,
      status: 'em_andamento',
      turmaIds: [10],
      servidores: [{ usuarioId: 8 }]
    }
  });

  assert.equal(err, null);
  assert.equal(res.statusCode, 201);
  const idsConvocados = payloadGravado.servidores.map((s) => s.usuarioId).sort((a, b) => a - b);
  assert.deepEqual(idsConvocados, [3, 4, 8, 14]);
});

test('replaceForCursoPeriodo recusa servidores que não pertencem à Equipe Pedagógica/NAE', async () => {
  assert.equal(typeof originalFindContexto, 'function');
  queryHandler = async (sql) => {
    if (sql.includes('CREATE TABLE IF NOT EXISTS cursos_equipe_pedagogica')) return [[]];
    if (sql.includes('FROM cursos WHERE id = ?')) return [[{ id: 1 }]];
    if (sql.includes('FROM periodos WHERE id = ?')) return [[{ id: 3 }]];
    if (sql.includes('FROM usuarios u')) return [[{ id: 8, perfil_nome: 'Professor' }]];
    return [[]];
  };

  await assert.rejects(
    () => cursoPedagogicoModel.replaceForCursoPeriodo(1, 3, [8]),
    (err) => err.statusCode === 400 && /Equipe Pedagógica\/NAE/.test(err.message)
  );
});
