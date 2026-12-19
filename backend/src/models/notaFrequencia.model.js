const pool = require('../config/database');

const COLUMNS =
  'id, matricula_id, diario_id, media, infrequencia, presencas, faltas_justificadas, faltas_nao_justificadas';

const FIELD_MAP = {
  matriculaId: 'matricula_id',
  diarioId: 'diario_id',
  media: 'media',
  infrequencia: 'infrequencia',
  presencas: 'presencas',
  faltasJustificadas: 'faltas_justificadas',
  faltasNaoJustificadas: 'faltas_nao_justificadas'
};

const COUNTERS = ['presencas', 'faltasJustificadas', 'faltasNaoJustificadas'];

async function findAll(escopo = {}) {
  const restrito = Boolean(escopo && !escopo.verTodos && (escopo.conselhoId || escopo.usuarioId));
  if (!restrito) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM notas_frequencias ORDER BY id`);
    return rows;
  }
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT nf.id, nf.matricula_id, nf.diario_id, nf.media, nf.infrequencia,
              nf.presencas, nf.faltas_justificadas, nf.faltas_nao_justificadas
       FROM notas_frequencias nf
       JOIN matriculas m ON m.id = nf.matricula_id
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE ct.conselho_id = ?
       ORDER BY nf.id`,
      [escopo.conselhoId]
    );
    return rows;
  }
  const [rows] = await pool.query(
    `SELECT nf.id, nf.matricula_id, nf.diario_id, nf.media, nf.infrequencia,
            nf.presencas, nf.faltas_justificadas, nf.faltas_nao_justificadas
     FROM notas_frequencias nf
     JOIN diarios di ON di.id = nf.diario_id
     JOIN turmas t ON t.id = di.turma_id
     JOIN cursos c ON c.id = t.curso_id
     WHERE c.coordenador_id = ? OR di.professor_id = ?
     ORDER BY nf.id`,
    [escopo.usuarioId, escopo.usuarioId]
  );
  return rows;
}

async function usuarioPodeVer(notaId, escopo = {}) {
  if (!escopo || escopo.verTodos) return true;
  if (escopo.conselhoId) {
    const [rows] = await pool.query(
      `SELECT 1 FROM notas_frequencias nf
       JOIN matriculas m ON m.id = nf.matricula_id
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE nf.id = ? AND ct.conselho_id = ?
       LIMIT 1`,
      [notaId, escopo.conselhoId]
    );
    return rows.length > 0;
  }
  if (!escopo.usuarioId) return false;
  const [rows] = await pool.query(
    `SELECT 1 FROM notas_frequencias nf
     JOIN diarios di ON di.id = nf.diario_id
     JOIN turmas t ON t.id = di.turma_id
     JOIN cursos c ON c.id = t.curso_id
     WHERE nf.id = ? AND (c.coordenador_id = ? OR di.professor_id = ?)
     LIMIT 1`,
    [notaId, escopo.usuarioId, escopo.usuarioId]
  );
  return rows.length > 0;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM notas_frequencias WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

async function create(data) {
  const {
    matriculaId,
    diarioId,
    media,
    infrequencia,
    presencas,
    faltasJustificadas,
    faltasNaoJustificadas
  } = data;

  const [result] = await pool.query(
    `INSERT INTO notas_frequencias
       (matricula_id, diario_id, media, infrequencia, presencas, faltas_justificadas, faltas_nao_justificadas)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      matriculaId,
      diarioId,
      media ?? null,
      infrequencia ?? null,
      presencas ?? 0,
      faltasJustificadas ?? 0,
      faltasNaoJustificadas ?? 0
    ]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const columns = [];
  const values = [];

  for (const [key, column] of Object.entries(FIELD_MAP)) {
    if (data[key] !== undefined) {
      columns.push(`${column} = ?`);
      values.push(COUNTERS.includes(key) ? data[key] ?? 0 : data[key]);
    }
  }

  if (columns.length > 0) {
    values.push(id);
    await pool.query(`UPDATE notas_frequencias SET ${columns.join(', ')} WHERE id = ?`, values);
  }

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM notas_frequencias WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  FIELDS: Object.keys(FIELD_MAP),
  findAll,
  findById,
  usuarioPodeVer,
  create,
  update,
  remove
};
