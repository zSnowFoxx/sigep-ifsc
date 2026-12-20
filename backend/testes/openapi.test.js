const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { stub } = require('./helpers');

// O app é carregado só para inspecionar as rotas: o banco é trocado por um falso, sem conexão.
stub('config/database.js', {
  query: async () => [[]],
  execute: async () => [[]],
  getConnection: async () => ({ query: async () => [[]], release() {}, beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {} })
});
process.env.JWT_SECRET ||= 'teste';

// O Express 5 não guarda o caminho em que cada roteador foi montado: registra-o no use().
const Router = require(require.resolve('router', { paths: [path.dirname(require.resolve('express'))] }));
const useOriginal = Router.prototype.use;
Router.prototype.use = function (...args) {
  if (typeof args[0] === 'string') {
    for (const handler of args.slice(1)) if (typeof handler === 'function' && handler.stack) handler.montadoEm = args[0];
  }
  return useOriginal.apply(this, args);
};

const app = require('../src/app');
const spec = require('../src/docs/openapi');

function rotasDoExpress() {
  const rotas = new Set();
  (function percorrer(pilha, prefixo) {
    for (const camada of pilha) {
      if (camada.route) {
        const caminho = (prefixo + camada.route.path).replace(/\/$/, '') || '/';
        for (const metodo of Object.keys(camada.route.methods)) {
          if (metodo !== '_all') rotas.add(`${metodo.toUpperCase()} ${caminho.replace(/:(\w+)/g, '{$1}')}`);
        }
      } else if (camada.handle?.stack) {
        percorrer(camada.handle.stack, prefixo + (camada.handle.montadoEm ?? ''));
      }
    }
  })(app.router.stack, '');
  // A própria documentação não precisa se documentar.
  return new Set([...rotas].filter((r) => !r.includes('/api/docs')));
}

function rotasDocumentadas() {
  const rotas = new Set();
  for (const [caminho, operacoes] of Object.entries(spec.paths)) {
    for (const metodo of Object.keys(operacoes)) rotas.add(`${metodo.toUpperCase()} ${caminho}`);
  }
  return rotas;
}

test('toda rota da API está documentada no Swagger', () => {
  const documentadas = rotasDocumentadas();
  const faltando = [...rotasDoExpress()].filter((r) => !documentadas.has(r));
  assert.deepEqual(faltando, [], `Documente em src/docs/openapi.js: ${faltando.join(', ')}`);
});

test('o Swagger não documenta rotas que não existem', () => {
  const existentes = rotasDoExpress();
  const sobrando = [...rotasDocumentadas()].filter((r) => !existentes.has(r));
  assert.deepEqual(sobrando, [], `Rotas documentadas que não existem: ${sobrando.join(', ')}`);
});

test('cada parâmetro de caminho está declarado na operação', () => {
  const problemas = [];
  for (const [caminho, operacoes] of Object.entries(spec.paths)) {
    const noCaminho = [...caminho.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    for (const [metodo, operacao] of Object.entries(operacoes)) {
      const declarados = (operacao.parameters ?? []).filter((p) => p.in === 'path').map((p) => p.name);
      for (const nome of noCaminho) if (!declarados.includes(nome)) problemas.push(`${metodo.toUpperCase()} ${caminho}: {${nome}}`);
      for (const nome of declarados) if (!noCaminho.includes(nome)) problemas.push(`${metodo.toUpperCase()} ${caminho}: sobra ${nome}`);
    }
  }
  assert.deepEqual(problemas, []);
});

test('toda resposta referenciada existe e todo $ref aponta para um schema', () => {
  const problemas = [];
  (function verificar(valor, onde) {
    if (valor === undefined) problemas.push(`${onde} indefinido`);
    else if (valor && typeof valor === 'object') {
      if (typeof valor.$ref === 'string' && !spec.components.schemas[valor.$ref.split('/').pop()]) problemas.push(`${onde}: ${valor.$ref}`);
      for (const [chave, filho] of Object.entries(valor)) verificar(filho, `${onde}.${chave}`);
    }
  })(spec.paths, 'paths');
  assert.deepEqual(problemas, []);
});

test('cada operação tem um operationId único', () => {
  const ids = Object.values(spec.paths).flatMap((operacoes) => Object.values(operacoes).map((op) => op.operationId));
  assert.ok(ids.every(Boolean));
  assert.equal(new Set(ids).size, ids.length);
});
