const pool = require('../config/database');
const withTransaction = require('../utils/transaction');

const COLUMNS = 'id, matricula, nome, email, status';

// As turmas atuais do aluno vêm das matrículas ativas (as inativas são o histórico).
async function attachTurmas(aluno) {
  if (!aluno) {
    return aluno;
  }

  const [rows] = await pool.query(
    "SELECT turma_id FROM matriculas WHERE aluno_id = ? AND status = 'Ativo' ORDER BY id",
    [aluno.id]
  );

  return { ...aluno, turmaIds: rows.map((row) => row.turma_id) };
}

// Duas consultas no total (em vez de uma por aluno): as matrículas ativas vêm de uma vez.
// Com escopo restrito (sem alunos.ver_todos), limita aos alunos de cursos coordenados pelo
// usuário, turmas com diários lecionados por ele, ou turmas do conselho convocado.
async function findAll(escopo = {}) {
  const restrito = Boolean(escopo && !escopo.verTodos && (escopo.conselhoId || escopo.usuarioId));
  let alunosQuery;
  if (!restrito) {
    alunosQuery = pool.query(`SELECT ${COLUMNS} FROM alunos ORDER BY nome`);
  } else if (escopo.conselhoId) {
    alunosQuery = pool.query(
      `SELECT DISTINCT a.id, a.matricula, a.nome, a.email, a.status
       FROM alunos a
       JOIN matriculas m ON m.aluno_id = a.id
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE ct.conselho_id = ?
       ORDER BY a.nome`,
      [escopo.conselhoId]
    );
  } else {
    alunosQuery = pool.query(
      `SELECT DISTINCT a.id, a.matricula, a.nome, a.email, a.status
       FROM alunos a
       JOIN matriculas m ON m.aluno_id = a.id
       JOIN turmas t ON t.id = m.turma_id
       JOIN cursos c ON c.id = t.curso_id
       WHERE c.coordenador_id = ?
          OR EXISTS (
            SELECT 1 FROM diarios di
            WHERE di.turma_id = t.id AND di.professor_id = ?
          )
       ORDER BY a.nome`,
      [escopo.usuarioId, escopo.usuarioId]
    );
  }

  const [[rows], [matriculas]] = await Promise.all([
    alunosQuery,
    pool.query("SELECT aluno_id, turma_id FROM matriculas WHERE status = 'Ativo' ORDER BY id")
  ]);

  const turmasPorAluno = new Map();
  for (const { aluno_id: alunoId, turma_id: turmaId } of matriculas) {
    if (!turmasPorAluno.has(alunoId)) turmasPorAluno.set(alunoId, []);
    turmasPorAluno.get(alunoId).push(turmaId);
  }

  return rows.map((aluno) => ({ ...aluno, turmaIds: turmasPorAluno.get(aluno.id) ?? [] }));
}

async function usuarioPodeVer(alunoId, escopo = {}) {
  if (!escopo || escopo.verTodos) return true;
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT 1 FROM matriculas m
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE m.aluno_id = ? AND ct.conselho_id = ?
       LIMIT 1`,
      [alunoId, escopo.conselhoId]
    );
    return rows.length > 0;
  }
  if (!escopo.usuarioId) return false;
  const [rows] = await pool.query(
    `SELECT 1 FROM matriculas m
     JOIN turmas t ON t.id = m.turma_id
     JOIN cursos c ON c.id = t.curso_id
     WHERE m.aluno_id = ?
       AND (
         c.coordenador_id = ?
         OR EXISTS (SELECT 1 FROM diarios di WHERE di.turma_id = t.id AND di.professor_id = ?)
       )
     LIMIT 1`,
    [alunoId, escopo.usuarioId, escopo.usuarioId]
  );
  return rows.length > 0;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM alunos WHERE id = ?`, [id]);
  return attachTurmas(rows[0] ?? null);
}

async function findByMatricula(matricula) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM alunos WHERE matricula = ?`, [matricula]);
  return rows[0] ?? null;
}

// Sincroniza as matrículas com a lista de turmas: inativa as retiradas (preservando o histórico,
// as notas/frequências e os encaminhamentos), reativa as que voltaram e cria as novas.
async function setTurmas(connection, alunoId, turmaIds) {
  const ids = [...new Set(turmaIds)];

  if (ids.length > 0) {
    await connection.query(
      "UPDATE matriculas SET status = 'Inativo' WHERE aluno_id = ? AND turma_id NOT IN (?)",
      [alunoId, ids]
    );
    await connection.query(
      "UPDATE matriculas SET status = 'Ativo' WHERE aluno_id = ? AND turma_id IN (?)",
      [alunoId, ids]
    );
  } else {
    await connection.query("UPDATE matriculas SET status = 'Inativo' WHERE aluno_id = ?", [alunoId]);
  }

  const [rows] = await connection.query('SELECT turma_id FROM matriculas WHERE aluno_id = ?', [alunoId]);
  const existentes = new Set(rows.map((row) => row.turma_id));

  const novas = ids
    .filter((turmaId) => !existentes.has(turmaId))
    .map((turmaId) => [alunoId, turmaId, 'Ativo']);

  if (novas.length > 0) {
    await connection.query('INSERT INTO matriculas (aluno_id, turma_id, status) VALUES ?', [novas]);
  }
}

async function create({ matricula, nome, email, status, turmaIds }) {
  const id = await withTransaction(async (connection) => {
    const [result] = await connection.query(
      'INSERT INTO alunos (matricula, nome, email, status) VALUES (?, ?, ?, ?)',
      [matricula, nome, email ?? null, status ?? 'Ativo']
    );

    if (turmaIds !== undefined) {
      await setTurmas(connection, result.insertId, turmaIds);
    }
    return result.insertId;
  });

  return findById(id);
}

async function update(id, data) {
  const fields = ['matricula', 'nome', 'email', 'status'];

  const columns = [];
  const values = [];

  for (const field of fields) {
    if (data[field] !== undefined) {
      columns.push(`${field} = ?`);
      values.push(field === 'status' ? data[field] ?? 'Ativo' : data[field]);
    }
  }

  await withTransaction(async (connection) => {
    if (columns.length > 0) {
      values.push(id);
      await connection.query(`UPDATE alunos SET ${columns.join(', ')} WHERE id = ?`, values);
    }

    if (data.turmaIds !== undefined) {
      await setTurmas(connection, id, data.turmaIds);
    }
  });

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM alunos WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  findByMatricula,
  usuarioPodeVer,
  create,
  update,
  remove
};
