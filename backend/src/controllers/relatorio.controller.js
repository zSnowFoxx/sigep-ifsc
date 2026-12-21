// Relatórios em PDF das telas do sistema, no padrão visual da ata (utils/pdfPadrao.js). Cada um
// reúne o que a tela mostra ao usuário, com as mesmas regras de visibilidade, e aceita os filtros
// da tela pela query string. Toda emissão fica no log de auditoria (ação RELATORIO).
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { registrarLog } = require('../utils/auditoria');
const { TIPOS, RISCOS, formatarData, formatarHora } = require('../utils/ataFormatacao');
const {
  COR,
  SELOS_RISCO,
  SELO_NEUTRO,
  STATUS_ENCAMINHAMENTO,
  novoRelatorio,
  enviarPdf,
  secao,
  subtitulo,
  rotulo,
  paragrafo,
  ausente,
  aviso,
  cartoes,
  tabela,
  selo,
  garantirEspaco,
  marcar,
  x0,
  largura
} = require('../utils/pdfPadrao');

const dashboardModel = require('../models/dashboard.model');
const conselhoModel = require('../models/conselho.model');
const encaminhamentoModel = require('../models/encaminhamento.model');
const atendimentoModel = require('../models/atendimento.model');
const atendimentoSocialModel = require('../models/atendimentoSocial.model');
const logAuditoriaModel = require('../models/logAuditoria.model');
const relatorioModel = require('../models/relatorio.model');
const acompanhamentoModel = require('../models/acompanhamento.model');
const { resolverEscopoAcademico } = require('../middlewares/acessoAluno');
const { podeVerTodos: podeVerTodosConselhos } = require('../middlewares/acessoConselho');
const { podeVerTodos: podeVerTodosEncaminhamentos } = require('../middlewares/acessoEncaminhamento');
const { tabelasOcultas } = require('./logAuditoria.controller');

// ── Formatação ──

const q = (req, campo) => (typeof req.query[campo] === 'string' && req.query[campo].trim() ? req.query[campo].trim() : undefined);

// Busca sem acento e sem diferenciar maiúsculas, como nas telas.
const normalizar = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const numero = (v, casas = 1) =>
  v === null || v === undefined || Number.isNaN(Number(v))
    ? '—'
    : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
const pct = (v) => (v === null || v === undefined ? '—' : `${numero(v)}%`);
const porcentagem = (parte, total) => (total > 0 ? (parte * 100) / total : 0);

// Coluna DATE ("AAAA-MM-DD"), sem passar por Date (evita voltar um dia pelo fuso).
const dia = (valor) => {
  if (!valor) return '—';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}/.test(valor)) {
    const [a, m, d] = valor.slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  }
  return formatarData(valor);
};
const dataHora = (valor) => (valor ? `${formatarData(valor)} ${formatarHora(valor)}` : '—');

const SELO_RISCO = (nivel) => ({ selo: RISCOS[nivel] ?? 'sem dados', cores: SELOS_RISCO[nivel] ?? SELO_NEUTRO });

const nomeArquivo = (base) => `${base}-${new Date().toISOString().slice(0, 10)}.pdf`;

async function emissor(req) {
  return (await relatorioModel.usuariosPorId([req.user.id])).get(req.user.id)?.nome ?? null;
}

// Registra a emissão no log (quem, qual relatório, com quais filtros) sem o conteúdo.
const registrarEmissao = (req, tabela, filtros) =>
  registrarLog(req, { acao: 'RELATORIO', tabela, novos: { relatorio: tabela, filtros } });

// Tabela ou aviso, quando não há linhas.
function tabelaOuAviso(doc, colunas, linhas, mensagem) {
  if (linhas.length === 0) aviso(doc, mensagem);
  else tabela(doc, colunas, linhas);
}

// Contagem por um campo: [[valor, quantidade, %]], da maior para a menor.
function contagem(itens, chave, rotular = (v) => v) {
  const mapa = new Map();
  for (const i of itens) mapa.set(chave(i), (mapa.get(chave(i)) ?? 0) + 1);
  return [...mapa.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([valor, n]) => [rotular(valor) ?? '—', String(n), pct(porcentagem(n, itens.length))]);
}

// ?alunoId=N (opcional): relatório detalhado de um aluno.
function alunoIdDaQuery(req) {
  const valor = q(req, 'alunoId');
  if (valor === undefined) return undefined;
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'alunoId deve ser um número inteiro positivo');
  return id;
}

// Linha discreta de rodapé de um bloco ("Registrado por ...").
function nota(doc, conteudo) {
  garantirEspaco(doc, 16);
  doc.font('Helvetica').fontSize(8).fillColor(COR.suave);
  marcar(doc, 'P', () => doc.text(conteudo, x0(), doc.y + 3, { width: largura(doc) }));
  doc.moveDown(0.5);
}

// ── Dashboard ──

const FILTROS_PAINEL = ['periodo', 'curso', 'fase', 'turma', 'disciplina'];

