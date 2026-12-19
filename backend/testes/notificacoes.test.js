const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

let criadas;
let emailsEnviados;
let lidas;
let todasLidas;

beforeEach(() => {
  criadas = [];
  emailsEnviados = [];
  lidas = [];
  todasLidas = [];
  process.env.EMAIL_COORDENACAO_PEDAGOGICA = 'coordenacao.pedagogica@ifsc.edu.br';
});

stub('models/notificacao.model.js', {
  findCoordenacaoPedagogica: async () => [
    { id: 4, nome: 'Equipe Pedagógica', email: 'equipe@ifsc.edu.br' },
    { id: 14, nome: 'Mariana Costa', email: 'mariana.costa@ifsc.edu.br' }
  ],
  criarEmLote: async (itens) => {
    criadas.push(...itens);
  },
  sincronizarAlertasDoUsuario: async () => {},
  findByUsuario: async (usuarioId) => ({
    naoLidas: 1,
    itens: [{ id: 1, usuarioId, tipo: 'conselho', titulo: 'Teste', mensagem: 'Msg', lida: false }]
  }),
  marcarLida: async (usuarioId, id) => {
    lidas.push({ usuarioId, id: Number(id) });
    return Number(id) === 1;
  },
  marcarTodasLidas: async (usuarioId) => {
    todasLidas.push(usuarioId);
  }
});

stub('utils/email.js', {
  enviarNotificacaoEmail: async (payload) => {
    emailsEnviados.push(payload);
    return true;
  }
});

stub('middlewares/autorizar.js', {
  permissoesDe: async () => new Set(['conselhos.ver', 'dashboard.ver'])
});

const {
  emailsDaCoordenacao,
  notificarConselhoCriado,
  notificarConselhoEncerrado,
  notificarEncaminhamentoCriado,
  notificarAtaTotalmenteAssinada
} = require('../src/utils/notificacoes');
const controller = require('../src/controllers/notificacao.controller');

function chamar(handler, req) {
  return new Promise((resolve) => {
    let statusCode = 200;
    const res = {
      status(c) {
        statusCode = c;
        return res;
      },
      json(body) {
        resolve({ statusCode, body, erro: null });
      }
    };
    handler({ params: {}, body: {}, ...req }, res, (erro) =>
      resolve({ statusCode: erro?.statusCode ?? 500, body: null, erro })
    );
  });
}

test('emailsDaCoordenacao combina variável de ambiente e e-mails do perfil pedagógico sem duplicar', () => {
  process.env.EMAIL_COORDENACAO_PEDAGOGICA = 'coordenacao.pedagogica@ifsc.edu.br, equipe@ifsc.edu.br';
  const emails = emailsDaCoordenacao([
    { email: 'equipe@ifsc.edu.br' },
    { email: 'mariana.costa@ifsc.edu.br' }
  ]);
  assert.deepEqual(emails, [
    'coordenacao.pedagogica@ifsc.edu.br',
    'equipe@ifsc.edu.br',
    'mariana.costa@ifsc.edu.br'
  ]);
});

test('notificarConselhoEncerrado notifica membros presentes no sistema e envia e-mail para a coordenação pedagógica', async () => {
  await notificarConselhoEncerrado({
    id: 7,
    nome: 'Conselho Final TDS',
    servidores: [
      { usuarioId: 2, presente: true },
      { usuarioId: 3, presente: false },
      { usuarioId: 8, presente: true }
    ]
  });

  const assinaturasNotif = criadas.filter((n) => n.tipo === 'assinatura');
  assert.deepEqual(
    assinaturasNotif.map((n) => n.usuarioId),
    [2, 8]
  );

  const coordNotif = criadas.filter((n) => n.tipo === 'conselho');
  assert.deepEqual(
    coordNotif.map((n) => n.usuarioId),
    [4, 14]
  );

  assert.equal(emailsEnviados.length, 1);
  assert.ok(emailsEnviados[0].destinatarios.includes('coordenacao.pedagogica@ifsc.edu.br'));
  assert.ok(emailsEnviados[0].destinatarios.includes('equipe@ifsc.edu.br'));
});

test('notificarEncaminhamentoCriado e notificarAtaTotalmenteAssinada disparam e-mail para a coordenação', async () => {
  await notificarEncaminhamentoCriado({
    id: 10,
    titulo: 'Apoio pedagógico',
    categoria: 'Desempenho acadêmico',
    origem: 'Conselho de Classe',
    urgente: true,
    servidor_responsavel_id: 2
  });
  await notificarAtaTotalmenteAssinada({ id: 7, nome: 'Conselho Final TDS' }, 4);

  assert.equal(emailsEnviados.length, 2);
  assert.match(emailsEnviados[0].assunto, /urgente/i);
  assert.match(emailsEnviados[1].assunto, /assinada por todos/i);
});

test('controller de notificações lista, marca uma como lida e marca todas como lidas', async () => {
  const lista = await chamar(controller.getAll, { user: { id: 4 } });
  assert.equal(lista.statusCode, 200);
  assert.equal(lista.body.data.naoLidas, 1);

  const ok = await chamar(controller.marcarLida, { user: { id: 4 }, params: { id: '1' } });
  assert.equal(ok.statusCode, 200);
  assert.deepEqual(lidas, [{ usuarioId: 4, id: 1 }]);

  const notFound = await chamar(controller.marcarLida, { user: { id: 4 }, params: { id: '999' } });
  assert.equal(notFound.statusCode, 404);

  const todas = await chamar(controller.marcarTodasLidas, { user: { id: 4 } });
  assert.equal(todas.statusCode, 200);
  assert.deepEqual(todasLidas, [4]);
});

test('conselho criado: coordenação convocada não recebe um segundo e-mail além da convocação', async () => {
  await notificarConselhoCriado({ id: 3, nome: 'Conselho TDS', tipo: 1, status: 'agendado', servidores: [{ usuarioId: 14 }] });
  // Notificação no sino continua para todos; o e-mail genérico sai só para quem não foi convocado.
  assert.deepEqual(criadas.map((n) => n.usuarioId).sort((a, b) => a - b), [4, 14]);
  assert.equal(emailsEnviados.length, 1);
  assert.deepEqual(emailsEnviados[0].destinatarios.sort(), ['coordenacao.pedagogica@ifsc.edu.br', 'equipe@ifsc.edu.br']);
});
