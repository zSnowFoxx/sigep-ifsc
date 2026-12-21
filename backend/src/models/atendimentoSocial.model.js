const pool = require('../config/database');
const buildSet = require('../utils/buildSet');
const { turmaDoAluno } = require('../utils/turmaDoAluno');

// Formulário de Atendimento Social, preenchido só pela assistente social (função "Assistente
// Social", ver PERMISSOES_POR_FUNCAO em utils/rbac.js). Um aluno pode ter vários atendimentos: a
// lista dele é o histórico de acompanhamento. Os conselhos recebem só um resumo (datas,
// modalidade e motivo), nunca a descrição da demanda nem as dúvidas.

const MODALIDADES = ['presencial', 'online', 'telefonico'];
const MOTIVOS = [
  'Dificuldades socioeconômicas',
  'Dificuldades relacionadas à permanência estudantil',
  'Questões familiares',
  'Saúde e bem-estar',
  'Dificuldades acadêmicas',
  'Orientações sobre auxílios e benefícios estudantis',
  'Outros'
];

// A tabela também está em tests/database/schema.sql. É criada na primeira chamada, para o deploy
// não depender de rodar o script antes.
let pronta = null;
function garantirTabela() {
  pronta ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS atendimentos_sociais (
         id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
         aluno_id         INT UNSIGNED NOT NULL,
         turma_id         INT UNSIGNED NULL,
         data_atendimento DATE         NOT NULL,
         modalidade       VARCHAR(20)  NOT NULL,
         motivo           VARCHAR(80)  NOT NULL,
         motivo_outro     VARCHAR(255) NULL,
         descricao        TEXT         NOT NULL,
         duvidas          TEXT         NULL,
         servidor_id      INT UNSIGNED NULL,
         criado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
         atualizado_em    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
         PRIMARY KEY (id),
         KEY idx_atendimentos_sociais_aluno (aluno_id, data_atendimento),
         CONSTRAINT fk_atendimentos_sociais_aluno    FOREIGN KEY (aluno_id)    REFERENCES alunos (id)   ON DELETE CASCADE,
         CONSTRAINT fk_atendimentos_sociais_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id)   ON DELETE SET NULL,
         CONSTRAINT fk_atendimentos_sociais_servidor FOREIGN KEY (servidor_id) REFERENCES usuarios (id) ON DELETE SET NULL
       )`
    )
    .catch((error) => {
      pronta = null;
      throw error;
    });
  return pronta;
}

// Curso e semestre vêm da turma gravada no atendimento (a turma do aluno naquela data).
const SELECT = `
  SELECT a.id, a.aluno_id, al.nome AS aluno_nome, al.matricula AS aluno_matricula,
         a.turma_id, t.nome AS turma_nome, t.fase AS turma_fase, c.nome AS curso_nome,
         DATE_FORMAT(a.data_atendimento, '%Y-%m-%d') AS data_atendimento,
         a.modalidade, a.motivo, a.motivo_outro, a.descricao, a.duvidas,
         a.servidor_id, u.nome AS servidor_nome, a.criado_em, a.atualizado_em
  FROM atendimentos_sociais a
  JOIN alunos al      ON al.id = a.aluno_id
  LEFT JOIN turmas t  ON t.id = a.turma_id
  LEFT JOIN cursos c  ON c.id = t.curso_id
  LEFT JOIN usuarios u ON u.id = a.servidor_id`;

const FIELD_MAP = {
  alunoId: 'aluno_id',
  dataAtendimento: 'data_atendimento',
  modalidade: 'modalidade',
  motivo: 'motivo',
  motivoOutro: 'motivo_outro',
  descricao: 'descricao',
  duvidas: 'duvidas'
};

async function findAll({ alunoId } = {}) {
  await garantirTabela();
  const [rows] = alunoId
    ? await pool.query(`${SELECT} WHERE a.aluno_id = ? ORDER BY a.data_atendimento DESC, a.id DESC`, [alunoId])
    : await pool.query(`${SELECT} ORDER BY a.data_atendimento DESC, a.id DESC`);
  return rows;
}

async function findById(id) {
  await garantirTabela();
  const [rows] = await pool.query(`${SELECT} WHERE a.id = ?`, [id]);
  return rows[0] ?? null;
}

// "Outros" guarda o texto livre; os demais motivos não.
const outroSe = (motivo, texto) => (motivo === 'Outros' ? (texto?.trim() || null) : null);

async function create(data, servidorId) {
  await garantirTabela();
  const [result] = await pool.query(
    `INSERT INTO atendimentos_sociais
       (aluno_id, turma_id, data_atendimento, modalidade, motivo, motivo_outro, descricao, duvidas, servidor_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.alunoId,
      await turmaDoAluno(data.alunoId),
      data.dataAtendimento,
      data.modalidade,
      data.motivo,
      outroSe(data.motivo, data.motivoOutro),
      data.descricao.trim(),
      data.duvidas?.trim() || null,
      servidorId ?? null
    ]
  );
  return findById(result.insertId);
}