const dashboard = asyncHandler(async (req, res) => {
  const filtros = Object.fromEntries(FILTROS_PAINEL.filter((c) => q(req, c)).map((c) => [c, q(req, c)]));
  const escopo = await resolverEscopoAcademico(req);
  const [stats, est, emRisco, emitidoPor] = await Promise.all([
    dashboardModel.getStats(filtros.periodo, escopo),
    dashboardModel.getEstatisticas(filtros, escopo),
    dashboardModel.findRiskStudents(filtros, escopo),
    emissor(req)
  ]);

  const doc = novoRelatorio({
    titulo: 'Painel de Risco Acadêmico',
    categoria: 'Dashboard',
    descricao: 'Indicadores de desempenho e frequência e alunos que precisam de atenção pedagógica.',
    filtros: [
      ['Período', filtros.periodo],
      ['Curso', filtros.curso],
      ['Fase', filtros.fase],
      ['Turma', filtros.turma],
      ['Disciplina', filtros.disciplina]
    ],
    emitidoPor,
    paisagem: true
  });

  cartoes(doc, [
    { rotulo: 'Turmas', valor: String(stats.totalTurmas) },
    { rotulo: 'Alunos', valor: String(stats.totalAlunos) },
    { rotulo: 'Atenção pedagógica', valor: String(stats.atencaoPedagogica), detalhe: `${numero(stats.percentualAtencao)}% dos alunos` },
    { rotulo: 'Encaminhamentos ativos', valor: String(stats.encaminhamentosAtivos) }
  ]);

  secao(doc, 1, 'Indicadores acadêmicos');
  const r = est.resumo;
  cartoes(doc, [
    { rotulo: 'Média geral', valor: r.mediaGeral === null ? null : numero(r.mediaGeral), vazio: 'Sem notas' },
    { rotulo: 'Infrequência média', valor: r.infrequenciaMedia === null ? null : pct(r.infrequenciaMedia), vazio: 'Sem dados' },
    { rotulo: 'Média 6 ou mais', valor: pct(r.aprovacaoParcial), detalhe: 'das matrículas com nota' },
    { rotulo: 'Faltas acima de 15%', valor: pct(r.acimaLimiteFaltas), detalhe: 'das matrículas com frequência' }
  ]);
  rotulo(doc, 'Distribuição por nível de risco', { reserva: 90 });
  const totalRisco = est.risco.reduce((s, x) => s + x.alunos, 0);
  tabela(
    doc,
    [
      { titulo: 'Nível', peso: 0.5 },
      { titulo: 'Matrículas', peso: 0.25, alinhar: 'right' },
      { titulo: '% do total', peso: 0.25, alinhar: 'right' }
    ],
    est.risco.map((x) => [SELO_RISCO(x.nivel), String(x.alunos), pct(porcentagem(x.alunos, totalRisco))])
  );

  secao(doc, 2, 'Turmas');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Turma', peso: 0.24 },
      { titulo: 'Curso', peso: 0.28 },
      { titulo: 'Período', peso: 0.09 },
      { titulo: 'Alunos', peso: 0.08, alinhar: 'right' },
      { titulo: 'Em risco', peso: 0.1, alinhar: 'right' },
      { titulo: 'Média', peso: 0.09, alinhar: 'right' },
      { titulo: 'Faltas', peso: 0.12, alinhar: 'right' }
    ],
    est.turmas.map((t) => [
      t.turma,
      t.curso,
      t.periodo,
      String(t.alunos),
      `${t.emRisco} (${numero(t.percentualRisco, 0)}%)`,
      numero(t.media),
      pct(t.infrequencia)
    ]),
    'Nenhuma turma com matrículas para os filtros aplicados.'
  );

  secao(doc, 3, 'Disciplinas com mais médias abaixo de 6');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Disciplina', peso: 0.52 },
      { titulo: 'Alunos', peso: 0.12, alinhar: 'right' },
      { titulo: 'Média', peso: 0.12, alinhar: 'right' },
      { titulo: 'Abaixo de 6', peso: 0.24, alinhar: 'right' }
    ],
    est.disciplinas
      .slice(0, 15)
      .map((d) => [d.disciplina, String(d.alunos), numero(d.media), `${d.abaixoDeSeis} (${numero(d.percentualAbaixo, 0)}%)`]),
    'Nenhuma nota lançada para os filtros aplicados.'
  );

  secao(doc, 4, `Alunos em atenção pedagógica (${emRisco.length})`);
  const ordem = { critico: 0, alto: 1, medio: 2, baixo: 3 };
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Aluno', peso: 0.32 },
      { titulo: 'Matrícula', peso: 0.15 },
      { titulo: 'Turma', peso: 0.2 },
      { titulo: 'Média', peso: 0.09, alinhar: 'right' },
      { titulo: 'Faltas', peso: 0.1, alinhar: 'right' },
      { titulo: 'Risco', peso: 0.14 }
    ],
    [...emRisco]
      .sort((a, b) => (ordem[a.risco] ?? 9) - (ordem[b.risco] ?? 9) || a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((a) => [a.nome, a.matricula, a.turma, numero(a.media), pct(a.infrequencia), SELO_RISCO(a.risco)]),
    'Nenhum aluno com média abaixo de 6 ou faltas acima de 15% para os filtros aplicados.'
  );

  await registrarEmissao(req, 'dashboard', filtros);
  enviarPdf(res, doc, nomeArquivo('relatorio-dashboard'));
});

// ── Conselhos ──

