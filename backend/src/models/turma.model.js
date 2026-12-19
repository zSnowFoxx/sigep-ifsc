const pool = require('../config/database');

// Quantidade de alunos: sempre contada nas matrículas ativas, para não divergir delas.
// (A coluna turmas.alunos_qtd não é mais lida nem gravada.)
const COLUMNS = `t.id, t.nome, t.curso_id, t.periodo_id, t.fase,
  (SELECT COUNT(*) FROM matriculas m WHERE m.turma_id = t.id AND m.status = 'Ativo') AS alunos_qtd`;

async function findAll() {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM turmas t ORDER BY t.nome`);
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM turmas t WHERE t.id = ?`, [id]);
  return rows[0] ?? null;
}

async function create({ nome, cursoId, periodoId, fase }) {
  const [result] = await pool.query(
    'INSERT INTO turmas (nome, curso_id, periodo_id, fase) VALUES (?, ?, ?, ?)',
    [nome, cursoId, periodoId, fase]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const fieldMap = {
    nome: 'nome',
    cursoId: 'curso_id',
    periodoId: 'periodo_id',
    fase: 'fase'
  };

  const columns = [];
  const values = [];

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      columns.push(`${column} = ?`);
      values.push(data[key]);
    }
  }

  if (columns.length === 0) {
    return findById(id);
  }

  values.push(id);
  const [result] = await pool.query(`UPDATE turmas SET ${columns.join(', ')} WHERE id = ?`, values);

  if (result.affectedRows === 0) {
    return null;
  }

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM turmas WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove
};
