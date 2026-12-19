const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { stub } = require('./helpers');

const HASH_SENHA = bcrypt.hashSync('segredo123', 4);
const HASH_ATA = 'a'.repeat(64);

let conselhos;
let usuarios;
let assinaturas;
let logs;

beforeEach(() => {
  conselhos = {
    1: {
      id: 1,
      nome: 'Conselho Intermediário TDS',
      tipo: 1,
      status: 'em_andamento',
      turmaIds: [1],
      servidores: [{ usuarioId: 10, presente: true }]
    },
    2: {
      id: 2,
      nome: 'Conselho Final TDS',
      tipo: 2,
      status: 'encerrado',
      data_realizacao: '2026-06-15T14:00:00.000Z',
      turmaIds: [1],
      servidores: [
        { usuarioId: 10, presente: true }, // professor presente
        { usuarioId: 20, presente: false }, // coordenador ausente
        { usuarioId: 30, presente: null }, // presença não registrada
        { usuarioId: 40, presente: true } // coordenador presente
      ]
    }
  };
  usuarios = {
    10: { id: 10, siape: '1001', nome: 'Profa. Ana', cargo: 'Professor', senha: HASH_SENHA },
    20: { id: 20, siape: '2001', nome: 'Coord. Ausente', cargo: 'Coordenador de Curso', senha: HASH_SENHA },
    30: { id: 30, siape: '3001', nome: 'Prof. Sem Presença', cargo: 'Professor', senha: HASH_SENHA },
    40: { id: 40, siape: '4001', nome: 'Coord. Presente', cargo: 'Coordenador de Curso', senha: HASH_SENHA },
    99: { id: 99, siape: '9999', nome: 'Servidor Externo', cargo: 'Coordenador de Curso', senha: HASH_SENHA }
  };
  assinaturas = [];
  logs = [];
});

function montarSnapshot(conselho) {
  return {
    conselho,
    registro: { inicio: '2026-06-15T14:00:00.000Z', encerramento: '2026-06-15T15:10:00.000Z', responsavel: { id: 20, nome: 'Coord. Ausente' } },
    encaminhamentos: [],
    numeroAta: 1,
    campus: 'São José',
    turmas: new Map([[1, { id: 1, nome: 'TDS 2026.1' }]]),
    servidores: new Map(
      Object.values(usuarios).map((u) => [u.id, { id: u.id, siape: u.siape, nome: u.nome, cargo: u.cargo }])
    ),
    alunos: new Map(),
    demandas: [],
    deliberacoes: [],
    retificacoes: [],
    abonos: [],
    coordenacao: [{ turma_id: 1, curso: 'TDS', coordenador_id: 20, coordenador: 'Coord. Ausente', periodo: '2026.1' }],
    matriculados: new Map([[1, 25]]),
    riscosPorTurma: new Map([[1, []]]),
    hashDocumento: HASH_ATA,
    geradaEm: '2026-06-15T15:10:00.000Z'
  };
}

stub('models/conselho.model.js', {
  findById: async (id) => conselhos[Number(id)] ?? null
});
stub('models/user.model.js', {
  findWithPasswordById: async (id) => usuarios[id] ?? null
});
stub('models/ataAssinatura.model.js', {
  findByConselho: async (conselhoId) => assinaturas.filter((a) => a.conselho_id === conselhoId),
  findByConselhoAndUsuario: async (conselhoId, usuarioId) =>
    assinaturas.find((a) => a.conselho_id === conselhoId && a.usuario_id === usuarioId) ?? null,
  create: async ({ conselhoId, usuarioId, hashDocumento, codigoVerificacao, enderecoIp, userAgent }) => {
    const u = usuarios[usuarioId];
    const registro = {
      id: assinaturas.length + 1,
      conselho_id: conselhoId,
      usuario_id: usuarioId,
      assinado_em: '2026-06-15T16:00:00.000Z',
      hash_documento: hashDocumento,
      codigo_verificacao: codigoVerificacao,
      endereco_ip: enderecoIp,
      user_agent: userAgent,
      nome: u.nome,
      siape: u.siape,
      cargo: u.cargo
    };
    assinaturas.push(registro);
    return registro;
  }
});
stub('models/ata.model.js', {
  congelarAta: async (conselho) => montarSnapshot(conselho),
  obterDadosAtaParaEmissao: async (conselho) => ({
    ...montarSnapshot(conselho),
    assinaturas: assinaturas.filter((a) => a.conselho_id === conselho.id)
  })
});
stub('utils/auditoria.js', {
  origemDaRequisicao: () => ({ enderecoIp: '127.0.0.1', userAgent: 'node-test' }),
  registrarLog: async (_req, entry) => {
    logs.push(entry);
  }
});
stub('models/notificacao.model.js', {
  marcarPorChave: async () => {}
});
stub('utils/notificacoes.js', {
  notificarAtaTotalmenteAssinada: async () => {}
});

