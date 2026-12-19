const pool = require('../config/database');

const COLUMNS = 'id, aluno_id, turma_id, status';

async function findAll(escopo = {}) {
  const restrito = Boolean(escopo && !escopo.verTodos && (escopo.conselhoId || escopo.usuarioId));
  if (!restrito) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM matriculas ORDER BY id`);
    return rows;
  }
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT m.id, m.aluno_id, m.turma_id, m.status
       FROM matriculas m
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE ct.conselho_id = ?
       ORDER BY m.id`,
      [escopo.conselhoId]
    );
    return rows;
  }
  const [rows] = await pool.query(
    `SELECT DISTINCT m.id, m.aluno_id, m.turma_id, m.status
     FROM matriculas m
     JOIN turmas t ON t.id = m.turma_id
     JOIN cursos c ON c.id = t.curso_id
     WHERE c.coordenador_id = ?
        OR EXISTS (SELECT 1 FROM diarios di WHERE di.turma_id = t.id AND di.professor_id = ?)
     ORDER BY m.id`,
    [escopo.usuarioId, escopo.usuarioId]
  );
  return rows;
}

async function usuarioPodeVer(matriculaId, escopo = {}) {
  if (!escopo || escopo.verTodos) return true;
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT 1 FROM matriculas m
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE m.id = ? AND ct.conselho_id = ?
       LIMIT 1`,
      [matriculaId, escopo.conselhoId]
    );
    return rows.length > 0;
  }
  if (!escopo.usuarioId) return false;
  const [rows] = await pool.query(
    `SELECT 1 FROM matriculas m
     JOIN turmas t ON t.id = m.turma_id
     JOIN cursos c ON c.id = t.curso_id
     WHERE m.id = ?
       AND (
         c.coordenador_id = ?
         OR EXISTS (SELECT 1 FROM diarios di WHERE di.turma_id = t.id AND di.professor_id = ?)
       )
     LIMIT 1`,
    [matriculaId, escopo.usuarioId, escopo.usuarioId]
  );
  return rows.length > 0;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM matriculas WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

async function create({ alunoId, turmaId }) {
  const [result] = await pool.query(
    'INSERT INTO matriculas (aluno_id, turma_id) VALUES (?, ?)',
    [alunoId, turmaId]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const fieldMap = { alunoId: 'aluno_id', turmaId: 'turma_id' };

  const columns = [];
  const values = [];

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      columns.push(`${column} = ?`);
      values.push(data[key]);
    }
  }

  if (columns.length > 0) {
    values.push(id);
    await pool.query(`UPDATE matriculas SET ${columns.join(', ')} WHERE id = ?`, values);
  }

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM matriculas WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  usuarioPodeVer,
  create,
  update,
  remove
};