const STATUS_CONSELHO = {
  agendado: { selo: 'agendado', cores: { fundo: '#DBEAFE', texto: '#1E40AF' } },
  em_andamento: { selo: 'em andamento', cores: SELOS_RISCO.medio },
  encerrado: { selo: 'encerrado', cores: SELOS_RISCO.baixo }
};

const MODALIDADES_CONSELHO = { presencial: 'Presencial', remoto: 'Remoto', hibrido: 'Híbrido' };

const conselhos = asyncHandler(async (req, res) => {
  const filtros = { periodo: q(req, 'periodo'), tipo: q(req, 'tipo'), status: q(req, 'status') };
  const lista = (await podeVerTodosConselhos(req)) ? await conselhoModel.findAll() : await conselhoModel.findVinculados(req.user.id);
  const [turmas, emitidoPor] = await Promise.all([relatorioModel.turmasPorId(lista.flatMap((c) => c.turmaIds ?? [])), emissor(req)]);

  const filtrados = lista.filter(
    (c) =>
      (!filtros.periodo || (c.turmaIds ?? []).some((id) => turmas.get(id)?.periodo === filtros.periodo)) &&
      (!filtros.tipo || String(c.tipo) === filtros.tipo) &&
      (!filtros.status || c.status === filtros.status)
  );

  const doc = novoRelatorio({
    titulo: 'Conselhos de Classe',
    categoria: 'Conselhos',
    descricao: 'Conselhos agendados, em andamento e encerrados, com turmas, data e local.',
    filtros: [
      ['Período', filtros.periodo],
      ['Tipo', filtros.tipo && TIPOS[filtros.tipo]],
      ['Situação', filtros.status && (STATUS_CONSELHO[filtros.status]?.selo ?? filtros.status)]
    ],
    emitidoPor,
    paisagem: true
  });

  const conta = (status) => filtrados.filter((c) => c.status === status).length;
  cartoes(doc, [
    { rotulo: 'Conselhos', valor: String(filtrados.length) },
    { rotulo: 'Agendados', valor: String(conta('agendado')) },
    { rotulo: 'Em andamento', valor: String(conta('em_andamento')) },
    { rotulo: 'Encerrados', valor: String(conta('encerrado')) }
  ]);

  secao(doc, 1, 'Lista de conselhos');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Conselho', peso: 0.24 },
      { titulo: 'Tipo', peso: 0.1 },
      { titulo: 'Situação', peso: 0.11 },
      { titulo: 'Data', peso: 0.12 },
      { titulo: 'Turmas', peso: 0.25 },
      { titulo: 'Local', peso: 0.18 }
    ],
    filtrados.map((c) => [
      c.nome,
      TIPOS[c.tipo] ?? '—',
      STATUS_CONSELHO[c.status] ?? { selo: c.status, cores: SELO_NEUTRO },
      c.data_realizacao ? dataHora(c.data_realizacao) : 'A definir',
      (c.turmaIds ?? []).map((id) => turmas.get(id)?.nome ?? `Turma ${id}`).join(', ') || '—',
      [MODALIDADES_CONSELHO[c.modalidade], c.modalidade === 'remoto' ? null : c.local].filter(Boolean).join(' · ') || '—'
    ]),
    'Nenhum conselho encontrado para os filtros aplicados.'
  );

  await registrarEmissao(req, 'conselhos_lista', filtros);
  enviarPdf(res, doc, nomeArquivo('relatorio-conselhos'));
});

// ── Encaminhamentos ──

const TIPOS_ACOMPANHAMENTO = { criacao: 'Abertura', triagem: 'Triagem', relato: 'Acompanhamento', conclusao: 'Conclusão' };

// Um encaminhamento completo: dados, descrição inicial e o histórico de acompanhamento.
function blocoEncaminhamento(doc, e, { alunos, turmas, usuarios, historico }) {
  const status = STATUS_ENCAMINHAMENTO[e.status] ?? { rotulo: e.status, cores: SELO_NEUTRO };
  subtitulo(doc, `${e.titulo}${e.urgente ? ' (urgente)' : ''}`, `${e.categoria} · aberto em ${dia(e.data_criacao)}`);
  const aluno = alunos.get(e.aluno_id);
  const hoje = new Date().toISOString().slice(0, 10);
  cartoes(doc, [
    { rotulo: 'Aluno', valor: aluno ? `${aluno.nome}` : null, detalhe: aluno?.matricula },
    { rotulo: 'Turma', valor: turmas.get(e.turma_id)?.nome ?? null },
    { rotulo: 'Responsável', valor: usuarios.get(e.servidor_responsavel_id)?.nome ?? null, vazio: 'Não definido' },
    {
      rotulo: 'Prazo',
      valor: e.prazo ? dia(e.prazo) : null,
      vazio: 'Sem prazo',
      detalhe: e.status !== 'finalizado' && e.prazo && e.prazo < hoje ? 'vencido' : null
    }
  ]);
  garantirEspaco(doc, 20);
  const ySelo = doc.y;
  marcar(doc, 'P', () => {
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(COR.suave).text('SITUAÇÃO', x0(), ySelo + 3, { characterSpacing: 0.6, lineBreak: false });
    selo(doc, status.rotulo, status.cores, x0() + 62, ySelo);
  });
  doc.x = x0();
  doc.y = ySelo + 18;

  rotulo(doc, 'Descrição inicial');
  if (e.descricao_inicial) paragrafo(doc, e.descricao_inicial);
  else ausente(doc, 'Não informada.');

  rotulo(doc, `Histórico de acompanhamento (${historico.length})`, { reserva: 60 });
  if (historico.length === 0) {
    ausente(doc, 'Nenhum registro no histórico.');
  } else {
    tabela(
      doc,
      [
        { titulo: 'Data', peso: 0.14 },
        { titulo: 'Tipo', peso: 0.19 },
        { titulo: 'Registro', peso: 0.48 },
        { titulo: 'Autor', peso: 0.19 }
      ],
      historico.map((h) => [
        dataHora(h.data_registro),
        TIPOS_ACOMPANHAMENTO[h.tipo] ?? h.tipo,
        h.relato,
        h.autor_id ? usuarios.get(h.autor_id)?.nome ?? 'Usuário removido' : 'Sistema'
      ])
    );
  }
  doc.moveDown(0.6);
}

