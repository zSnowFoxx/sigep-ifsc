const pool = require('../config/database');
const { turmasDoUsuarioSubquery } = require('../utils/escopoCurso');

const numeroOuNulo = (v) => (v === null || v === undefined ? null : Number(v));

function roundOne(value) {
  return value === null || value === undefined ? null : Math.round(value * 10) / 10;
}

function classificarRisco(media, infrequencia) {
  let risco = 'baixo';
  const fatores = [];

  // Sem média lançada (null), só a frequência conta.
  const temMedia = media !== null && media !== undefined;

  if (temMedia && media <= 4) {
    risco = 'critico';
    fatores.push('Média muito baixa');
  } else if (temMedia && media < 5) {
    risco = 'alto';
    fatores.push('Média baixa');
  } else if (temMedia && media < 6) {
    risco = 'medio';
    fatores.push('Baixo rendimento');
  }

  if (infrequencia > 15 && infrequencia < 20) {
    if (risco === 'baixo') risco = 'medio';
    fatores.push('Baixa frequência');
  }

  if (infrequencia >= 20 || (temMedia && media < 4)) {
    risco = risco === 'critico' || risco === 'alto' ? 'critico' : 'alto';
    fatores.push('Risco alto de evasão');
  }

  return { risco, fatores };
}

