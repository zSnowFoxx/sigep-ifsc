const pool = require('../config/database');
const buildSet = require('../utils/buildSet');
const { comTurmaNoInsert, comTurmaNoUpdate } = require('../utils/turmaDoAluno');

const COLUMNS = `id, aluno_id, turma_id, conselho_id, titulo, categoria, origem, servidor_responsavel_id,
  descricao_inicial, status, urgente, DATE_FORMAT(prazo, '%Y-%m-%d') AS prazo, data_criacao, criado_por`;

// Quem abriu o encaminhamento (usuário autenticado na criação). A coluna é criada em bancos
// anteriores a ela, para o deploy não depender de rodar schema.sql manualmente.
let colunaPronta = null;
function garantirColunaCriador() {
  colunaPronta ??= (async () => {
    const [rows] = await pool.query(
      `SELECT 1 FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'encaminhamentos' AND COLUMN_NAME = 'criado_por'`
    );
    if (rows.length === 0) {
      await pool.query('ALTER TABLE encaminhamentos ADD COLUMN criado_por INT UNSIGNED NULL AFTER data_criacao');
    }
  })().catch((error) => {
    colunaPronta = null;
    throw error;
  });
  return colunaPronta;
}

// Envolvidos em um encaminhamento: quem o abriu, o responsável, quem escreveu no histórico, os
// convocados do conselho em que foi criado e o coordenador do curso da turma do aluno.
// Recebe o id do usuário 5 vezes.
const SQL_ENVOLVIDO = `(
  e.criado_por = ?
  OR e.servidor_responsavel_id = ?
  OR EXISTS (SELECT 1 FROM encaminhamentos_acompanhamento a WHERE a.encaminhamento_id = e.id AND a.autor_id = ?)
  OR EXISTS (SELECT 1 FROM conselhos_servidores cs WHERE cs.conselho_id = e.conselho_id AND cs.usuario_id = ?)
  OR EXISTS (SELECT 1 FROM turmas t JOIN cursos c ON c.id = t.curso_id WHERE t.id = e.turma_id AND c.coordenador_id = ?)
)`;
const idsDoUsuario = (usuarioId) => Array(5).fill(usuarioId);

// turmaId omitido: usa a turma do aluno (utils/turmaDoAluno).
const FIELD_MAP = {
  alunoId: 'aluno_id',
  turmaId: 'turma_id',
  conselhoId: 'conselho_id',
  titulo: 'titulo',
  categoria: 'categoria',
  origem: 'origem',
  servidorResponsavelId: 'servidor_responsavel_id',
  descricaoInicial: 'descricao_inicial',
  status: 'status',
  urgente: 'urgente',
  prazo: 'prazo'
};

// urgente é TINYINT(1), que o mysql2 devolve como 0/1.
function toEncaminhamento(row) {
  return row && { ...row, urgente: Boolean(row.urgente) };
}

async function findAll() {
  await garantirColunaCriador();
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM encaminhamentos ORDER BY data_criacao DESC, id DESC`);
  return rows.map(toEncaminhamento);
}

async function findEnvolvidos(usuarioId) {
  await garantirColunaCriador();
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM encaminhamentos e WHERE ${SQL_ENVOLVIDO} ORDER BY data_criacao DESC, id DESC`,
    idsDoUsuario(usuarioId)
  );
  return rows.map(toEncaminhamento);
}

// null: o encaminhamento não existe; true/false: o usuário está ou não envolvido nele.
async function usuarioEnvolvido(id, usuarioId) {
  await garantirColunaCriador();
  const [rows] = await pool.query(`SELECT ${SQL_ENVOLVIDO} AS envolvido FROM encaminhamentos e WHERE e.id = ?`, [
    ...idsDoUsuario(usuarioId),
    id
  ]);
  return rows[0] ? Boolean(rows[0].envolvido) : null;
}

async function findById(id) {
  await garantirColunaCriador();
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM encaminhamentos WHERE id = ?`, [id]);
  return toEncaminhamento(rows[0] ?? null);
}

async function create(data) {
  const {
    alunoId,
    turmaId,
    conselhoId,
    titulo,
    categoria,
    origem,
    servidorResponsavelId,
    descricaoInicial,
    status,
    urgente,
    prazo
  } = await comTurmaNoInsert(data, data.conselhoId ?? null);

  await garantirColunaCriador();
  const [result] = await pool.query(
    `INSERT INTO encaminhamentos
       (aluno_id, turma_id, conselho_id, titulo, categoria, origem, servidor_responsavel_id,
        descricao_inicial, status, urgente, prazo, criado_por)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      alunoId,
      turmaId ?? null,
      conselhoId ?? null,
      titulo,
      categoria,
      origem ?? null,
      servidorResponsavelId ?? null,
      descricaoInicial ?? null,
      status ?? 'pendente',
      urgente ?? false,
      prazo ?? null,
      data.criadoPor ?? null
    ]
  );
  return findById(result.insertId);
}

async function update(id, dados) {
  const atual = dados.alunoId !== undefined ? await findById(id) : null;
  const data = await comTurmaNoUpdate(atual, dados, dados.conselhoId !== undefined ? dados.conselhoId : atual?.conselho_id);
  const { columns, values } = buildSet(FIELD_MAP, data, {
    status: (status) => status ?? 'pendente',
    urgente: (urgente) => urgente ?? false
  });

  if (columns.length > 0) {
    await pool.query(`UPDATE encaminhamentos SET ${columns.join(', ')} WHERE id = ?`, [...values, id]);
  }

  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM encaminhamentos WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  FIELDS: Object.keys(FIELD_MAP),
  findAll,
  findEnvolvidos,
  usuarioEnvolvido,
  findById,
  create,
  update,
  remove
};
