const pool = require('../config/database');
const withTransaction = require('../utils/transaction');
const toDateTime = require('../utils/dateTime');
const buildSet = require('../utils/buildSet');
const ataAssinaturaModel = require('./ataAssinatura.model');

const COLUMNS =
  'id, nome, tipo, status, conselho_origem_id, data_criacao, data_realizacao, modalidade, local, link_reuniao';

const FIELD_MAP = {
  nome: 'nome',
  tipo: 'tipo',
  status: 'status',
  conselhoOrigemId: 'conselho_origem_id',
  dataRealizacao: 'data_realizacao',
  modalidade: 'modalidade',
  local: 'local',
  linkReuniao: 'link_reuniao'
};

// Colunas do local da reunião (presencial, remoto ou híbrido), criadas em bancos anteriores a
// elas para que o deploy não dependa de rodar schema.sql manualmente.
const COLUNAS_LOCAL = [
  ['modalidade', "ENUM('presencial', 'remoto', 'hibrido') NULL AFTER data_realizacao"],
  ['local', 'VARCHAR(255) NULL AFTER modalidade'],
  ['link_reuniao', 'VARCHAR(500) NULL AFTER local']
];

let colunasProntas = null;
function garantirColunasLocal() {
  colunasProntas ??= (async () => {
    const [rows] = await pool.query(
      `SELECT COLUMN_NAME AS nome FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'conselhos_lista' AND COLUMN_NAME IN (?)`,
      [COLUNAS_LOCAL.map(([nome]) => nome)]
    );
    const existentes = new Set(rows.map((r) => r.nome));
    for (const [nome, definicao] of COLUNAS_LOCAL) {
      if (!existentes.has(nome)) {
        await pool.query(`ALTER TABLE conselhos_lista ADD COLUMN ${nome} ${definicao}`);
      }
    }

    // Bancos criados antes do Pré-Conselho (tipo = 3) tinham CHECK (tipo IN (1, 2)).
    try {
      const [checks] = await pool.query(
        `SELECT CHECK_CLAUSE AS clausula FROM information_schema.CHECK_CONSTRAINTS
         WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'ck_conselhos_tipo'`
      );
      if (checks[0] && !String(checks[0].clausula ?? '').includes('3')) {
        await pool.query('ALTER TABLE conselhos_lista DROP CHECK ck_conselhos_tipo');
        await pool.query('ALTER TABLE conselhos_lista ADD CONSTRAINT ck_conselhos_tipo CHECK (tipo IN (1, 2, 3))');
      }
    } catch {
      // Alguns servidores (ex.: TiDB sem CHECK ativo) ignoram CHECK_CONSTRAINTS.
    }
  })().catch((error) => {
    colunasProntas = null;
    throw error;
  });
  return colunasProntas;
}

async function attachRelacoes(conselhos) {
  if (conselhos.length === 0) {
    return conselhos;
  }

  const ids = conselhos.map((c) => c.id);
  const preIds = conselhos.filter((c) => c.tipo === 3).map((c) => c.id);
  const [[turmas], [servidores], assinaturas, linksPre] = await Promise.all([
    pool.query('SELECT conselho_id, turma_id FROM conselhos_turmas WHERE conselho_id IN (?) ORDER BY turma_id', [ids]),
    pool.query(
      'SELECT conselho_id, usuario_id, presente FROM conselhos_servidores WHERE conselho_id IN (?) ORDER BY usuario_id',
      [ids]
    ),
    ataAssinaturaModel.findByConselhoIds(ids),
    preIds.length > 0
      ? pool
          .query('SELECT conselho_id, ativo FROM pre_conselhos_links WHERE conselho_id IN (?)', [preIds])
          .then(([rows]) => rows)
          .catch(() => [])
      : Promise.resolve([])
  ]);

  const linkPorConselho = new Map(linksPre.map((l) => [l.conselho_id, Boolean(l.ativo)]));

  return conselhos.map((conselho) => ({
    ...conselho,
    preConselhoLinkAtivo: conselho.tipo === 3 ? (linkPorConselho.get(conselho.id) ?? true) : null,
    turmaIds: turmas.filter((row) => row.conselho_id === conselho.id).map((row) => row.turma_id),
    servidores: servidores
      .filter((row) => row.conselho_id === conselho.id)
      .map((row) => ({
        usuarioId: row.usuario_id,
        presente: row.presente === null ? null : Boolean(row.presente)
      })),
    assinaturas: assinaturas
      .filter((row) => row.conselho_id === conselho.id)
      .map((row) => ({
        usuarioId: row.usuario_id,
        assinadoEm: row.assinado_em,
        codigoVerificacao: row.codigo_verificacao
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

// Conselhos a que o usuário está vinculado: convocado como participante, ou coordenador do curso
// de alguma das turmas do conselho.
const SQL_VINCULADOS = `
  SELECT cs.conselho_id FROM conselhos_servidores cs WHERE cs.usuario_id = ?
  UNION
  SELECT ct.conselho_id FROM conselhos_turmas ct
  JOIN turmas t ON t.id = ct.turma_id
  JOIN cursos c ON c.id = t.curso_id
  WHERE c.coordenador_id = ?`;

async function findVinculados(usuarioId) {
  await garantirColunasLocal();
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM conselhos_lista WHERE id IN (${SQL_VINCULADOS}) ORDER BY data_criacao DESC, id DESC`,
    [usuarioId, usuarioId]
  );
  return attachRelacoes(rows);
}

// O aluno está matriculado em alguma turma do conselho?
async function alunoNoConselho(conselhoId, alunoId) {
  const [rows] = await pool.query(
    `SELECT 1 FROM matriculas m
     JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
     WHERE ct.conselho_id = ? AND m.aluno_id = ?
     LIMIT 1`,
    [conselhoId, alunoId]
  );
  return rows.length > 0;
}

// null: o conselho não existe; true/false: o usuário está ou não vinculado a ele.
async function usuarioVinculado(conselhoId, usuarioId) {
  const [rows] = await pool.query(
    `SELECT cl.id, cl.id IN (${SQL_VINCULADOS}) AS vinculado FROM conselhos_lista cl WHERE cl.id = ?`,
    [usuarioId, usuarioId, conselhoId]
  );
  return rows[0] ? Boolean(rows[0].vinculado) : null;
}

async function findAll() {
  await garantirColunasLocal();
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM conselhos_lista ORDER BY data_criacao DESC, id DESC`);
  return attachRelacoes(rows);
}

async function findById(id) {
  await garantirColunasLocal();
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM conselhos_lista WHERE id = ?`, [id]);
  const [conselho] = await attachRelacoes(rows);
  return conselho ?? null;
}

async function create(data) {
  const { nome, tipo, status, conselhoOrigemId, dataRealizacao, modalidade, local, linkReuniao, turmaIds, servidores } =
    data;

  await garantirColunasLocal();
  const id = await withTransaction(async (connection) => {
    const [result] = await connection.query(
      `INSERT INTO conselhos_lista (nome, tipo, status, conselho_origem_id, data_realizacao, modalidade, local, link_reuniao)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nome,
        tipo,
        status ?? 'agendado',
        conselhoOrigemId ?? null,
        toDateTime(dataRealizacao) ?? null,
        modalidade ?? null,
        local ?? null,
        linkReuniao ?? null
      ]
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

  await garantirColunasLocal();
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
  findVinculados,
  usuarioVinculado,
  alunoNoConselho,
  findById,
  create,
  update,
  remove
};