// Nomes de alunos, turmas e servidores (responsáveis e autores do histórico) dos encaminhamentos.
async function nomesDosEncaminhamentos(lista, historicos = []) {
  const [alunos, turmas, usuarios] = await Promise.all([
    relatorioModel.alunosPorId(lista.map((e) => e.aluno_id)),
    relatorioModel.turmasPorId(lista.map((e) => e.turma_id)),
    relatorioModel.usuariosPorId([...lista.map((e) => e.servidor_responsavel_id), ...historicos.map((h) => h.autor_id)])
  ]);
  return { alunos, turmas, usuarios };
}

// Relatório detalhado: um encaminhamento (/:id) ou todos os de um aluno (?alunoId), com o histórico.
async function encaminhamentosDetalhados(req, res, lista, { alunoId, encaminhamentoId }) {
  const historicos = await acompanhamentoModel.findAllByEncaminhamentos(lista.map((e) => e.id));
  const [nomes, emitidoPor] = await Promise.all([nomesDosEncaminhamentos(lista, historicos), emissor(req)]);
  const aluno = nomes.alunos.get(lista[0].aluno_id);
  const individual = encaminhamentoId !== undefined;

  const doc = novoRelatorio({
    titulo: individual ? 'Encaminhamento Pedagógico' : 'Encaminhamentos do Aluno',
    categoria: 'Encaminhamentos',
    descricao: aluno ? `${aluno.nome} · Matrícula ${aluno.matricula}` : undefined,
    filtros: null,
    emitidoPor
  });
  if (!individual) {
    const conta = (status) => lista.filter((e) => e.status === status).length;
    cartoes(doc, [
      { rotulo: 'Encaminhamentos', valor: String(lista.length) },
      { rotulo: 'Pendentes', valor: String(conta('pendente')) },
      { rotulo: 'Em andamento', valor: String(conta('em-andamento')) },
      { rotulo: 'Finalizados', valor: String(conta('finalizado')) }
    ]);
  }
  // Do mais antigo ao mais recente.
  [...lista].reverse().forEach((e, i) => {
    if (!individual) secao(doc, i + 1, `Encaminhamento de ${dia(e.data_criacao)}`);
    blocoEncaminhamento(doc, e, { ...nomes, historico: historicos.filter((h) => h.encaminhamento_id === e.id) });
  });

  await registrarEmissao(req, 'encaminhamentos', individual ? { encaminhamentoId } : { alunoId });
  enviarPdf(
    res,
    doc,
    nomeArquivo(individual ? `encaminhamento-${encaminhamentoId}` : `encaminhamentos-aluno-${alunoId}`)
  );
}

// /relatorios/encaminhamentos/:id (o acesso ao encaminhamento é conferido no router.param).
const encaminhamento = asyncHandler(async (req, res) => {
  const e = await encaminhamentoModel.findById(req.params.id);
  if (!e) throw new ApiError(404, 'Encaminhamento não encontrado');
  await encaminhamentosDetalhados(req, res, [e], { encaminhamentoId: e.id });
});