async function update(id, dados, atual) {
  await garantirTabela();
  const data = { ...dados };
  // Troca de aluno: a turma (curso e semestre) passa a ser a do novo aluno.
  if (data.alunoId !== undefined && data.alunoId !== atual.aluno_id) {
    data.turmaId = await turmaDoAluno(data.alunoId);
  }
  const motivo = data.motivo ?? atual.motivo;
  if (data.motivo !== undefined || data.motivoOutro !== undefined) {
    data.motivoOutro = outroSe(motivo, data.motivoOutro ?? atual.motivo_outro);
  }
  if (data.descricao !== undefined) data.descricao = data.descricao.trim();
  if (data.duvidas !== undefined) data.duvidas = data.duvidas?.trim() || null;

  const { columns, values } = buildSet({ ...FIELD_MAP, turmaId: 'turma_id' }, data);
  if (columns.length > 0) {
    await pool.query(`UPDATE atendimentos_sociais SET ${columns.join(', ')} WHERE id = ?`, [...values, id]);
  }
  return findById(id);
}

async function remove(id) {
  await garantirTabela();
  const [result] = await pool.query('DELETE FROM atendimentos_sociais WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

// Alunos para o formulário: nome, matrícula, curso e semestre (fase) da turma atual, com o total
// de atendimentos de cada um. Todos os alunos, independentemente do curso: a assistente social
// atende o câmpus inteiro.
async function findAlunos() {
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT al.id, al.nome, al.matricula, al.status,
            (SELECT COUNT(*) FROM atendimentos_sociais a WHERE a.aluno_id = al.id) AS total_atendimentos
     FROM alunos al
     ORDER BY al.nome`
  );
  if (rows.length === 0) return [];

  // Turma atual de cada aluno: matrícula ativa primeiro, depois o período mais recente.
  const [turmas] = await pool.query(
    `SELECT m.aluno_id, t.id AS turma_id, t.nome AS turma_nome, t.fase AS turma_fase, c.nome AS curso_nome
     FROM matriculas m
     JOIN turmas t   ON t.id = m.turma_id
     JOIN cursos c   ON c.id = t.curso_id
     JOIN periodos p ON p.id = t.periodo_id
     ORDER BY m.aluno_id, m.status = 'Ativo' DESC, p.ano DESC, p.semestre DESC, m.id DESC`
  );
  const atual = new Map();
  for (const t of turmas) if (!atual.has(t.aluno_id)) atual.set(t.aluno_id, t);

  return rows.map((al) => {
    const t = atual.get(al.id);
    return {
      ...al,
      total_atendimentos: Number(al.total_atendimentos),
      turma_id: t?.turma_id ?? null,
      turma_nome: t?.turma_nome ?? null,
      turma_fase: t?.turma_fase ?? null,
      curso_nome: t?.curso_nome ?? null
    };
  });
}

// Resumo para o conselho: alunos das turmas do conselho que têm atendimento social, com a data, a
// modalidade e o motivo de cada atendimento. Sem descrição, dúvidas, texto de "Outros" nem autor.
async function resumoDoConselho(conselhoId) {
  await garantirTabela();
  const [rows] = await pool.query(
    `SELECT a.aluno_id, DATE_FORMAT(a.data_atendimento, '%Y-%m-%d') AS data_atendimento, a.modalidade, a.motivo
     FROM atendimentos_sociais a
     WHERE a.aluno_id IN (
       SELECT m.aluno_id FROM matriculas m
       JOIN conselhos_turmas ct ON ct.turma_id = m.turma_id
       WHERE ct.conselho_id = ?
     )
     ORDER BY a.aluno_id, a.data_atendimento DESC, a.id DESC`,
    [conselhoId]
  );

  const porAluno = new Map();
  for (const r of rows) {
    if (!porAluno.has(r.aluno_id)) porAluno.set(r.aluno_id, { alunoId: r.aluno_id, total: 0, atendimentos: [] });
    const item = porAluno.get(r.aluno_id);
    item.total += 1;
    item.atendimentos.push({ data: r.data_atendimento, modalidade: r.modalidade, motivo: r.motivo });
  }
  return [...porAluno.values()];
}

module.exports = {
  MODALIDADES,
  MOTIVOS,
  FIELDS: Object.keys(FIELD_MAP),
  findAll,
  findById,
  create,
  update,
  remove,
  findAlunos,
  resumoDoConselho
};
