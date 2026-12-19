const pool = require('../config/database');
const { cursosDoUsuarioSubquery } = require('../utils/escopoCurso');

const COLUMNS =
  'id, codigo, disciplina_id, turma_id, professor_id, carga_horaria AS cargaHoraria, aulas_previstas AS aulasPrevistas';
const ALIASED_COLUMNS =
  'di.id, di.codigo, di.disciplina_id, di.turma_id, di.professor_id, di.carga_horaria AS cargaHoraria, di.aulas_previstas AS aulasPrevistas';

async function findAll(escopo = {}) {
  const restrito = Boolean(escopo && !escopo.verTodos && (escopo.conselhoId || escopo.usuarioId));
  if (!restrito) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM diarios ORDER BY codigo`);
    return rows;
  }
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT ${ALIASED_COLUMNS}
       FROM diarios di
       JOIN conselhos_turmas ct ON ct.turma_id = di.turma_id
       WHERE ct.conselho_id = ?
       ORDER BY di.codigo`,
      [escopo.conselhoId]
    );
    return rows;
  }
  const cursos = cursosDoUsuarioSubquery(escopo.usuarioId);
  const [rows] = await pool.query(
    `SELECT ${ALIASED_COLUMNS}
     FROM diarios di
     JOIN turmas t ON t.id = di.turma_id
     WHERE t.curso_id IN (${cursos.sql})
     ORDER BY di.codigo`,
    cursos.params
  );
  return rows;
}

async function usuarioPodeVer(diarioId, escopo = {}) {
  if (!escopo || escopo.verTodos) return true;
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT 1 FROM diarios di
       JOIN conselhos_turmas ct ON ct.turma_id = di.turma_id
       WHERE di.id = ? AND ct.conselho_id = ?
       LIMIT 1`,
      [diarioId, escopo.conselhoId]
    );
    return rows.length > 0;
  }
  if (!escopo.usuarioId) return false;
  const cursos = cursosDoUsuarioSubquery(escopo.usuarioId);
  const [rows] = await pool.query(
    `SELECT 1 FROM diarios di
     JOIN turmas t ON t.id = di.turma_id
     WHERE di.id = ? AND t.curso_id IN (${cursos.sql})
     LIMIT 1`,
    [diarioId, ...cursos.params]
  );
  return rows.length > 0;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM diarios WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

async function findByCodigo(codigo) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM diarios WHERE codigo = ?`, [codigo]);
  return rows[0] ?? null;
}

async function create({ codigo, disciplinaId, turmaId, professorId, cargaHoraria, aulasPrevistas }) {
  const [result] = await pool.query(
    `INSERT INTO diarios (codigo, disciplina_id, turma_id, professor_id, carga_horaria, aulas_previstas)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [codigo, disciplinaId, turmaId, professorId, cargaHoraria ?? null, aulasPrevistas ?? null]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const fieldMap = {
    codigo: 'codigo',
    disciplinaId: 'disciplina_id',
    turmaId: 'turma_id',
    professorId: 'professor_id',
    cargaHoraria: 'carga_horaria',
    aulasPrevistas: 'aulas_previstas'
  };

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
    await pool.query(`UPDATE diarios SET ${columns.join(', ')} WHERE id = ?`, values);
  }

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM diarios WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  findByCodigo,
  usuarioPodeVer,
  create,
  update,
  remove
};
