const crypto = require('crypto');

const pool = require('../config/database');

const OTP_TTL_MS = 10 * 60 * 1000;
// Após validar o código, o usuário tem esse prazo para concluir as demais etapas do cadastro.
const VERIFIED_TTL_MS = 30 * 60 * 1000;
// Tentativas por código: esgotadas, o código é descartado e é preciso pedir outro.
const MAX_TENTATIVAS = 5;
// Intervalo mínimo entre dois pedidos de código para o mesmo e-mail. Com o limite de tentativas,
// impede adivinhar o código de 6 dígitos por força bruta.
const INTERVALO_REENVIO_MS = 60 * 1000;

// Os códigos ficam no banco, e não na memória: na Vercel cada requisição pode cair em outra
// instância. Guarda-se só o hash do código. A tabela também está em tests/database/schema.sql;
// é criada aqui na primeira chamada para o deploy não depender de rodar o script antes.
let tabelaPronta = null;
function garantirTabela() {
  tabelaPronta ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS codigos_verificacao (
         email       VARCHAR(150)     NOT NULL,
         codigo_hash CHAR(64)         NOT NULL,
         expira_em   DATETIME         NOT NULL,
         criado_em   DATETIME         NOT NULL,
         verificado  BOOLEAN          NOT NULL DEFAULT FALSE,
         tentativas  TINYINT UNSIGNED NOT NULL DEFAULT 0,
         PRIMARY KEY (email)
       )`
    )
    .catch((error) => {
      tabelaPronta = null;
      throw error;
    });
  return tabelaPronta;
}

const hash = (code) => crypto.createHash('sha256').update(code).digest('hex');

async function buscar(email) {
  await garantirTabela();
  const [rows] = await pool.query('SELECT * FROM codigos_verificacao WHERE email = ?', [email]);
  return rows[0] ?? null;
}

// Gera e grava um código novo. Devolve null se o anterior foi pedido há menos de INTERVALO_REENVIO_MS.
async function issue(email) {
  const atual = await buscar(email);
  if (atual && Date.now() - new Date(atual.criado_em).getTime() < INTERVALO_REENVIO_MS) {
    return null;
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  const agora = new Date();
  await pool.query(
    `REPLACE INTO codigos_verificacao (email, codigo_hash, expira_em, criado_em, verificado, tentativas)
     VALUES (?, ?, ?, ?, FALSE, 0)`,
    [email, hash(code), new Date(agora.getTime() + OTP_TTL_MS), agora]
  );
  return code;
}

// Cada chamada gasta uma tentativa, inclusive a que acerta: o incremento condicional impede que
// requisições simultâneas passem do limite.
async function verify(email, code) {
  await garantirTabela();
  const [result] = await pool.query(
    'UPDATE codigos_verificacao SET tentativas = tentativas + 1 WHERE email = ? AND tentativas < ?',
    [email, MAX_TENTATIVAS]
  );
  const entry = result.affectedRows > 0 ? await buscar(email) : null;

  if (!entry || new Date(entry.expira_em).getTime() < Date.now() || entry.codigo_hash !== hash(code)) {
    if (entry && entry.tentativas >= MAX_TENTATIVAS) await consume(email);
    return false;
  }

  if (!entry.verificado) {
    await pool.query('UPDATE codigos_verificacao SET verificado = TRUE, expira_em = ? WHERE email = ?', [
      new Date(Date.now() + VERIFIED_TTL_MS),
      email
    ]);
  }
  return true;
}

async function isVerified(email) {
  const entry = await buscar(email);
  return Boolean(entry?.verificado) && new Date(entry.expira_em).getTime() >= Date.now();
}

async function consume(email) {
  await garantirTabela();
  await pool.query('DELETE FROM codigos_verificacao WHERE email = ?', [email]);
}

module.exports = {
  issue,
  verify,
  isVerified,
  consume
};
