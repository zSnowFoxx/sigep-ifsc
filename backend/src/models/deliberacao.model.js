const pool = require('../config/database');
const buildSet = require('../utils/buildSet');
const { comTurmaNoInsert, comTurmaNoUpdate } = require('../utils/turmaDoAluno');

const COLUMNS = 'id, conselho_id, aluno_id, turma_id, alteracoes_realizadas, risco_evasao, data_registro';

// turmaId omitido: usa a turma do aluno, priorizando as do conselho (utils/turmaDoAluno).
const FIELD_MAP = {
  alunoId: 'aluno_id',
  turmaId: 'turma_id',
  alteracoesRealizadas: 'alteracoes_realizadas',
  riscoEvasao: 'risco_evasao'
};

// Garante a coluna risco_evasao em bancos criados antes dela, evitando que o deploy dependa
// de rodar schema.sql manualmente antes.
let colunaPronta = null;
function garantirColunaRisco() {
  colunaPronta ??= (async () => {
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'conselhos_deliberacoes' AND COLUMN_NAME = 'risco_evasao'`
    );
    if (Number(total) === 0) {
      await pool.query(
        'ALTER TABLE conselhos_deliberacoes ADD COLUMN risco_evasao BOOLEAN NOT NULL DEFAULT FALSE AFTER alteracoes_realizadas'
      );
    }
  })().catch((error) => {
    colunaPronta = null;
    throw error;
  });
  return colunaPronta;
}

const formatRow = (row) => (row ? { ...row, risco_evasao: Boolean(row.risco_evasao) } : null);

async function findAllByConselho(conselhoId) {
  await garantirColunaRisco();
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM conselhos_deliberacoes WHERE conselho_id = ? ORDER BY id`,
    [conselhoId]
  );
  return rows.map(formatRow);
}

async function findOne(conselhoId, id) {
  await garantirColunaRisco();
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM conselhos_deliberacoes WHERE conselho_id = ? AND id = ?`, [
    conselhoId,
    id
  ]);
  return formatRow(rows[0] ?? null);
}

async function create(conselhoId, data) {
  await garantirColunaRisco();
  const { alunoId, turmaId, alteracoesRealizadas, riscoEvasao } = await comTurmaNoInsert(data, conselhoId);
  const [result] = await pool.query(
    `INSERT INTO conselhos_deliberacoes (conselho_id, aluno_id, turma_id, alteracoes_realizadas, risco_evasao)
     VALUES (?, ?, ?, ?, ?)`,
    [conselhoId, alunoId, turmaId ?? null, alteracoesRealizadas, Boolean(riscoEvasao)]
  );
  return findOne(conselhoId, result.insertId);
}

async function update(conselhoId, id, dados) {
  await garantirColunaRisco();
  const atual = dados.alunoId !== undefined ? await findOne(conselhoId, id) : null;
  const data = await comTurmaNoUpdate(atual, dados, conselhoId);
  const { columns, values } = buildSet(FIELD_MAP, data, {
    riscoEvasao: (v) => Boolean(v)
  });

  if (columns.length > 0) {
    await pool.query(`UPDATE conselhos_deliberacoes SET ${columns.join(', ')} WHERE conselho_id = ? AND id = ?`, [
      ...values,
      conselhoId,
      id
    ]);
  }

  return findOne(conselhoId, id);
}

async function remove(conselhoId, id) {
  const [result] = await pool.query('DELETE FROM conselhos_deliberacoes WHERE conselho_id = ? AND id = ?', [
    conselhoId,
    id
  ]);
  return result.affectedRows > 0;
}

module.exports = {
  FIELDS: Object.keys(FIELD_MAP),
  findAllByConselho,
  findOne,
  create,
  update,
  remove
};