const encaminhamentos = asyncHandler(async (req, res) => {
  const alunoId = alunoIdDaQuery(req);
  const filtros = {
    status: q(req, 'status'),
    categoria: q(req, 'categoria'),
    origem: q(req, 'origem'),
    responsavel: q(req, 'responsavel'),
    busca: q(req, 'busca')
  };
  const lista = (await podeVerTodosEncaminhamentos(req))
    ? await encaminhamentoModel.findAll()
    : await encaminhamentoModel.findEnvolvidos(req.user.id);
  if (alunoId !== undefined) {
    // Só os encaminhamentos do aluno que o usuário já vê na tela.
    const doAluno = lista.filter((e) => e.aluno_id === alunoId);
    if (doAluno.length === 0) throw new ApiError(404, 'Nenhum encaminhamento deste aluno que você possa ver');
    return encaminhamentosDetalhados(req, res, doAluno, { alunoId });
  }
  const [alunos, turmas, usuarios, emitidoPor] = await Promise.all([
    relatorioModel.alunosPorId(lista.map((e) => e.aluno_id)),
    relatorioModel.turmasPorId(lista.map((e) => e.turma_id)),
    relatorioModel.usuariosPorId(lista.map((e) => e.servidor_responsavel_id)),
    emissor(req)
  ]);

  const termo = normalizar(filtros.busca).replace(/^#/, '');
  const filtrados = lista.filter((e) => {
    const aluno = alunos.get(e.aluno_id);
    return (
      (!filtros.status || e.status === filtros.status) &&
      (!filtros.categoria || e.categoria === filtros.categoria) &&
      (!filtros.origem || e.origem === filtros.origem) &&
      (!filtros.responsavel || usuarios.get(e.servidor_responsavel_id)?.nome === filtros.responsavel) &&
      (!termo ||
        normalizar(e.titulo).includes(termo) ||
        normalizar(aluno?.nome).includes(termo) ||
        normalizar(aluno?.matricula).includes(termo) ||
        String(e.id).includes(termo))
    );
  });

  const doc = novoRelatorio({
    titulo: 'Encaminhamentos Pedagógicos',
    categoria: 'Encaminhamentos',
    descricao: 'Situação, responsáveis e prazos dos encaminhamentos acompanhados.',
    filtros: [
      ['Situação', filtros.status && (STATUS_ENCAMINHAMENTO[filtros.status]?.rotulo ?? filtros.status)],
      ['Categoria', filtros.categoria],
      ['Origem', filtros.origem],
      ['Responsável', filtros.responsavel],
      ['Busca', filtros.busca]
    ],
    emitidoPor,
    paisagem: true
  });

  const hoje = new Date().toISOString().slice(0, 10);
  const conta = (status) => filtrados.filter((e) => e.status === status).length;
  cartoes(doc, [
    { rotulo: 'Encaminhamentos', valor: String(filtrados.length) },
    { rotulo: 'Pendentes', valor: String(conta('pendente')) },
    { rotulo: 'Em andamento', valor: String(conta('em-andamento')) },
    { rotulo: 'Finalizados', valor: String(conta('finalizado')) },
    {
      rotulo: 'Prazo vencido',
      valor: String(filtrados.filter((e) => e.status !== 'finalizado' && e.prazo && e.prazo < hoje).length),
      detalhe: `${filtrados.filter((e) => e.urgente && e.status !== 'finalizado').length} urgentes em aberto`
    }
  ]);

  secao(doc, 1, 'Por categoria');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Categoria', peso: 0.6 },
      { titulo: 'Encaminhamentos', peso: 0.2, alinhar: 'right' },
      { titulo: '% do total', peso: 0.2, alinhar: 'right' }
    ],
    contagem(filtrados, (e) => e.categoria),
    'Nenhum encaminhamento para os filtros aplicados.'
  );

  secao(doc, 2, 'Lista de encaminhamentos');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Aberto em', peso: 0.09 },
      { titulo: 'Encaminhamento', peso: 0.25 },
      { titulo: 'Aluno', peso: 0.19 },
      { titulo: 'Turma', peso: 0.13 },
      { titulo: 'Responsável', peso: 0.15 },
      { titulo: 'Prazo', peso: 0.08 },
      { titulo: 'Situação', peso: 0.11 }
    ],
    filtrados.map((e) => {
      const aluno = alunos.get(e.aluno_id);
      const status = STATUS_ENCAMINHAMENTO[e.status] ?? { rotulo: e.status, cores: SELO_NEUTRO };
      const vencido = e.status !== 'finalizado' && e.prazo && e.prazo < hoje;
      return [
        dia(e.data_criacao),
        `${e.titulo}${e.urgente ? ' (urgente)' : ''}\n${e.categoria}`,
        aluno ? `${aluno.nome}\n${aluno.matricula}` : '—',
        turmas.get(e.turma_id)?.nome ?? '—',
        usuarios.get(e.servidor_responsavel_id)?.nome ?? 'Não definido',
        e.prazo ? `${dia(e.prazo)}${vencido ? '\nvencido' : ''}` : '—',
        { selo: status.rotulo, cores: status.cores }
      ];
    }),
    'Nenhum encaminhamento para os filtros aplicados.'
  );

  await registrarEmissao(req, 'encaminhamentos', filtros);
  enviarPdf(res, doc, nomeArquivo('relatorio-encaminhamentos'));
});

// ── Atendimentos (NAE) ──

