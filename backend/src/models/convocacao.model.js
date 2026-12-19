const pool = require('../config/database');

// Dados usados no e-mail de convocação: contato dos servidores, turmas com o curso e o autor.

async function findContatos(usuarioIds) {
  if (usuarioIds.length === 0) return [];
  const [rows] = await pool.query('SELECT id, nome, email FROM usuarios WHERE id IN (?)', [usuarioIds]);
  return rows;
}

async function findTurmas(turmaIds) {
  if (turmaIds.length === 0) return [];
  const [rows] = await pool.query(
    `SELECT t.id, t.nome, c.nome AS curso
     FROM turmas t
     JOIN cursos c ON c.id = t.curso_id
     WHERE t.id IN (?)
     ORDER BY t.nome`,
    [turmaIds]
  );
  return rows;
}

async function findNomeUsuario(usuarioId) {
  if (!usuarioId) return null;
  const [[row]] = await pool.query('SELECT nome FROM usuarios WHERE id = ?', [usuarioId]);
  return row?.nome ?? null;
}

module.exports = { findContatos, findTurmas, findNomeUsuario };
