const { test, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { stub } = require('./helpers');

// Banco falso: só as consultas que utils/otpStore.js faz na tabela codigos_verificacao.
let tabela;
beforeEach(() => {
  tabela = new Map();
});
stub('config/database.js', {
  query: async (sql, params = []) => {
    if (sql.startsWith('CREATE TABLE')) return [{}];
    if (sql.startsWith('SELECT')) return [tabela.has(params[0]) ? [{ ...tabela.get(params[0]) }] : []];
    if (sql.startsWith('REPLACE')) {
      const [email, codigo_hash, expira_em, criado_em] = params;
      tabela.set(email, { email, codigo_hash, expira_em, criado_em, verificado: 0, tentativas: 0 });
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('tentativas = tentativas + 1')) {
      const linha = tabela.get(params[0]);
      if (!linha || linha.tentativas >= params[1]) return [{ affectedRows: 0 }];
      linha.tentativas += 1;
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('SET verificado = TRUE')) {
      Object.assign(tabela.get(params[1]), { verificado: 1, expira_em: params[0] });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('DELETE')) {
      tabela.delete(params[0]);
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Consulta inesperada: ${sql}`);
  }
});

const otpStore = require('../src/utils/otpStore');
const EMAIL = 'servidor@ifsc.edu.br';

test('gera código de 6 dígitos e guarda só o hash', async () => {
  const codigo = await otpStore.issue(EMAIL);
  assert.match(codigo, /^\d{6}$/);
  const linha = tabela.get(EMAIL);
  assert.equal(linha.codigo_hash, crypto.createHash('sha256').update(codigo).digest('hex'));
  assert.ok(!JSON.stringify(linha).includes(`"${codigo}"`));
});

test('código certo verifica o e-mail', async () => {
  const codigo = await otpStore.issue(EMAIL);
  assert.equal(await otpStore.isVerified(EMAIL), false);
  assert.equal(await otpStore.verify(EMAIL, codigo), true);
  assert.equal(await otpStore.isVerified(EMAIL), true);
});

test('após 5 tentativas erradas o código é descartado', async () => {
  const codigo = await otpStore.issue(EMAIL);
  const errado = codigo === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) {
    assert.equal(await otpStore.verify(EMAIL, errado), false);
  }
  assert.equal(tabela.has(EMAIL), false);
  assert.equal(await otpStore.verify(EMAIL, codigo), false);
});

test('não emite outro código antes de 1 minuto', async () => {
  assert.ok(await otpStore.issue(EMAIL));
  assert.equal(await otpStore.issue(EMAIL), null);
});

test('código expirado é recusado', async () => {
  const codigo = await otpStore.issue(EMAIL);
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 11 * 60 * 1000 });
  try {
    assert.equal(await otpStore.verify(EMAIL, codigo), false);
  } finally {
    mock.timers.reset();
  }
});

test('consume apaga o código', async () => {
  await otpStore.issue(EMAIL);
  await otpStore.consume(EMAIL);
  assert.equal(tabela.has(EMAIL), false);
});