// ?alunoId: histórico de atendimentos do aluno, com o relato (só para quem tem atendimentos.ver).
async function historicoAtendimentosNae(req, res, alunoId, lista) {
  const doAluno = lista.filter((a) => a.aluno_id === alunoId);
  if (doAluno.length === 0) throw new ApiError(404, 'Este aluno não tem atendimentos registrados');
  const [alunos, turmas, usuarios, emitidoPor] = await Promise.all([
    relatorioModel.alunosPorId([alunoId]),
    relatorioModel.turmasPorId(doAluno.map((a) => a.turma_id)),
    relatorioModel.usuariosPorId(doAluno.map((a) => a.servidor_id)),
    emissor(req)
  ]);
  const aluno = alunos.get(alunoId);
  const doc = novoRelatorio({
    titulo: 'Histórico de Atendimentos do NAE',
    categoria: 'Atendimentos (NAE)',
    descricao: aluno ? `${aluno.nome} · Matrícula ${aluno.matricula}` : undefined,
    sigiloso: 'DOCUMENTO SIGILOSO · Contém o relato dos atendimentos. Uso restrito à Equipe Pedagógica/NAE; não compartilhe.',
    filtros: null,
    emitidoPor
  });
  // findAll vem do mais recente ao mais antigo; a linha do tempo vai do mais antigo.
  const ordem = [...doAluno].reverse();
  cartoes(doc, [
    { rotulo: 'Atendimentos', valor: String(doAluno.length) },
    { rotulo: 'Primeiro', valor: dia(ordem[0].data_atendimento) },
    { rotulo: 'Mais recente', valor: dia(doAluno[0].data_atendimento) }
  ]);
  secao(doc, 1, 'Acompanhamento individual');
  ordem.forEach((a, i) => {
    subtitulo(doc, `${i + 1}º atendimento · ${dataHora(a.data_atendimento)}`, [a.motivo, a.forma_contato].filter(Boolean).join(' · '));
    rotulo(doc, 'Relato');
    paragrafo(doc, a.relato);
    nota(doc, `Atendido por ${usuarios.get(a.servidor_id)?.nome ?? 'servidor não informado'} · Turma ${turmas.get(a.turma_id)?.nome ?? '—'}`);
  });
  await registrarEmissao(req, 'atendimentos', { alunoId });
  enviarPdf(res, doc, nomeArquivo(`historico-atendimentos-nae-${alunoId}`));
}

const atendimentos = asyncHandler(async (req, res) => {
  const alunoId = alunoIdDaQuery(req);
  const filtros = { motivo: q(req, 'motivo'), busca: q(req, 'busca') };
  const lista = await atendimentoModel.findAll();
  if (alunoId !== undefined) return historicoAtendimentosNae(req, res, alunoId, lista);
  const [alunos, turmas, usuarios, emitidoPor] = await Promise.all([
    relatorioModel.alunosPorId(lista.map((a) => a.aluno_id)),
    relatorioModel.turmasPorId(lista.map((a) => a.turma_id)),
    relatorioModel.usuariosPorId(lista.map((a) => a.servidor_id)),
    emissor(req)
  ]);
  const termo = normalizar(filtros.busca);
  const filtrados = lista.filter((a) => {
    const aluno = alunos.get(a.aluno_id);
    return (
      (!filtros.motivo || a.motivo === filtros.motivo) &&
      (!termo || normalizar(aluno?.nome).includes(termo) || normalizar(aluno?.matricula).includes(termo))
    );
  });

  const doc = novoRelatorio({
    titulo: 'Atendimentos do NAE',
    categoria: 'Atendimentos (NAE)',
    descricao: 'Atendimentos individuais registrados pela Equipe Pedagógica/NAE.',
    filtros: [
      ['Motivo', filtros.motivo],
      ['Busca', filtros.busca]
    ],
    sigiloso:
      'DOCUMENTO SIGILOSO · Uso restrito à Equipe Pedagógica/NAE. O relato dos atendimentos não é impresso neste relatório; consulte-o no sistema.',
    emitidoPor,
    paisagem: true
  });

  cartoes(doc, [
    { rotulo: 'Atendimentos', valor: String(filtrados.length) },
    { rotulo: 'Alunos atendidos', valor: String(new Set(filtrados.map((a) => a.aluno_id)).size) },
    { rotulo: 'Servidores', valor: String(new Set(filtrados.map((a) => a.servidor_id).filter(Boolean)).size) }
  ]);

  secao(doc, 1, 'Por motivo');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Motivo', peso: 0.6 },
      { titulo: 'Atendimentos', peso: 0.2, alinhar: 'right' },
      { titulo: '% do total', peso: 0.2, alinhar: 'right' }
    ],
    contagem(filtrados, (a) => a.motivo),
    'Nenhum atendimento para os filtros aplicados.'
  );

  secao(doc, 2, 'Lista de atendimentos');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Data', peso: 0.13 },
      { titulo: 'Aluno', peso: 0.24 },
      { titulo: 'Turma', peso: 0.15 },
      { titulo: 'Servidor', peso: 0.18 },
      { titulo: 'Motivo', peso: 0.17 },
      { titulo: 'Contato', peso: 0.13 }
    ],
    filtrados.map((a) => {
      const aluno = alunos.get(a.aluno_id);
      return [
        dataHora(a.data_atendimento),
        aluno ? `${aluno.nome}\n${aluno.matricula}` : '—',
        turmas.get(a.turma_id)?.nome ?? '—',
        usuarios.get(a.servidor_id)?.nome ?? '—',
        a.motivo,
        a.forma_contato ?? '—'
      ];
    }),
    'Nenhum atendimento para os filtros aplicados.'
  );

  await registrarEmissao(req, 'atendimentos', filtros);
  enviarPdf(res, doc, nomeArquivo('relatorio-atendimentos-nae'));
});

// ── Atendimento Social ──

const MODALIDADES = { presencial: 'Presencial', online: 'On-line', telefonico: 'Telefônico' };
const cursoSemestre = (a) =>
  a.curso_nome ? `${a.curso_nome}${a.turma_fase ? ` · ${a.turma_fase}º semestre` : ''}` : a.turma_nome ?? '—';
