const pool = require('../config/database');
const { cursosDoUsuarioSubquery } = require('../utils/escopoCurso');

// Quantidade de alunos: sempre contada nas matrículas ativas, para não divergir delas.
// (A coluna turmas.alunos_qtd não é mais lida nem gravada.)
const COLUMNS = `t.id, t.nome, t.curso_id, t.periodo_id, t.fase,
  (SELECT COUNT(*) FROM matriculas m WHERE m.turma_id = t.id AND m.status = 'Ativo') AS alunos_qtd`;

async function findAll(escopo = {}) {
  const restrito = Boolean(escopo && !escopo.verTodos && (escopo.conselhoId || escopo.usuarioId));
  if (!restrito) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM turmas t ORDER BY t.nome`);
    return rows;
  }
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS}
       FROM turmas t
       JOIN conselhos_turmas ct ON ct.turma_id = t.id
       WHERE ct.conselho_id = ?
       ORDER BY t.nome`,
      [escopo.conselhoId]
    );
    return rows;
  }
  const cursos = cursosDoUsuarioSubquery(escopo.usuarioId);
  const [rows] = await pool.query(
    `SELECT ${COLUMNS}
     FROM turmas t
     WHERE t.curso_id IN (${cursos.sql})
     ORDER BY t.nome`,
    cursos.params
  );
  return rows;
}

async function usuarioPodeVer(turmaId, escopo = {}) {
  if (!escopo || escopo.verTodos) return true;
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      'SELECT 1 FROM conselhos_turmas WHERE turma_id = ? AND conselho_id = ? LIMIT 1',
      [turmaId, escopo.conselhoId]
    );
    return rows.length > 0;
  }
  if (!escopo.usuarioId) return false;
  const cursos = cursosDoUsuarioSubquery(escopo.usuarioId);
  const [rows] = await pool.query(
    `SELECT 1 FROM turmas WHERE id = ? AND curso_id IN (${cursos.sql}) LIMIT 1`,
    [turmaId, ...cursos.params]
  );
  return rows.length > 0;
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
  usuarioPodeVer,
  create,
  update,
  remove
};