const controller = require('../src/controllers/ataAssinatura.controller');
const gerarAtaPdf = require('../src/utils/ataPdfModerno');

function chamar(handler, req) {
  return new Promise((resolve) => {
    let statusCode = 200;
    const res = {
      status(code) {
        statusCode = code;
        return res;
      },
      json(body) {
        resolve({ statusCode, body, erro: null });
      }
    };
    handler({ params: {}, body: {}, get: () => 'node-test', ip: '127.0.0.1', ...req }, res, (erro) =>
      resolve({ statusCode: erro?.statusCode ?? 500, body: null, erro })
    );
  });
}

test('recusa assinatura em conselho ainda não encerrado', async () => {
  const r = await chamar(controller.assinar, {
    params: { conselhoId: '1' },
    user: { id: 10 },
    body: { senha: 'segredo123' }
  });
  assert.equal(r.statusCode, 409);
});

test('coordenador ausente não pode assinar a ata', async () => {
  const r = await chamar(controller.assinar, {
    params: { conselhoId: '2' },
    user: { id: 20 },
    body: { senha: 'segredo123' }
  });
  assert.equal(r.statusCode, 403);
  assert.match(r.erro.message, /presentes/);
});

test('membro sem presença registrada ou externo não pode assinar', async () => {
  for (const id of [30, 99]) {
    const r = await chamar(controller.assinar, {
      params: { conselhoId: '2' },
      user: { id },
      body: { senha: 'segredo123' }
    });
    assert.equal(r.statusCode, 403);
  }
});

test('senha incorreta retorna 400 (sem derrubar sessão) e registra auditoria sem senha', async () => {
  const r = await chamar(controller.assinar, {
    params: { conselhoId: '2' },
    user: { id: 10 },
    body: { senha: 'errada' }
  });
  assert.equal(r.statusCode, 400);
  assert.equal(r.erro.message, 'Senha incorreta');
  assert.equal(assinaturas.length, 0);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].acao, 'ASSINATURA_FALHA');
  assert.equal(logs[0].novos.senha, undefined);
});

test('membro presente assina com sucesso e não pode assinar duas vezes', async () => {
  const r1 = await chamar(controller.assinar, {
    params: { conselhoId: '2' },
    user: { id: 10 },
    body: { senha: 'segredo123' }
  });
  assert.equal(r1.statusCode, 201);
  assert.equal(r1.body.data.hashDocumento, HASH_ATA);
  assert.match(r1.body.data.codigoVerificacao, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);

  const r2 = await chamar(controller.assinar, {
    params: { conselhoId: '2' },
    user: { id: 10 },
    body: { senha: 'segredo123' }
  });
  assert.equal(r2.statusCode, 409);
});

test('listagem de assinaturas traz apenas membros presentes e reflete status do usuário', async () => {
  await chamar(controller.assinar, {
    params: { conselhoId: '2' },
    user: { id: 10 },
    body: { senha: 'segredo123' }
  });

  const visaoAna = await chamar(controller.getByConselho, { params: { conselhoId: '2' }, user: { id: 10 } });
  assert.equal(visaoAna.statusCode, 200);
  assert.equal(visaoAna.body.data.totalPresentes, 2);
  assert.equal(visaoAna.body.data.totalAssinadas, 1);
  assert.equal(visaoAna.body.data.usuarioPodeAssinar, true);
  assert.equal(visaoAna.body.data.usuarioJaAssinou, true);
  assert.deepEqual(
    visaoAna.body.data.membros.map((m) => m.usuarioId),
    [10, 40]
  );

  const visaoCoordAusente = await chamar(controller.getByConselho, { params: { conselhoId: '2' }, user: { id: 20 } });
  assert.equal(visaoCoordAusente.body.data.usuarioPodeAssinar, false);
  assert.equal(visaoCoordAusente.body.data.usuarioJaAssinou, false);
});

test('gerador de PDF produz documento válido com assinaturas eletrônicas', async () => {
  await chamar(controller.assinar, {
    params: { conselhoId: '2' },
    user: { id: 10 },
    body: { senha: 'segredo123' }
  });
  const dados = {
    ...montarSnapshot(conselhos[2]),
    assinaturas
  };

  for (const gerar of [gerarAtaPdf]) {
    const buffer = await new Promise((resolve, reject) => {
      const chunks = [];
      const doc = gerar(dados);
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc.end();
    });
    assert.ok(buffer.length > 500);
    assert.equal(buffer.subarray(0, 5).toString('ascii'), '%PDF-');
  }
});