const motivoComOutro = (a) => (a.motivo === 'Outros' && a.motivo_outro ? `Outros: ${a.motivo_outro}` : a.motivo);

// Com ?alunoId: histórico completo do aluno (com descrição e dúvidas). Sem: lista geral, sem o
// conteúdo dos atendimentos, com o resumo por motivo e modalidade.
const atendimentosSociais = asyncHandler(async (req, res) => {
  const alunoId = alunoIdDaQuery(req);
  const filtros = { motivo: q(req, 'motivo'), modalidade: q(req, 'modalidade'), busca: q(req, 'busca') };
  const [lista, emitidoPor] = await Promise.all([atendimentoSocialModel.findAll({ alunoId }), emissor(req)]);
  const sigiloso =
    'DOCUMENTO SIGILOSO · Uso restrito ao Serviço Social. Os conselhos de classe recebem apenas data, modalidade e motivo dos atendimentos.';

  if (alunoId !== undefined) {
    if (lista.length === 0) throw new ApiError(404, 'Este aluno não tem atendimentos sociais registrados');
    const aluno = lista[0];
    const doc = novoRelatorio({
      titulo: 'Histórico de Atendimento Social',
      categoria: 'Atendimento Social',
      descricao: `${aluno.aluno_nome} · Matrícula ${aluno.aluno_matricula} · ${cursoSemestre(aluno)}`,
      filtros: null,
      sigiloso,
      emitidoPor
    });
    cartoes(doc, [
      { rotulo: 'Atendimentos', valor: String(lista.length) },
      { rotulo: 'Primeiro', valor: dia(lista[lista.length - 1].data_atendimento) },
      { rotulo: 'Mais recente', valor: dia(lista[0].data_atendimento) }
    ]);
    secao(doc, 1, 'Acompanhamento');
    // Do mais antigo ao mais recente, como uma linha do tempo.
    [...lista].reverse().forEach((a, i) => {
      subtitulo(doc, `${i + 1}º atendimento · ${dia(a.data_atendimento)}`, `${MODALIDADES[a.modalidade] ?? a.modalidade} · ${motivoComOutro(a)}`);
      rotulo(doc, 'Descrição da demanda');
      paragrafo(doc, a.descricao);
      rotulo(doc, 'Dúvidas');
      if (a.duvidas) paragrafo(doc, a.duvidas);
      else ausente(doc, 'Nenhuma registrada.');
      nota(doc, `Registrado por ${a.servidor_nome ?? 'servidor removido'} · ${cursoSemestre(a)}`);
    });
    await registrarEmissao(req, 'atendimentos_sociais', { alunoId });
    return enviarPdf(res, doc, nomeArquivo(`historico-atendimento-social-${alunoId}`));
  }

  const termo = normalizar(filtros.busca);
  const filtrados = lista.filter(
    (a) =>
      (!filtros.motivo || a.motivo === filtros.motivo) &&
      (!filtros.modalidade || a.modalidade === filtros.modalidade) &&
      (!termo || normalizar(a.aluno_nome).includes(termo) || normalizar(a.aluno_matricula).includes(termo))
  );
  const doc = novoRelatorio({
    titulo: 'Atendimento Social',
    categoria: 'Atendimento Social',
    descricao: 'Atendimentos do Serviço Social e alunos em acompanhamento.',
    filtros: [
      ['Motivo', filtros.motivo],
      ['Modalidade', filtros.modalidade && MODALIDADES[filtros.modalidade]],
      ['Busca', filtros.busca]
    ],
    sigiloso,
    emitidoPor,
    paisagem: true
  });
  cartoes(doc, [
    { rotulo: 'Atendimentos', valor: String(filtrados.length) },
    { rotulo: 'Alunos acompanhados', valor: String(new Set(filtrados.map((a) => a.aluno_id)).size) },
    ...Object.entries(MODALIDADES).map(([v, rotuloModalidade]) => ({
      rotulo: rotuloModalidade,
      valor: String(filtrados.filter((a) => a.modalidade === v).length)
    }))
  ]);
  secao(doc, 1, 'Por motivo principal');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Motivo', peso: 0.6 },
      { titulo: 'Atendimentos', peso: 0.2, alinhar: 'right' },
      { titulo: '% do total', peso: 0.2, alinhar: 'right' }
    ],
    contagem(filtrados, (a) => a.motivo),
    'Nenhum atendimento para os filtros aplicados.'
  );
  secao(doc, 2, 'Lista de atendimentos');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Data', peso: 0.09 },
      { titulo: 'Aluno', peso: 0.24 },
      { titulo: 'Curso e semestre', peso: 0.27 },
      { titulo: 'Modalidade', peso: 0.11 },
      { titulo: 'Motivo principal', peso: 0.29 }
    ],
    filtrados.map((a) => [
      dia(a.data_atendimento),
      `${a.aluno_nome}\n${a.aluno_matricula}`,
      cursoSemestre(a),
      MODALIDADES[a.modalidade] ?? a.modalidade,
      motivoComOutro(a)
    ]),
    'Nenhum atendimento para os filtros aplicados.'
  );
  await registrarEmissao(req, 'atendimentos_sociais', filtros);
  enviarPdf(res, doc, nomeArquivo('relatorio-atendimento-social'));
});

