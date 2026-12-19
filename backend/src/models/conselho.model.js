const pool = require('../config/database');
const withTransaction = require('../utils/transaction');
const toDateTime = require('../utils/dateTime');
const buildSet = require('../utils/buildSet');

const COLUMNS = 'id, nome, tipo, status, conselho_origem_id, data_criacao, data_realizacao';

const FIELD_MAP = {
  nome: 'nome',
  tipo: 'tipo',
  status: 'status',
  conselhoOrigemId: 'conselho_origem_id',
  dataRealizacao: 'data_realizacao'
};

async function attachRelacoes(conselhos) {
  if (conselhos.length === 0) {
    return conselhos;
  }

  const ids = conselhos.map((c) => c.id);
  const [[turmas], [servidores]] = await Promise.all([
    pool.query('SELECT conselho_id, turma_id FROM conselhos_turmas WHERE conselho_id IN (?) ORDER BY turma_id', [ids]),
    pool.query(
      'SELECT conselho_id, usuario_id, presente FROM conselhos_servidores WHERE conselho_id IN (?) ORDER BY usuario_id',
      [ids]
    )
  ]);

  return conselhos.map((conselho) => ({
    ...conselho,
    turmaIds: turmas.filter((row) => row.conselho_id === conselho.id).map((row) => row.turma_id),
    servidores: servidores
      .filter((row) => row.conselho_id === conselho.id)
      .map((row) => ({
        usuarioId: row.usuario_id,
        presente: row.presente === null ? null : Boolean(row.presente)
      }))
  }));
}

// Mantém as turmas que continuam: remover uma turma apaga as demandas dela neste conselho.
async function setTurmas(connection, conselhoId, turmaIds) {
  const ids = [...new Set(turmaIds)];

  if (ids.length > 0) {
    await connection.query('DELETE FROM conselhos_turmas WHERE conselho_id = ? AND turma_id NOT IN (?)', [
      conselhoId,
      ids
    ]);
  } else {
    await connection.query('DELETE FROM conselhos_turmas WHERE conselho_id = ?', [conselhoId]);
  }

  const [rows] = await connection.query('SELECT turma_id FROM conselhos_turmas WHERE conselho_id = ?', [conselhoId]);
  const existentes = new Set(rows.map((row) => row.turma_id));
  const novas = ids.filter((id) => !existentes.has(id)).map((turmaId) => [conselhoId, turmaId]);

  if (novas.length > 0) {
    await connection.query('INSERT INTO conselhos_turmas (conselho_id, turma_id) VALUES ?', [novas]);
  }
}

// presente omitido mantém a presença já registrada do servidor.
async function setServidores(connection, conselhoId, servidores) {
  const ids = [...new Set(servidores.map((s) => s.usuarioId))];

  if (ids.length === 0) {
    await connection.query('DELETE FROM conselhos_servidores WHERE conselho_id = ?', [conselhoId]);
    return;
  }

  await connection.query('DELETE FROM conselhos_servidores WHERE conselho_id = ? AND usuario_id NOT IN (?)', [
    conselhoId,
    ids
  ]);
  await connection.query(
    `INSERT INTO conselhos_servidores (conselho_id, usuario_id, presente) VALUES ?
     ON DUPLICATE KEY UPDATE presente = COALESCE(VALUES(presente), conselhos_servidores.presente)`,
    [servidores.map((s) => [conselhoId, s.usuarioId, s.presente ?? null])]
  );
}

// Alunos das turmas do conselho (inclusive matrículas inativas, como na tela do conselho)
// que ainda não têm parecer (deliberação) neste conselho.
async function countAlunosSemParecer(conselhoId) {
  const [[row]] = await pool.query(
    `SELECT COUNT(DISTINCT m.aluno_id) AS total
     FROM matriculas m
     JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id AND ct.conselho_id = ?
     LEFT JOIN conselhos_deliberacoes d ON d.conselho_id = ct.conselho_id AND d.aluno_id = m.aluno_id
     WHERE d.id IS NULL`,
    [conselhoId]
  );
  return Number(row.total);
}

async function findAll() {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM conselhos_lista ORDER BY data_criacao DESC, id DESC`);
  return attachRelacoes(rows);
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM conselhos_lista WHERE id = ?`, [id]);
  const [conselho] = await attachRelacoes(rows);
  return conselho ?? null;
}

async function create(data) {
  const { nome, tipo, status, conselhoOrigemId, dataRealizacao, turmaIds, servidores } = data;

  const id = await withTransaction(async (connection) => {
    const [result] = await connection.query(
      `INSERT INTO conselhos_lista (nome, tipo, status, conselho_origem_id, data_realizacao)
       VALUES (?, ?, ?, ?, ?)`,
      [nome, tipo, status ?? 'agendado', conselhoOrigemId ?? null, toDateTime(dataRealizacao) ?? null]
    );

    await setTurmas(connection, result.insertId, turmaIds ?? []);
    await setServidores(connection, result.insertId, servidores ?? []);
    return result.insertId;
  });

  return findById(id);
}

async function update(id, data) {
  const { columns, values } = buildSet(FIELD_MAP, data, {
    status: (status) => status ?? 'agendado',
    dataRealizacao: toDateTime
  });

  await withTransaction(async (connection) => {
    if (columns.length > 0) {
      await connection.query(`UPDATE conselhos_lista SET ${columns.join(', ')} WHERE id = ?`, [...values, id]);
    }
    if (data.turmaIds !== undefined) {
      await setTurmas(connection, id, data.turmaIds);
    }
    if (data.servidores !== undefined) {
      await setServidores(connection, id, data.servidores);
    }
  });

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM conselhos_lista WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  countAlunosSemParecer,
  findAll,
  findById,
  create,
  update,
  remove
};
