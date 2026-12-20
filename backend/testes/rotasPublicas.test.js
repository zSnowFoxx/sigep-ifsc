const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

// A rota só é inspecionada (nada acessa o banco).
const vazio = async () => {};
stub('controllers/curso.controller.js', new Proxy({}, { get: () => vazio }));
stub('models/curso.model.js', { findById: vazio });
stub('models/cursoPedagogico.model.js', { findByCursoPeriodo: vazio });
stub('middlewares/auditar.js', () => (req, res, next) => next());

test('equipe pedagógica dos cursos (nome, SIAPE, e-mail) exige login, ao contrário do resto de /cursos', () => {
  const router = require('../src/routes/curso.routes');
  const authenticate = require('../src/middlewares/authenticate');
  const rota = (caminho) => router.stack.find((l) => l.route?.path === caminho && l.route.methods.get);

  assert.ok(rota('/equipe-pedagogica').route.stack.some((l) => l.handle === authenticate));
  assert.ok(!rota('/').route.stack.some((l) => l.handle === authenticate));
});
