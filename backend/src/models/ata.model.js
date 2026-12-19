const crypto = require('crypto');

const pool = require('../config/database');
const demandaModel = require('./conselhoDemanda.model');
const deliberacaoModel = require('./deliberacao.model');
const dashboardModel = require('./dashboard.model');
const ataAssinaturaModel = require('./ataAssinatura.model');

// A tabela também está em tests/database/schema.sql; é criada na primeira chamada para o deploy
// não depender de rodar o script antes.
let tabelaPronta = null;
function garantirTabela() {
  tabelaPronta ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS conselhos_atas (
         conselho_id    INT UNSIGNED NOT NULL,
         dados_snapshot JSON         NOT NULL,
         hash_sha256    CHAR(64)     NOT NULL,
         gerada_em      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
         gerada_por     INT UNSIGNED NULL,
         PRIMARY KEY (conselho_id),
         CONSTRAINT fk_conselhos_atas_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
         CONSTRAINT fk_conselhos_atas_usuario  FOREIGN KEY (gerada_por)  REFERENCES usuarios (id) ON DELETE SET NULL
       )`
    )
    .catch((error) => {
      tabelaPronta = null;
      throw error;
    });
  return tabelaPronta;
}

// Busca com lista de ids; lista vazia não vai ao banco (IN () é inválido).
async function consultaPorIds(sql, ids) {
  if (ids.length === 0) {
    return [];
  }
  const [rows] = await pool.query(sql, [ids]);
  return rows;
}

const indexarPorId = (rows) => new Map(rows.map((row) => [row.id, row]));

// Normaliza coluna DATE para "YYYY-MM-DD" antes de congelar no JSON, evitando deslocamento de fuso.
function normalizarDataPura(valor) {
  if (!valor) return null;
  if (typeof valor === 'string') return valor.slice(0, 10);
  const d = new Date(valor);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Dados da ata de um conselho a partir das tabelas atuais. Registros docentes e atendimentos do NAE
// ficam de fora: são registros individuais e sigilosos.
async function findDadosAta(conselho, { responsavelId = null, encerramento = null } = {}) {
  const conselhoId = conselho.id;

  const [turmas, servidores, demandas, deliberacoes, retificacoes, abonos] = await Promise.all([
    consultaPorIds('SELECT id, nome FROM turmas WHERE id IN (?)', conselho.turmaIds),
    consultaPorIds(
      `SELECT u.id, u.siape, u.nome, p.nome AS cargo
       FROM usuarios u
       LEFT JOIN perfis p ON p.id = u.perfil_id
       WHERE u.id IN (?)`,
      conselho.servidores.map((s) => s.usuarioId)
    ),
    demandaModel.findAllByConselho(conselhoId),
    deliberacaoModel.findAllByConselho(conselhoId),
    pool
      .query(
        `SELECT r.media_retificada, nf.media AS media_original, a.nome AS aluno, a.matricula, d.nome AS disciplina
         FROM conselhos_retificacoes r
         JOIN notas_frequencias nf ON nf.id = r.nota_frequencia_id
         JOIN matriculas m ON m.id = nf.matricula_id
         JOIN alunos a ON a.id = m.aluno_id
         JOIN diarios di ON di.id = nf.diario_id
         JOIN disciplinas d ON d.id = di.disciplina_id
         WHERE r.conselho_id = ?
         ORDER BY a.nome, d.nome`,
        [conselhoId]
      )
      .then(([rows]) => rows),
    pool
      .query(
        `SELECT ab.horas, ab.tipo, ab.fundamentacao, a.nome AS aluno, a.matricula, d.nome AS disciplina
         FROM conselhos_abonos ab
         JOIN notas_frequencias nf ON nf.id = ab.nota_frequencia_id
         JOIN matriculas m ON m.id = nf.matricula_id
         JOIN alunos a ON a.id = m.aluno_id
         JOIN diarios di ON di.id = nf.diario_id
         JOIN disciplinas d ON d.id = di.disciplina_id
         WHERE ab.conselho_id = ?
         ORDER BY a.nome, d.nome`,
        [conselhoId]
      )
      .then(([rows]) => rows)
  ]);

  const alunoIds = [
    ...deliberacoes.map((d) => d.aluno_id),
    ...demandas.map((d) => d.aluno_representante_id).filter((id) => id !== null)
  ];
  const alunos = indexarPorId(
    await consultaPorIds('SELECT id, nome, matricula FROM alunos WHERE id IN (?)', [...new Set(alunoIds)])
  );

  // Coordenação, período e matriculados vêm do cadastro; a situação de risco usa o painel de risco.
  const [coordenacao, matriculados] = await Promise.all([
    consultaPorIds(
      `SELECT t.id AS turma_id, c.nome AS curso, u.id AS coordenador_id, u.nome AS coordenador, CONCAT(p.ano, '.', p.semestre) AS periodo
       FROM turmas t
       JOIN cursos c ON c.id = t.curso_id
       JOIN periodos p ON p.id = t.periodo_id
       LEFT JOIN usuarios u ON u.id = c.coordenador_id
       WHERE t.id IN (?)`,
      conselho.turmaIds
    ),
    consultaPorIds(
      `SELECT turma_id, COUNT(*) AS total FROM matriculas
       WHERE status = 'Ativo' AND turma_id IN (?) GROUP BY turma_id`,
      conselho.turmaIds
    )
  ]);

  // O painel de risco filtra turma pelo nome; turmas com o mesmo nome em períodos diferentes
  // se misturariam. Por isso só entram os alunos matriculados nesta turma.
  const matriculasDaTurma = await consultaPorIds(
    `SELECT t.id AS turma_id, a.matricula
     FROM matriculas m
     JOIN alunos a ON a.id = m.aluno_id
     JOIN turmas t ON t.id = m.turma_id
     WHERE m.status = 'Ativo' AND t.id IN (?)`,
    conselho.turmaIds
  );
  const riscosPorTurma = new Map();
  for (const turma of turmas) {
    const matriculas = new Set(matriculasDaTurma.filter((m) => m.turma_id === turma.id).map((m) => m.matricula));
    if (matriculas.size === 0) {
      riscosPorTurma.set(turma.id, []);
      continue;
    }
    const riscos = await dashboardModel.findRiskStudents({ turma: turma.nome });
    riscosPorTurma.set(
      turma.id,
      riscos.filter((r) => r.risco !== 'baixo' && matriculas.has(r.matricula))
    );
  }

  const [registro, encaminhamentos, numeroAta] = await Promise.all([
    findRegistro(conselhoId),
    findEncaminhamentos(conselhoId),
    findNumeroAta(conselho)
  ]);

  // No momento do encerramento o middleware de auditoria ainda não gravou o log de status "encerrado":
  // preenchemos o encerramento e o responsável diretamente para ficarem congelados na ata.
  if (!registro.encerramento && encerramento) {
    registro.encerramento = encerramento;
  }
  if (!registro.responsavel && responsavelId) {
    const [rows] = await pool.query('SELECT id, nome FROM usuarios WHERE id = ?', [responsavelId]);
    if (rows[0]) {
      registro.responsavel = { id: rows[0].id, nome: rows[0].nome };
    }
  }

  return {
    conselho,
    registro,
    encaminhamentos,
    numeroAta,
    campus: process.env.ATA_CAMPUS?.trim() || null,
    turmas: indexarPorId(turmas),
    servidores: indexarPorId(servidores),
    alunos,
    demandas,
    deliberacoes,
    retificacoes,
    abonos,
    coordenacao,
    matriculados: new Map(matriculados.map((m) => [m.turma_id, m.total])),
    riscosPorTurma
  };
}

// Converte os Maps de findDadosAta em estruturas serializáveis para gravação em JSON.
// assinaturas nunca entram no snapshot: elas são anexadas depois, sem alterar o hash da ata.
function serializarSnapshot(dados) {
  const { assinaturas: _omit, ...conselhoSemAssinaturas } = dados.conselho;
  return {
    conselho: conselhoSemAssinaturas,
    registro: dados.registro,
    encaminhamentos: dados.encaminhamentos.map((e) => ({ ...e, prazo: normalizarDataPura(e.prazo) })),
    numeroAta: dados.numeroAta,
    campus: dados.campus,
    turmas: [...dados.turmas.values()],
    servidores: [...dados.servidores.values()],
    alunos: [...dados.alunos.values()],
    demandas: dados.demandas,
    deliberacoes: dados.deliberacoes,
    retificacoes: dados.retificacoes,
    abonos: dados.abonos,
    coordenacao: dados.coordenacao,
    matriculados: [...dados.matriculados.entries()],
    riscosPorTurma: [...dados.riscosPorTurma.entries()]
  };
}

function hidratarSnapshot(row) {
  const bruto = typeof row.dados_snapshot === 'string' ? JSON.parse(row.dados_snapshot) : row.dados_snapshot;
  return {
    conselho: bruto.conselho,
    registro: bruto.registro ?? {},
    encaminhamentos: bruto.encaminhamentos ?? [],
    numeroAta: bruto.numeroAta ?? null,
    campus: bruto.campus ?? null,
    turmas: indexarPorId(bruto.turmas ?? []),
    servidores: indexarPorId(bruto.servidores ?? []),
    alunos: indexarPorId(bruto.alunos ?? []),
    demandas: bruto.demandas ?? [],
    deliberacoes: bruto.deliberacoes ?? [],
    retificacoes: bruto.retificacoes ?? [],
    abonos: bruto.abonos ?? [],
    coordenacao: bruto.coordenacao ?? [],
    matriculados: new Map(bruto.matriculados ?? []),
    riscosPorTurma: new Map(bruto.riscosPorTurma ?? []),
    hashDocumento: row.hash_sha256,
    geradaEm: row.gerada_em
  };
}

async function findSnapshotByConselho(conselhoId) {
  await garantirTabela();
  const [rows] = await pool.query(
    'SELECT conselho_id, dados_snapshot, hash_sha256, gerada_em, gerada_por FROM conselhos_atas WHERE conselho_id = ?',
    [conselhoId]
  );
  return rows[0] ? hidratarSnapshot(rows[0]) : null;
}

// Congela os dados da ata em JSON e calcula o hash SHA-256. Idempotente: se já existir snapshot
// para o conselho, devolve o existente sem sobrescrever.
async function congelarAta(conselho, { responsavelId = null } = {}) {
  const existente = await findSnapshotByConselho(conselho.id);
  if (existente) {
    return existente;
  }

  const dados = await findDadosAta(conselho, { responsavelId, encerramento: new Date().toISOString() });
  const json = JSON.stringify(serializarSnapshot(dados));
  const hashSha256 = crypto.createHash('sha256').update(json).digest('hex');

  await garantirTabela();
  await pool.query(
    `INSERT IGNORE INTO conselhos_atas (conselho_id, dados_snapshot, hash_sha256, gerada_por)
     VALUES (?, ?, ?, ?)`,
    [conselho.id, json, hashSha256, responsavelId]
  );

  return findSnapshotByConselho(conselho.id);
}

// Dados completos para emissão do PDF e tela de assinaturas: snapshot congelado + assinaturas atuais.
// Conselhos encerrados antes do recurso de snapshot são congelados na primeira consulta.
async function obterDadosAtaParaEmissao(conselho) {
  const [snapshot, assinaturas] = await Promise.all([
    congelarAta(conselho),
    ataAssinaturaModel.findByConselho(conselho.id)
  ]);
  return { ...snapshot, assinaturas };
}

// Início e encerramento da reunião, pelo log de auditoria: o primeiro registro com status
// "em_andamento" (o conselho pode já ser criado assim) e o último com status "encerrado".
// O autor do encerramento é quem registrou a ata no sistema.
async function findRegistro(conselhoId) {
  const [rows] = await pool.query(
    `SELECT l.data_hora, l.usuario_id, u.nome AS usuario_nome,
            JSON_UNQUOTE(JSON_EXTRACT(l.dados_novos, '$.status')) AS status
     FROM logs_auditoria l
     LEFT JOIN usuarios u ON u.id = l.usuario_id
     WHERE l.tabela_afetada = 'conselhos_lista' AND l.registro_id = ? AND l.acao IN ('INSERT', 'UPDATE')
     ORDER BY l.data_hora, l.id_log`,
    [String(conselhoId)]
  );
  const inicio = rows.find((r) => r.status === 'em_andamento') ?? null;
  const encerramento = rows.filter((r) => r.status === 'encerrado').pop() ?? null;
  return {
    inicio: inicio?.data_hora ?? null,
    encerramento: encerramento?.data_hora ?? null,
    responsavel: encerramento?.usuario_id ? { id: encerramento.usuario_id, nome: encerramento.usuario_nome } : null
  };
}

// Encaminhamentos abertos durante o conselho. A descrição fica de fora: pode ter dados sigilosos.
async function findEncaminhamentos(conselhoId) {
  const [rows] = await pool.query(
    `SELECT e.titulo, e.categoria, e.status, e.urgente, e.prazo, a.nome AS aluno, a.matricula, u.nome AS responsavel
     FROM encaminhamentos e
     JOIN alunos a ON a.id = e.aluno_id
     LEFT JOIN usuarios u ON u.id = e.servidor_responsavel_id
     WHERE e.conselho_id = ?
     ORDER BY e.data_criacao, e.id`,
    [conselhoId]
  );
  return rows;
}

// Número da ata: posição do conselho entre os encerrados do mesmo ano, em ordem de realização.
async function findNumeroAta(conselho) {
  const [rows] = await pool.query(
    `SELECT id FROM conselhos_lista
     WHERE status = 'encerrado'
       AND YEAR(COALESCE(data_realizacao, data_criacao)) = (
         SELECT YEAR(COALESCE(data_realizacao, data_criacao)) FROM conselhos_lista WHERE id = ?
       )
     ORDER BY COALESCE(data_realizacao, data_criacao), id`,
    [conselho.id]
  );
  const posicao = rows.findIndex((r) => r.id === conselho.id);
  return posicao === -1 ? null : posicao + 1;
}

module.exports = {
  findDadosAta,
  serializarSnapshot,
  hidratarSnapshot,
  findSnapshotByConselho,
  congelarAta,
  obterDadosAtaParaEmissao
};