// ── Logs de auditoria ──

const LIMITE_LOGS = 2000;
// Mesmos nomes da tela de Logs (frontend/src/app/data/logsData.ts).
const ACOES = {
  INSERT: 'Criação',
  UPDATE: 'Alteração',
  DELETE: 'Exclusão',
  LOGIN: 'Login',
  LOGIN_FALHA: 'Login recusado',
  LOGOUT: 'Logout',
  ALTERAR_SENHA: 'Alteração de senha',
  REDEFINIR_SENHA: 'Redefinição de senha',
  IMPORTAR: 'Importação',
  IMPORTAR_RECUSA: 'Importação recusada',
  ASSINAR_ATA: 'Assinatura de ata',
  ASSINAR_ATA_FALHA: 'Assinatura recusada',
  RELATORIO: 'Relatório Emitido'
};
const SELOS_ACAO = {
  INSERT: SELOS_RISCO.baixo,
  UPDATE: { fundo: '#DBEAFE', texto: '#1E40AF' },
  DELETE: SELOS_RISCO.critico,
  LOGIN_FALHA: SELOS_RISCO.alto,
  IMPORTAR_RECUSA: SELOS_RISCO.alto,
  ASSINAR_ATA_FALHA: SELOS_RISCO.alto
};

// Filtros validados em validateQuery (req.filtros); o conteúdo dos registros não sai no PDF.
const logs = asyncHandler(async (req, res) => {
  const { pagina, limite, ...filtros } = req.filtros ?? {};
  const ocultas = await tabelasOcultas(req);
  const [resultado, emitidoPor] = await Promise.all([
    logAuditoriaModel.findAll({ ...filtros, tabelasOcultas: ocultas, pagina: 1, limite: LIMITE_LOGS }),
    emissor(req)
  ]);

  const doc = novoRelatorio({
    titulo: 'Logs de Auditoria',
    categoria: 'Auditoria',
    descricao: 'Ações registradas no sistema: quem fez, o quê e quando.',
    filtros: [
      ['Usuário', filtros.usuarioId && (resultado.itens[0]?.usuario_nome ?? `#${filtros.usuarioId}`)],
      ['Ação', filtros.acao && (ACOES[filtros.acao] ?? filtros.acao)],
      ['Tabela', filtros.tabela],
      ['Registro', filtros.registroId],
      ['De', filtros.de && formatarData(filtros.de)],
      ['Até', filtros.ate && formatarData(filtros.ate)],
      ['Busca', filtros.busca]
    ],
    emitidoPor,
    paisagem: true
  });

  const itens = resultado.itens;
  cartoes(doc, [
    { rotulo: 'Registros', valor: String(resultado.total), detalhe: resultado.total > LIMITE_LOGS ? `${LIMITE_LOGS} mais recentes listados` : null },
    { rotulo: 'Usuários', valor: String(new Set(itens.map((l) => l.usuario_id).filter(Boolean)).size) },
    { rotulo: 'Mais antigo', valor: itens.length ? dataHora(itens[itens.length - 1].data_hora) : null, vazio: '—' },
    { rotulo: 'Mais recente', valor: itens.length ? dataHora(itens[0].data_hora) : null, vazio: '—' }
  ]);
  if (resultado.total > LIMITE_LOGS) {
    aviso(doc, `Há ${resultado.total} registros para estes filtros; o relatório lista os ${LIMITE_LOGS} mais recentes. Refine os filtros para ver os demais.`);
  }

  secao(doc, 1, 'Por ação');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Ação', peso: 0.6 },
      { titulo: 'Registros', peso: 0.2, alinhar: 'right' },
      { titulo: '% do total', peso: 0.2, alinhar: 'right' }
    ],
    contagem(itens, (l) => l.acao, (a) => ACOES[a] ?? a),
    'Nenhum registro para os filtros aplicados.'
  );

  secao(doc, 2, 'Registros');
  tabelaOuAviso(
    doc,
    [
      { titulo: 'Data e hora', peso: 0.14 },
      { titulo: 'Usuário', peso: 0.26 },
      { titulo: 'Ação', peso: 0.14 },
      { titulo: 'Tabela', peso: 0.22 },
      { titulo: 'Registro', peso: 0.1 },
      { titulo: 'Endereço IP', peso: 0.14 }
    ],
    itens.map((l) => [
      dataHora(l.data_hora),
      l.usuario_nome ? `${l.usuario_nome}${l.usuario_siape ? `\nSIAPE ${l.usuario_siape}` : ''}` : 'Sistema / usuário removido',
      { selo: ACOES[l.acao] ?? l.acao, cores: SELOS_ACAO[l.acao] ?? SELO_NEUTRO },
      l.tabela_afetada,
      l.registro_id ?? '—',
      l.endereco_ip ?? '—'
    ]),
    'Nenhum registro para os filtros aplicados.'
  );

  // Gravado depois da consulta, para o próprio relatório não aparecer na lista.
  await registrarEmissao(req, 'logs_auditoria', filtros);
  enviarPdf(res, doc, nomeArquivo('relatorio-logs-auditoria'));
});

module.exports = { dashboard, conselhos, encaminhamentos, encaminhamento, atendimentos, atendimentosSociais, logs };