// Filtros do painel de risco (todos opcionais). Com disciplina, o risco é calculado só com
// as notas dessa disciplina. A fase chega como "2ª Fase" ou "2" e é comparada com turmas.fase.
// Com escopo restrito (sem alunos.ver_todos), limita às turmas do usuário (a mesma regra dos
// cadastros) ou às do conselho convocado. O risco usa a média de todas as disciplinas do aluno,
// igual para todos os perfis; o filtro de disciplina continua restringindo às notas dela.
function buildRiskFilters({ periodo, curso, fase, turma, disciplina } = {}, escopo = {}) {
  const conditions = [];
  const params = [];

  if (periodo) {
    conditions.push("CONCAT(p.ano, '.', p.semestre) = ?");
    params.push(periodo);
  }
  if (curso) {
    conditions.push('c.nome = ?');
    params.push(curso);
  }
  if (fase) {
    conditions.push('t.fase = ?');
    params.push(parseInt(fase, 10) || 0);
  }
  if (turma) {
    conditions.push('t.nome = ?');
    params.push(turma);
  }
  if (disciplina) {
    conditions.push('d.nome = ?');
    params.push(disciplina);
  }
  if (escopo && !escopo.verTodos) {
    if (escopo.conselhoId) {
      conditions.push('t.id IN (SELECT ct.turma_id FROM conselhos_turmas ct WHERE ct.conselho_id = ?)');
      params.push(escopo.conselhoId);
    } else if (escopo.usuarioId) {
      const turmas = turmasDoUsuarioSubquery(escopo.usuarioId);
      conditions.push(`t.id IN (${turmas.sql})`);
      params.push(...turmas.params);
    }
  }

  return { where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

// Abono legal: as horas abonadas em conselho (conselhos_abonos) deixam de ser faltas, então saem
// da infrequência da nota. A carga horária segue a regra da tela do conselho: diário, disciplina
// ou horas lançadas ("80h" vira 80).
const INFREQUENCIA_EFETIVA = `GREATEST(nf.infrequencia - COALESCE(ab.horas, 0) * 100 / COALESCE(
    NULLIF(CAST(di.carga_horaria AS UNSIGNED), 0),
    NULLIF(CAST(d.carga_horaria AS UNSIGNED), 0),
    NULLIF(nf.presencas + nf.faltas_justificadas + nf.faltas_nao_justificadas, 0),
    1), 0)`;

// Um item por aluno e turma: média abaixo de 6 ou infrequência acima de 15% (risco médio ou maior).
async function findRiskStudents(filters, escopo = {}) {
  const { where, params } = buildRiskFilters(filters, escopo);
  const [rows] = await pool.query(
    `SELECT a.id, a.matricula, a.nome, t.nome AS turma,
       AVG(nf.media) AS media,
       AVG(${INFREQUENCIA_EFETIVA}) AS infrequencia
     FROM alunos a
     JOIN matriculas m ON m.aluno_id = a.id
     JOIN turmas t ON t.id = m.turma_id
     JOIN cursos c ON c.id = t.curso_id
     JOIN periodos p ON p.id = t.periodo_id
     JOIN notas_frequencias nf ON nf.matricula_id = m.id
     JOIN diarios di ON di.id = nf.diario_id
     JOIN disciplinas d ON d.id = di.disciplina_id
     LEFT JOIN (
       SELECT nota_frequencia_id, SUM(horas) AS horas FROM conselhos_abonos GROUP BY nota_frequencia_id
     ) ab ON ab.nota_frequencia_id = nf.id
     ${where}
     GROUP BY a.id, a.matricula, a.nome, t.id, t.nome
     -- Os mesmos limites de classificarRisco: média abaixo de 6 ou infrequência acima de 15%.
     HAVING
      AVG(nf.media) < 6
      OR AVG(${INFREQUENCIA_EFETIVA}) > 15
     ORDER BY a.nome`,
    params
  );

  return rows.map((row) => {
    // Classifica pelo valor exato, como o HAVING acima (média 5,97 é risco, mesmo exibida como 6,0).
    const media = numeroOuNulo(row.media);
    const infrequencia = numeroOuNulo(row.infrequencia);

    return {
      id: row.id,
      matricula: row.matricula,
      nome: row.nome,
      turma: row.turma,
      media: roundOne(media),
      infrequencia: roundOne(infrequencia),
      ...classificarRisco(media, infrequencia ?? 0)
    };
  });
}

// Turmas de um período ("2026.1") dentro do escopo do usuário; sem período, todas do escopo.
function turmasDoPeriodo(periodo, escopo = {}) {
  const conditions = [];
  const params = [];

  if (periodo) {
    conditions.push("CONCAT(p.ano, '.', p.semestre) = ?");
    params.push(periodo);
  }
  if (escopo && !escopo.verTodos && escopo.usuarioId) {
    const turmas = turmasDoUsuarioSubquery(escopo.usuarioId);
    conditions.push(`t.id IN (${turmas.sql})`);
    params.push(...turmas.params);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return {
    sql: `SELECT t.id FROM turmas t JOIN periodos p ON p.id = t.periodo_id JOIN cursos c ON c.id = t.curso_id ${where}`,
    params
  };
}

// Com período ou escopo restrito, as contagens se restringem às turmas visíveis.
async function getStats(periodo, escopo = {}) {
  const turmas = turmasDoPeriodo(periodo, escopo);
  const restrito = Boolean(periodo || (escopo && !escopo.verTodos && escopo.usuarioId));
  const [[[contagens]], alunosEmRisco] = await Promise.all([
    pool.query(
      `SELECT
         (SELECT COUNT(*) FROM (${turmas.sql}) tp) AS totalTurmas,
         ${
           restrito
             ? `(SELECT COUNT(DISTINCT m.aluno_id) FROM matriculas m WHERE m.turma_id IN (${turmas.sql}))`
             : '(SELECT COUNT(*) FROM alunos)'
         } AS totalAlunos,
         (SELECT COUNT(*) FROM encaminhamentos
          WHERE status <> 'finalizado' AND turma_id IN (${turmas.sql})) AS encaminhamentosAtivos`,
      [...turmas.params, ...(restrito ? turmas.params : []), ...turmas.params]
    ),
    findRiskStudents({ periodo }, escopo)
  ]);

  const { totalTurmas, totalAlunos, encaminhamentosAtivos } = contagens;
  const atencaoPedagogica = new Set(alunosEmRisco.map((aluno) => aluno.id)).size;
  const percentualAtencao =
    totalAlunos > 0 ? ((atencaoPedagogica / totalAlunos) * 100).toFixed(1) : '0.0';

  return {
    totalTurmas,
    totalAlunos,
    atencaoPedagogica,
    percentualAtencao,
    encaminhamentosAtivos
  };
}

// Com período, turmas e disciplinas se restringem às do período (e ao escopo do coordenador/professor).
async function getFilterOptions(periodo, escopo = {}) {
  const turmasPeriodo = turmasDoPeriodo(periodo, escopo);
  const restrito = Boolean(escopo && !escopo.verTodos && escopo.usuarioId);

  const cursosQuery = restrito
    ? pool.query(
        `SELECT DISTINCT c.nome, c.fases
         FROM cursos c
         JOIN turmas t ON t.curso_id = c.id
         WHERE t.id IN (${turmasDoUsuarioSubquery(escopo.usuarioId).sql})
         ORDER BY c.nome`,
        turmasDoUsuarioSubquery(escopo.usuarioId).params
      )
    : pool.query('SELECT nome, fases FROM cursos ORDER BY nome');

  const disciplinasQuery = periodo
    ? restrito
      ? pool.query(
          `SELECT DISTINCT d.nome
           FROM disciplinas d
           JOIN diarios di ON di.disciplina_id = d.id
           WHERE di.turma_id IN (${turmasPeriodo.sql})
           ORDER BY d.nome`,
          turmasPeriodo.params
        )
      : pool.query(
          `SELECT DISTINCT d.nome FROM disciplinas d
           JOIN diarios di ON di.disciplina_id = d.id
           WHERE di.turma_id IN (${turmasPeriodo.sql})
           ORDER BY d.nome`,
          turmasPeriodo.params
        )
    : restrito
      ? pool.query(
          `SELECT DISTINCT d.nome
           FROM disciplinas d
           JOIN diarios di ON di.disciplina_id = d.id
           WHERE di.turma_id IN (${turmasDoUsuarioSubquery(escopo.usuarioId).sql})
           ORDER BY d.nome`,
          turmasDoUsuarioSubquery(escopo.usuarioId).params
        )
      : pool.query('SELECT nome FROM disciplinas ORDER BY nome');

  const [[cursos], [turmas], [disciplinas]] = await Promise.all([
    cursosQuery,
    // O mesmo nome de turma se repete em períodos diferentes.
    pool.query(
      `SELECT DISTINCT nome FROM turmas WHERE id IN (${turmasPeriodo.sql}) ORDER BY nome`,
      turmasPeriodo.params
    ),
    disciplinasQuery
  ]);

  return {
    courses: cursos.map((c) => ({ nome: c.nome, fases: c.fases ?? 0 })),
    turmas: turmas.map((t) => t.nome),
    disciplines: disciplinas.map((d) => d.nome)
  };
}

// ---------------------------------------------------------------------------------------------
// Estatísticas dos alunos (gráficos do dashboard). Uma linha por aluno e turma, com a média e a
// infrequência efetiva (já com abonos), inclusive de quem ainda não tem nota lançada.

const FAIXAS_MEDIA = [
  { faixa: '0 a 2', min: 0, max: 2 },
  { faixa: '2 a 4', min: 2, max: 4 },
  { faixa: '4 a 6', min: 4, max: 6 },
  { faixa: '6 a 8', min: 6, max: 8 },
  { faixa: '8 a 10', min: 8, max: Infinity }
];
const FAIXAS_INFREQUENCIA = [
  { faixa: 'Até 5%', min: 0, max: 5 },
  { faixa: '5% a 10%', min: 5, max: 10 },
  { faixa: '10% a 15%', min: 10, max: 15 },
  { faixa: '15% a 20%', min: 15, max: 20 },
  { faixa: '20% ou mais', min: 20, max: Infinity }
];
const NIVEIS = ['baixo', 'medio', 'alto', 'critico'];

const media = (valores) => (valores.length > 0 ? roundOne(valores.reduce((s, v) => s + v, 0) / valores.length) : null);
const pct = (parte, total) => (total > 0 ? roundOne((parte * 100) / total) : 0);
const contarFaixas = (valores, faixas) =>
  faixas.map(({ faixa, min, max }) => ({ faixa, alunos: valores.filter((v) => v >= min && v < max).length }));

// Classifica cada linha (aluno x turma) e resume. Pura, para ser testada sem banco.
function resumirLinhas(linhas) {
  const classificadas = linhas.map((l) => {
    // Classifica pelo valor exato (igual ao painel de risco) e arredonda só para exibir.
    const semDados = l.media === null && l.infrequencia === null;
    const risco = semDados ? null : classificarRisco(l.media, l.infrequencia ?? 0).risco;
    return { ...l, media: roundOne(l.media), infrequencia: roundOne(l.infrequencia), risco };
  });
  const comMedia = classificadas.filter((l) => l.media !== null);
  const comFreq = classificadas.filter((l) => l.infrequencia !== null);
  const emRisco = (l) => l.risco !== null && l.risco !== 'baixo';

  return {
    classificadas,
    resumo: {
      alunos: new Set(classificadas.map((l) => l.alunoId)).size,
      matriculas: classificadas.length,
      mediaGeral: media(comMedia.map((l) => l.media)),
      infrequenciaMedia: media(comFreq.map((l) => l.infrequencia)),
      aprovacaoParcial: pct(comMedia.filter((l) => l.media >= 6).length, comMedia.length),
      acimaLimiteFaltas: pct(comFreq.filter((l) => l.infrequencia > 15).length, comFreq.length),
      semNotas: classificadas.filter((l) => l.media === null).length,
      emRisco: classificadas.filter(emRisco).length
    },
    risco: [
      ...NIVEIS.map((nivel) => ({ nivel, alunos: classificadas.filter((l) => l.risco === nivel).length })),
      { nivel: 'sem_dados', alunos: classificadas.filter((l) => l.risco === null).length }
    ],
    faixasMedia: contarFaixas(comMedia.map((l) => l.media), FAIXAS_MEDIA),
    faixasInfrequencia: contarFaixas(comFreq.map((l) => l.infrequencia), FAIXAS_INFREQUENCIA),
    emRisco
  };
}

// Agrupa as linhas por uma chave e resume cada grupo (turmas, períodos).
function porGrupo(classificadas, chave, rotulo, emRisco) {
  const grupos = new Map();
  for (const l of classificadas) {
    if (!grupos.has(l[chave])) grupos.set(l[chave], []);
    grupos.get(l[chave]).push(l);
  }
  return [...grupos.values()].map((ls) => {
    const risco = ls.filter(emRisco).length;
    return {
      ...rotulo(ls[0]),
      alunos: ls.length,
      emRisco: risco,
      percentualRisco: pct(risco, ls.length),
      media: media(ls.filter((l) => l.media !== null).map((l) => l.media)),
      infrequencia: media(ls.filter((l) => l.infrequencia !== null).map((l) => l.infrequencia))
    };
  });
}

const SQL_LINHAS = (where) => `
  SELECT a.id AS alunoId, t.id AS turmaId, t.nome AS turma, c.nome AS curso,
    CONCAT(p.ano, '.', p.semestre) AS periodo,
    AVG(nf.media) AS media,
    AVG(CASE WHEN nf.id IS NULL THEN NULL ELSE ${INFREQUENCIA_EFETIVA} END) AS infrequencia
  FROM alunos a
  JOIN matriculas m ON m.aluno_id = a.id
  JOIN turmas t ON t.id = m.turma_id
  JOIN cursos c ON c.id = t.curso_id
  JOIN periodos p ON p.id = t.periodo_id
  LEFT JOIN notas_frequencias nf ON nf.matricula_id = m.id
  LEFT JOIN diarios di ON di.id = nf.diario_id
  LEFT JOIN disciplinas d ON d.id = di.disciplina_id
  LEFT JOIN (
    SELECT nota_frequencia_id, SUM(horas) AS horas FROM conselhos_abonos GROUP BY nota_frequencia_id
  ) ab ON ab.nota_frequencia_id = nf.id
  ${where}
  GROUP BY a.id, t.id, t.nome, c.nome, p.ano, p.semestre`;

const normalizar = (rows) =>
  rows.map((r) => ({ ...r, media: numeroOuNulo(r.media), infrequencia: numeroOuNulo(r.infrequencia) }));

// Filtros iguais aos do painel de risco. A evolução por período ignora período, turma e
// disciplina (compara os semestres do mesmo curso e fase).
async function getEstatisticas(filtros = {}, escopo = {}) {
  const atual = buildRiskFilters(filtros, escopo);
  const historico = buildRiskFilters({ curso: filtros.curso, fase: filtros.fase }, escopo);

  const [[linhas], [linhasHistorico], [disciplinas]] = await Promise.all([
    pool.query(SQL_LINHAS(atual.where), atual.params),
    pool.query(SQL_LINHAS(historico.where), historico.params),
    pool.query(
      `SELECT d.id, d.nome AS disciplina,
         COUNT(nf.media) AS alunos,
         AVG(nf.media) AS media,
         SUM(nf.media < 6) AS abaixoDeSeis
       FROM notas_frequencias nf
       JOIN matriculas m ON m.id = nf.matricula_id
       JOIN alunos a ON a.id = m.aluno_id
       JOIN turmas t ON t.id = m.turma_id
       JOIN cursos c ON c.id = t.curso_id
       JOIN periodos p ON p.id = t.periodo_id
       JOIN diarios di ON di.id = nf.diario_id
       JOIN disciplinas d ON d.id = di.disciplina_id
       ${atual.where}
       GROUP BY d.id, d.nome
       HAVING COUNT(nf.media) > 0`,
      atual.params
    )
  ]);

  const { classificadas, resumo, risco, faixasMedia, faixasInfrequencia, emRisco } = resumirLinhas(normalizar(linhas));
  const historicoClassificado = resumirLinhas(normalizar(linhasHistorico)).classificadas;

  return {
    resumo,
    risco,
    faixasMedia,
    faixasInfrequencia,
    turmas: porGrupo(classificadas, 'turmaId', (l) => ({ turma: l.turma, curso: l.curso, periodo: l.periodo }), emRisco)
      .sort((a, b) => b.percentualRisco - a.percentualRisco || b.emRisco - a.emRisco),
    disciplinas: disciplinas
      .map((d) => ({
        disciplina: d.disciplina,
        alunos: Number(d.alunos),
        media: roundOne(Number(d.media)),
        abaixoDeSeis: Number(d.abaixoDeSeis),
        percentualAbaixo: pct(Number(d.abaixoDeSeis), Number(d.alunos))
      }))
      .sort((a, b) => b.percentualAbaixo - a.percentualAbaixo || b.abaixoDeSeis - a.abaixoDeSeis),
    periodos: porGrupo(historicoClassificado, 'periodo', (l) => ({ periodo: l.periodo }), emRisco).sort((a, b) =>
      a.periodo.localeCompare(b.periodo, 'pt-BR', { numeric: true })
    )
  };
}

module.exports = {
  getEstatisticas,
  resumirLinhas,
  getStats,
  getFilterOptions,
  findRiskStudents
};
