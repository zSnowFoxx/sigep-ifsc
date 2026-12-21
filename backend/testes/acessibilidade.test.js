const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const controller = require('../src/controllers/acessibilidade.controller');

// Chama o handler e devolve status, cabeçalhos e corpo (JSON ou binário) ou o erro repassado.
function chamar(handler, req) {
  return new Promise((resolve) => {
    let statusCode = 200;
    const headers = {};
    const res = {
      status(c) {
        statusCode = c;
        return res;
      },
      setHeader(nome, valor) {
        headers[nome.toLowerCase()] = valor;
      },
      json(body) {
        resolve({ statusCode, headers, body, erro: null });
      },
      send(body) {
        resolve({ statusCode, headers, body, erro: null });
      }
    };
    handler({ body: {}, user: { id: 1 }, ...req }, res, (erro) =>
      resolve({ statusCode: erro?.statusCode ?? 500, headers, body: null, erro })
    );
  });
}

const fetchOriginal = global.fetch;
let pedidos;

beforeEach(() => {
  pedidos = [];
  process.env.ELEVENLABS_API_KEY = 'chave-de-teste';
  delete process.env.ELEVENLABS_VOICE_ID;
  global.fetch = async (url, opcoes) => {
    pedidos.push({ url, opcoes });
    return new Response(Buffer.from('ID3-audio'), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
  };
});

afterEach(() => {
  global.fetch = fetchOriginal;
  delete process.env.ELEVENLABS_API_KEY;
});

test('status informa se a voz neural está configurada, sem expor a chave', async () => {
  const comChave = await chamar(controller.status, {});
  assert.deepEqual(comChave.body, { success: true, data: { vozNeural: true } });
  delete process.env.ELEVENLABS_API_KEY;
  const semChave = await chamar(controller.status, {});
  assert.deepEqual(semChave.body, { success: true, data: { vozNeural: false } });
});

test('converte o texto em MP3 pela ElevenLabs, com a chave só no cabeçalho do backend', async () => {
  const r = await chamar(controller.falar, { body: { texto: '  Olá,\n  SIGEP  ' } });
  assert.equal(r.erro, null);
  assert.equal(r.headers['content-type'], 'audio/mpeg');
  assert.equal(r.body.toString(), 'ID3-audio');
  assert.equal(pedidos.length, 1);
  assert.match(pedidos[0].url, /text-to-speech\/RGymW84CSmfVugnA5tvA/);
  assert.equal(pedidos[0].opcoes.headers['xi-api-key'], 'chave-de-teste');
  assert.equal(JSON.parse(pedidos[0].opcoes.body).text, 'Olá, SIGEP');
});

test('o mesmo trecho vem do cache, sem novo pedido à ElevenLabs', async () => {
  await chamar(controller.falar, { body: { texto: 'Trecho repetido do cache' } });
  const r = await chamar(controller.falar, { body: { texto: 'Trecho repetido do cache' } });
  assert.equal(r.erro, null);
  assert.equal(pedidos.length, 1);
});

test('recusa texto vazio ou longo demais e responde 503 sem a chave', async () => {
  assert.equal((await chamar(controller.falar, { body: { texto: '   ' } })).statusCode, 400);
  assert.equal((await chamar(controller.falar, { body: { texto: 'a'.repeat(1501) } })).statusCode, 400);
  delete process.env.ELEVENLABS_API_KEY;
  assert.equal((await chamar(controller.falar, { body: { texto: 'oi' } })).statusCode, 503);
  assert.equal(pedidos.length, 0);
});

test('falha da ElevenLabs vira 502, para o frontend usar a voz do navegador', async () => {
  global.fetch = async () => new Response('{"detail":"quota_exceeded"}', { status: 401 });
  const erroOriginal = console.error;
  console.error = () => {};
  try {
    const r = await chamar(controller.falar, { body: { texto: 'Falha simulada' } });
    assert.equal(r.statusCode, 502);
  } finally {
    console.error = erroOriginal;
  }
});

test('limita os pedidos por usuário por minuto', async () => {
  let ultimo;
  for (let i = 0; i < 41; i++) {
    ultimo = await chamar(controller.falar, { body: { texto: `Texto ${i}` }, user: { id: 77 } });
  }
  assert.equal(ultimo.statusCode, 429);
  assert.equal(pedidos.length, 40);
});
