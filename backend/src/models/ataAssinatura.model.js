const pool = require('../config/database');

// A tabela também está em tests/database/schema.sql; é criada na primeira chamada para o deploy
// não depender de rodar o script antes.
let tabelaPronta = null;
function garantirTabela() {
  tabelaPronta ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS conselhos_assinaturas (
         id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
         conselho_id        INT UNSIGNED NOT NULL,
         usuario_id         INT UNSIGNED NOT NULL,
         assinado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
         hash_documento     CHAR(64)     NOT NULL,
         codigo_verificacao VARCHAR(32)  NOT NULL,
         endereco_ip        VARCHAR(45)  NULL,
         user_agent         VARCHAR(500) NULL,
         PRIMARY KEY (id),
         UNIQUE KEY uq_conselhos_assinaturas_conselho_usuario (conselho_id, usuario_id),
         UNIQUE KEY uq_conselhos_assinaturas_codigo (codigo_verificacao),
         CONSTRAINT fk_conselhos_assinaturas_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
         CONSTRAINT fk_conselhos_assinaturas_usuario  FOREIGN KEY (usuario_id)  REFERENCES usuarios (id)
       )`
    )
    .catch((error) => {
      tabelaPronta = null;
      throw error;
    });
  return tabelaPronta;
}

async function findByConselhoIds(conselhoIds) {
  if (conselhoIds.length === 0) {
    return [];
  }
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT conselho_id, usuario_id, assinado_em, codigo_verificacao
     FROM conselhos_assinaturas
     WHERE conselho_id IN (?)
     ORDER BY assinado_em, id`,
    [conselhoIds]
  );
  return rows;
}

async function findByConselho(conselhoId) {
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT a.id, a.conselho_id, a.usuario_id, a.assinado_em, a.hash_documento, a.codigo_verificacao,
            u.nome, u.siape, p.nome AS cargo
     FROM conselhos_assinaturas a
     JOIN usuarios u ON u.id = a.usuario_id
     LEFT JOIN perfis p ON p.id = u.perfil_id
     WHERE a.conselho_id = ?
     ORDER BY a.assinado_em, a.id`,
    [conselhoId]
  );
  return rows;
}

async function findByConselhoAndUsuario(conselhoId, usuarioId) {
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT a.id, a.conselho_id, a.usuario_id, a.assinado_em, a.hash_documento, a.codigo_verificacao,
            u.nome, u.siape, p.nome AS cargo
     FROM conselhos_assinaturas a
     JOIN usuarios u ON u.id = a.usuario_id
     LEFT JOIN perfis p ON p.id = u.perfil_id
     WHERE a.conselho_id = ? AND a.usuario_id = ?`,
    [conselhoId, usuarioId]
  );
  return rows[0] ?? null;
}

async function create({ conselhoId, usuarioId, hashDocumento, codigoVerificacao, enderecoIp, userAgent }) {
  await garantirTabela();
  await pool.query(
    `INSERT INTO conselhos_assinaturas
       (conselho_id, usuario_id, hash_documento, codigo_verificacao, endereco_ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [conselhoId, usuarioId, hashDocumento, codigoVerificacao, enderecoIp ?? null, userAgent ?? null]
  );
  return findByConselhoAndUsuario(conselhoId, usuarioId);
}

module.exports = {
  garantirTabela,
  findByConselhoIds,
  findByConselho,
  findByConselhoAndUsuario,
  create
};
