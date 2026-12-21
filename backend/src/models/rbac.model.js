const pool = require('../config/database');
const withTransaction = require('../utils/transaction');
const { CHAVES, SENSIVEIS, PADRAO, CONCESSOES, PERMISSOES_POR_FUNCAO, permitidaNoPerfil } = require('../utils/rbac');

// A tabela também está em tests/database/schema.sql. É criada (e recebe a matriz inicial) na
// primeira chamada, para o deploy não depender de rodar o script antes.
let pronta = null;
function garantirTabela() {
  pronta ??= (async () => {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS perfis_permissoes (
         perfil_id INT UNSIGNED NOT NULL,
         permissao VARCHAR(60)  NOT NULL,
         PRIMARY KEY (perfil_id, permissao),
         CONSTRAINT fk_perfis_permissoes_perfil FOREIGN KEY (perfil_id) REFERENCES perfis (id) ON DELETE CASCADE
       )`
    );
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM perfis_permissoes');
    if (Number(total) === 0) {
      const [perfis] = await pool.query('SELECT id, nome FROM perfis');
      const linhas = perfis.flatMap((p) => (PADRAO[p.nome] ?? []).map((chave) => [p.id, chave]));
      if (linhas.length > 0) {
        await pool.query('INSERT IGNORE INTO perfis_permissoes (perfil_id, permissao) VALUES ?', [linhas]);
      }
    }
    await aplicarPermissoesNovas();
  })().catch((error) => {
    pronta = null;
    throw error;
  });
  return pronta;
}

// Aplica as CONCESSOES ainda não aplicadas neste banco, uma única vez cada (a coluna permissao
// guarda o id da concessão).
async function aplicarPermissoesNovas() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS perfis_permissoes_aplicadas (
       permissao VARCHAR(60) NOT NULL PRIMARY KEY,
       aplicada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
     )`
  );
  const [aplicadas] = await pool.query('SELECT permissao FROM perfis_permissoes_aplicadas');
  const ja = new Set(aplicadas.map((r) => r.permissao));
  const pendentes = CONCESSOES.filter((c) => !ja.has(c.id));
  if (pendentes.length === 0) return;

  const [perfis] = await pool.query('SELECT id, nome FROM perfis');
  const linhas = pendentes.flatMap((c) =>
    perfis.filter((p) => c.perfis.includes(p.nome)).map((p) => [p.id, c.chave])
  );
  if (linhas.length > 0) {
    await pool.query('INSERT IGNORE INTO perfis_permissoes (perfil_id, permissao) VALUES ?', [linhas]);
  }
  await pool.query('INSERT IGNORE INTO perfis_permissoes_aplicadas (permissao) VALUES ?', [pendentes.map((c) => [c.id])]);
}

// Permissões do usuário pelo perfil atual no banco (não pelo token): mudar o perfil ou as
// permissões do perfil vale na próxima requisição. Chaves que saíram do catálogo são ignoradas.
async function findPermissoesDoUsuario(usuarioId) {
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT pp.permissao, p.nome AS perfil
     FROM usuarios u
     JOIN perfis p ON p.id = u.perfil_id
     JOIN perfis_permissoes pp ON pp.perfil_id = u.perfil_id
     WHERE u.id = ?`,
    [usuarioId]
  );
  // Permissões sigilosas gravadas para um perfil que não pode tê-las são ignoradas.
  const doPerfil = rows.map((r) => r.permissao).filter((chave, i) => CHAVES.has(chave) && permitidaNoPerfil(chave, rows[i].perfil));
  return [...doPerfil, ...(await permissoesPorFuncao(usuarioId))];
}

// Permissões que vêm da função do usuário, não do perfil (ver PERMISSOES_POR_FUNCAO em
// utils/rbac.js): não aparecem na matriz de "Perfis e Permissões" e não podem ser concedidas lá.
async function permissoesPorFuncao(usuarioId) {
  const funcoes = Object.keys(PERMISSOES_POR_FUNCAO);
  const [rows] = await pool.query(
    `SELECT f.nome FROM usuarios_funcoes uf
     JOIN funcoes f ON f.id = uf.funcao_id
     WHERE uf.usuario_id = ? AND f.nome IN (?)`,
    [usuarioId, funcoes]
  );
  return [...new Set(rows.flatMap((r) => PERMISSOES_POR_FUNCAO[r.nome] ?? []))];
}

// Matriz completa: { perfilId: [chaves] }.
async function findMatriz() {
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT pp.perfil_id, pp.permissao, p.nome AS perfil
     FROM perfis_permissoes pp JOIN perfis p ON p.id = pp.perfil_id
     ORDER BY pp.perfil_id, pp.permissao`
  );
  const matriz = {};
  for (const r of rows) {
    if (!CHAVES.has(r.permissao) || !permitidaNoPerfil(r.permissao, r.perfil)) continue;
    (matriz[r.perfil_id] ??= []).push(r.permissao);
  }
  return matriz;
}

async function findPermissoesDoPerfil(perfilId) {
  return (await findMatriz())[perfilId] ?? [];
}

// Perfil que o autocadastro pode oferecer: nenhuma permissão sensível.
async function perfilPermiteAutocadastro(perfilId) {
  return !(await findPermissoesDoPerfil(perfilId)).some((chave) => SENSIVEIS.has(chave));
}

// Substitui as permissões do perfil. Recusa a alteração que deixaria o sistema sem nenhum perfil
// com permissoes.gerenciar (ninguém mais conseguiria administrar o acesso).
async function setPermissoesDoPerfil(perfilId, chaves) {
  await garantirTabela();
  return withTransaction(async (connection) => {
    await connection.query('DELETE FROM perfis_permissoes WHERE perfil_id = ?', [perfilId]);
    if (chaves.length > 0) {
      await connection.query('INSERT INTO perfis_permissoes (perfil_id, permissao) VALUES ?', [
        chaves.map((chave) => [perfilId, chave])
      ]);
    }
    const [[{ total }]] = await connection.query(
      `SELECT COUNT(*) AS total FROM perfis_permissoes pp
       WHERE pp.permissao = 'permissoes.gerenciar'
         AND EXISTS (SELECT 1 FROM usuarios u WHERE u.perfil_id = pp.perfil_id)`
    );
    if (Number(total) === 0) {
      const erro = new Error('SEM_ADMINISTRADOR');
      erro.code = 'SEM_ADMINISTRADOR';
      throw erro;
    }
    return chaves;
  });
}

module.exports = {
  findPermissoesDoUsuario,
  findMatriz,
  findPermissoesDoPerfil,
  perfilPermiteAutocadastro,
  setPermissoesDoPerfil
};
