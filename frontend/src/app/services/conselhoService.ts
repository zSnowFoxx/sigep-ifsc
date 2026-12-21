import { backend, HttpError, type Lookup } from "./apiClient";
import { getSessionSiape } from "./authService";
import { clearSession, getToken, SESSION_EXPIRED_EVENT } from "./session";
import { BACKEND_URL } from "../data/apiData";
import { periodoLabel } from "./cadastrosService";
import type {
  AbonoApi,
  AcompanhamentoApi,
  Aluno,
  AssinaturaAtaCriada,
  AtaAssinaturasStatus,
  Conselho,
  ConselhoDemanda,
  ConselhoPayload,
  DeliberacaoApi,
  Disciplina,
  EncaminhamentoApi,
  Professor,
  RegistroDocente,
  RegistroDocenteApi,
  RetificacaoApi,
  ReuniaoAberta,
  ReuniaoRealizada,
  StatusEncaminhamentoApi,
  TurmaData,
  TurmaForm,
} from "../types/conselho";
import type { Encaminhamento, Status } from "../types/encaminhamentos";
import type { StudentRisk } from "../types/dashboard";
import type { Periodo } from "../types/header";
import { DIFIC_PRESET, PONTOS_PRESET } from "../data/conselhoData";

export interface TurmaRef {
  id: number;
  nome: string;
  curso_id: number;
  periodo_id: number;
}

export interface CursoRef {
  id: number;
  nome: string;
  coordenador_id: number | null;
}

export interface ServidorRef {
  id: number;
  nome: string;
  siape?: string;
}

export interface PeriodoRef {
  id: number;
  ano: string;
  semestre: string;
  ativo: boolean;
}

export interface PedagogicoVinculoRef {
  curso_id: number;
  periodo_id: number;
  usuario_id: number;
}

export interface ConselhoRefs {
  turmas: TurmaRef[];
  cursos: CursoRef[];
  servidores: ServidorRef[];
  periodos: PeriodoRef[];
  pedagogicos: PedagogicoVinculoRef[];
}

export const conselhosService = {
  getAll: () => backend<Conselho[]>("/conselhos"),
  create: (data: ConselhoPayload) =>
    backend<Conselho>("/conselhos", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<ConselhoPayload>) =>
    backend<Conselho>(`/conselhos/${id}`, { method: "PUT", body: JSON.stringify(data) }),
};

export async function fetchConselhoRefs(): Promise<ConselhoRefs> {
  const [turmas, cursos, servidores, periodos, pedagogicos] = await Promise.all([
    backend<TurmaRef[]>("/turmas"),
    backend<CursoRef[]>("/cursos"),
    backend<ServidorRef[]>("/users"),
    backend<PeriodoRef[]>("/periodos"),
    backend<PedagogicoVinculoRef[]>("/cursos/equipe-pedagogica"),
  ]);
  return { turmas, cursos, servidores, periodos, pedagogicos };
}

// Coordenadores dos cursos das turmas informadas, sem repetir servidores.
export function coordenadoresDasTurmas(turmaIds: number[], refs: ConselhoRefs): ServidorRef[] {
  const cursoIds = new Set(refs.turmas.filter((t) => turmaIds.includes(t.id)).map((t) => t.curso_id));
  const coordenadorIds = new Set(
    refs.cursos.filter((c) => cursoIds.has(c.id) && c.coordenador_id !== null).map((c) => c.coordenador_id)
  );
  return refs.servidores.filter((s) => coordenadorIds.has(s.id));
}

export interface PendenciaPedagogica {
  cursoId: number;
  cursoNome: string;
  periodoId: number;
  periodoLabel: string;
}

// Servidores da Equipe Pedagógica vinculados ao (curso, semestre) das turmas informadas
// + lista de pares (curso, semestre) sem nenhum membro pedagógico vinculado.
export function pedagogicosDasTurmas(
  turmaIds: number[],
  refs: ConselhoRefs
): { servidores: ServidorRef[]; faltantes: PendenciaPedagogica[] } {
  const turmasSelecionadas = refs.turmas.filter((t) => turmaIds.includes(t.id));
  const pares = new Map<string, { cursoId: number; periodoId: number }>();
  for (const t of turmasSelecionadas) {
    pares.set(`${t.curso_id}:${t.periodo_id}`, { cursoId: t.curso_id, periodoId: t.periodo_id });
  }

  const cursosPorId = new Map(refs.cursos.map((c) => [c.id, c]));
  const periodosPorId = new Map(refs.periodos.map((p) => [p.id, p]));

  const usuarioIds = new Set<number>();
  const faltantes: PendenciaPedagogica[] = [];

  for (const { cursoId, periodoId } of pares.values()) {
    const vinculados = refs.pedagogicos.filter(
      (v) => v.curso_id === cursoId && v.periodo_id === periodoId
    );
    if (vinculados.length === 0) {
      const curso = cursosPorId.get(cursoId);
      const periodo = periodosPorId.get(periodoId);
      faltantes.push({
        cursoId,
        cursoNome: curso?.nome ?? `Curso ${cursoId}`,
        periodoId,
        periodoLabel: periodo ? `${periodo.ano}.${periodo.semestre}` : `Período ${periodoId}`,
      });
    } else {
      for (const v of vinculados) usuarioIds.add(v.usuario_id);
    }
  }

  return {
    servidores: refs.servidores.filter((s) => usuarioIds.has(s.id)),
    faltantes,
  };
}

// Converte data e hora dos inputs (data "YYYY-MM-DD", hora "HH:mm") em ISO 8601.
export const toDataRealizacao = (data: string, hora: string) => new Date(`${data}T${hora}`).toISOString();

const pad = (n: number) => String(n).padStart(2, "0");
export const formatData = (valor: string) => {
  // "YYYY-MM-DD" é data pura: new Date() a leria como UTC e mostraria o dia anterior.
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [ano, mes, dia] = valor.split("-");
    return `${dia}/${mes}/${ano}`;
  }
  const d = new Date(valor);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const formatCriadoEm = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};
export const formatHora = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const nomesTurmas = (conselho: Conselho, refs: ConselhoRefs) =>
  conselho.turmaIds.map((id) => refs.turmas.find((t) => t.id === id)?.nome ?? `Turma ${id}`);

const etapaDeTipo = (tipo: 1 | 2 | 3): "Pré-Conselho" | "Intermediário" | "Final" =>
  tipo === 3 ? "Pré-Conselho" : tipo === 1 ? "Intermediário" : "Final";

export function toReuniaoAberta(conselho: Conselho, refs: ConselhoRefs): ReuniaoAberta {
  return {
    id: conselho.id,
    titulo: conselho.nome,
    etapa: etapaDeTipo(conselho.tipo),
    curso: "",
    status: conselho.status === "em_andamento" ? "em_andamento" : "agendado",
    criadoEm: formatCriadoEm(conselho.data_criacao),
    data: conselho.data_realizacao ? formatData(conselho.data_realizacao) : undefined,
    hora: conselho.data_realizacao ? formatHora(conselho.data_realizacao) : undefined,
    docentes: conselho.servidores.length,
    rascunho: conselho.status === "em_andamento",
    turmas: nomesTurmas(conselho, refs),
    modalidade: conselho.modalidade ?? null,
    local: conselho.local ?? null,
    linkReuniao: conselho.link_reuniao ?? null,
    preConselhoLinkAtivo: conselho.preConselhoLinkAtivo ?? null,
  };
}

export function toReuniaoRealizada(
  conselho: Conselho,
  usuarioLogadoId: number | null = null
): ReuniaoRealizada {
  const presentes = conselho.servidores.filter((s) => s.presente === true);
  const assinaturas = conselho.assinaturas ?? [];
  const presentesIds = new Set(presentes.map((s) => s.usuarioId));
  const assinadasPresentes = assinaturas.filter((a) => presentesIds.has(a.usuarioId));
  return {
    id: conselho.id,
    titulo: conselho.nome,
    etapa: etapaDeTipo(conselho.tipo),
    curso: "",
    data: formatData(conselho.data_realizacao ?? conselho.data_criacao),
    docentes: conselho.servidores.length,
    presentesCount: presentes.length,
    assinaturasCount: assinadasPresentes.length,
    usuarioPodeAssinar: usuarioLogadoId !== null && presentesIds.has(usuarioLogadoId),
    usuarioJaAssinou:
      usuarioLogadoId !== null && assinaturas.some((a) => a.usuarioId === usuarioLogadoId),
  };
}

// ==========================================
// TELA DO CONSELHO (abas)
// ==========================================

export interface UsuarioApi { id: number; siape: string; nome: string; perfil_id: number }
export interface AlunoApi { id: number; matricula: string; nome: string; email?: string | null; turmaIds: number[] }
interface MatriculaApi { id: number; aluno_id: number; turma_id: number }
interface DiarioApi { id: number; disciplina_id: number; turma_id: number; professor_id: number | null; cargaHoraria: string | null }
interface DisciplinaApi { id: number; nome: string; cargaHoraria: string | null }
interface NotaApi {
  id: number;
  matricula_id: number;
  diario_id: number;
  media: number | null;
  infrequencia: number | null;
  presencas: number;
  faltas_justificadas: number;
  faltas_nao_justificadas: number;
}

export interface DadosConselho {
  conselho: Conselho;
  turmas: TurmaData[];
  alunos: Aluno[];
  participantes: Professor[];
  servidores: ServidorRef[];
  coordenadores: string[];
  disciplinas: Record<string, Disciplina[]>;
  demandas: ConselhoDemanda[];
  registros: RegistroDocente[];
  deliberacoes: DeliberacaoApi[];
  retificacoes: RetificacaoApi[];
  encaminhamentos: Encaminhamento[];
  usuarioLogadoId: number | null;
  referencias: ReferenciasConselho;
}

// Cadastros que não mudam durante a reunião: buscados uma vez, ao abrir o conselho.
export interface ReferenciasConselho {
  turmas: TurmaRef[];
  cursos: CursoRef[];
  usuarios: UsuarioApi[];
  perfis: Lookup[];
  periodos: Periodo[];
  alunos: AlunoApi[];
  matriculas: MatriculaApi[];
  diarios: DiarioApi[];
  disciplinas: DisciplinaApi[];
  notas: NotaApi[];
  riscos: StudentRisk[];
}

const STATUS_DA_API: Record<StatusEncaminhamentoApi, Status> = {
  pendente: "pendente",
  "em-andamento": "andamento",
  finalizado: "concluido",
};

const horas = (valor: string | null | undefined) => parseInt(valor ?? "", 10) || 0;
const textoOuNull = (valor: string) => (valor.trim() ? valor.trim() : null);

// A mesma regra de faltas é usada pelo backend para limitar os abonos (abono.model.js).
function toDisciplina(
  nota: NotaApi,
  diario: DiarioApi,
  disciplina: DisciplinaApi | undefined,
  professor: string,
  abonos: AbonoApi[]
): Disciplina {
  const contadas = nota.presencas + nota.faltas_justificadas + nota.faltas_nao_justificadas;
  const ch = horas(diario.cargaHoraria) || horas(disciplina?.cargaHoraria) || contadas || 1;
  const base = { notaId: nota.id, nome: disciplina?.nome ?? "Disciplina", professor, ch, nota: nota.media ?? 0, abonos };

  // Sem horas lançadas, as faltas vêm do percentual de infrequência do SIGAA (sem separar as justificadas).
  const semHoras = contadas === 0 && nota.infrequencia !== null;
  const faltas = semHoras ? Math.round((ch * (nota.infrequencia ?? 0)) / 100) : 0;
  const presentes = semHoras ? ch - faltas : nota.presencas;
  const faltasJust = semHoras ? 0 : nota.faltas_justificadas;
  const faltasNaoJust = semHoras ? faltas : nota.faltas_nao_justificadas;

  // Abono legal: as horas abonadas em conselho deixam de ser faltas e contam como presença
  // (entram no percentual de frequência e no limite de 25% da LDB).
  const abonadas = Math.min(abonos.reduce((s, a) => s + a.horas, 0), faltasNaoJust);
  return { ...base, presentes: presentes + abonadas, faltasJust, faltasNaoJust: faltasNaoJust - abonadas };
}

export function toEncaminhamento(
  e: EncaminhamentoApi,
  acompanhamentos: AcompanhamentoApi[],
  alunos: Map<number, AlunoApi>,
  turmas: Map<number, TurmaRef>,
  usuarios: Map<number, UsuarioApi>
): Encaminhamento {
  const aluno = alunos.get(e.aluno_id);
  const conclusao = [...acompanhamentos].reverse().find((a) => a.tipo === "conclusao");
  const ultimoRelato = [...acompanhamentos].reverse().find((a) => a.tipo === "relato");
  return {
    id: e.id,
    titulo: e.titulo,
    alunoId: e.aluno_id,
    aluno: aluno?.nome ?? "",
    matricula: aluno?.matricula ?? "",
    turma: turmas.get(e.turma_id)?.nome ?? "",
    origem: e.origem ?? "",
    categoria: e.categoria,
    responsavel: (e.servidor_responsavel_id && usuarios.get(e.servidor_responsavel_id)?.nome) || "",
    prazo: e.prazo ? formatData(e.prazo) : undefined,
    ultimoRelato: ultimoRelato ? formatCriadoEm(ultimoRelato.data_registro) : undefined,
    descricao: e.descricao_inicial ?? undefined,
    urgente: e.urgente,
    status: STATUS_DA_API[e.status],
    parecer: conclusao?.relato ?? "",
    evolucoes: acompanhamentos.map((a) => ({
      data: formatData(a.data_registro),
      autor: (a.autor_id && usuarios.get(a.autor_id)?.nome) || "Sistema",
      texto: a.relato,
      tipo: a.tipo,
    })),
  };
}

async function carregarReferencias(conselhoId: number): Promise<ReferenciasConselho> {
  const qs = `?conselhoId=${conselhoId}`;
  const [turmas, cursos, usuarios, perfis, periodos, alunos, matriculas, diarios, disciplinas, notas, riscos] =
    await Promise.all([
      backend<TurmaRef[]>(`/turmas${qs}`),
      backend<CursoRef[]>(`/cursos${qs}`),
      backend<UsuarioApi[]>("/users"),
      backend<Lookup[]>("/perfis"),
      backend<Periodo[]>("/periodos"),
      backend<AlunoApi[]>(`/alunos${qs}`),
      backend<MatriculaApi[]>(`/matriculas${qs}`),
      backend<DiarioApi[]>(`/diarios${qs}`),
      backend<DisciplinaApi[]>(`/disciplinas${qs}`),
      backend<NotaApi[]>(`/notas-frequencias${qs}`),
      backend<StudentRisk[]>(`/dashboard/risk-students${qs}`),
    ]);
  return { turmas, cursos, usuarios, perfis, periodos, alunos, matriculas, diarios, disciplinas, notas, riscos };
}

// Sem as referências, carrega tudo; com elas (atualizações durante a reunião), só o que os participantes alteram.
export async function carregarConselho(conselhoId: number, referencias?: ReferenciasConselho): Promise<DadosConselho> {
  const base = `/conselhos/${conselhoId}`;
  const [
    refs, conselho, demandas, registrosApi, deliberacoes, encaminhamentosApi, acompanhamentosApi, abonos, retificacoes,
  ] = await Promise.all([
    referencias ?? carregarReferencias(conselhoId),
    backend<Conselho>(base),
    backend<ConselhoDemanda[]>(`${base}/demandas`),
    backend<RegistroDocenteApi[]>(`${base}/registros-docentes`),
    backend<DeliberacaoApi[]>(`${base}/deliberacoes`),
    backend<EncaminhamentoApi[]>("/encaminhamentos"),
    backend<AcompanhamentoApi[]>("/encaminhamentos/acompanhamentos"),
    backend<AbonoApi[]>(`${base}/abonos`),
    backend<RetificacaoApi[]>(`${base}/retificacoes`),
  ]);
  const {
    turmas: turmasApi, cursos, usuarios: usuariosApi, perfis, periodos, alunos: alunosApi, matriculas, diarios,
    disciplinas: disciplinasApi, notas, riscos,
  } = refs;

  const turmaIds = new Set(conselho.turmaIds);

  // Inclui matrículas inativas: um conselho já realizado continua mostrando quem estava nas turmas.
  const matriculasDoConselho = matriculas.filter((m) => turmaIds.has(m.turma_id));
  const turmasDoAluno = new Map<number, number[]>();
  for (const m of matriculasDoConselho) {
    turmasDoAluno.set(m.aluno_id, [...(turmasDoAluno.get(m.aluno_id) ?? []), m.turma_id]);
  }
  const turmasPorId = new Map(turmasApi.map((t) => [t.id, t]));
  const usuarios = new Map(usuariosApi.map((u) => [u.id, u]));
  const alunosPorId = new Map(alunosApi.map((a) => [a.id, a]));
  const diariosPorId = new Map(diarios.map((d) => [d.id, d]));
  const disciplinasPorId = new Map(disciplinasApi.map((d) => [d.id, d]));
  const nomesDasTurmas = conselho.turmaIds.map((id) => turmasPorId.get(id)?.nome ?? `Turma ${id}`);

  // Atenção e risco seguem o painel de risco do dashboard, restrito às turmas deste conselho.
  const alunos: Aluno[] = alunosApi
    .filter((a) => turmasDoAluno.has(a.id))
    .map((a) => {
      const riscosDoAluno = riscos.filter((r) => r.matricula === a.matricula && nomesDasTurmas.includes(r.turma));
      return {
        id: a.id,
        matricula: a.matricula,
        nome: a.nome,
        email: a.email ?? null,
        atencao: riscosDoAluno.length > 0,
        risco: riscosDoAluno.some((r) => r.fatores.includes("Risco alto de evasão")),
        turma: (turmasDoAluno.get(a.id) ?? []).map((id) => turmasPorId.get(id)?.nome).join(", "),
      };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const coordenadorDaTurma = (turma: TurmaRef | undefined) => {
    const coordId = cursos.find((c) => c.id === turma?.curso_id)?.coordenador_id;
    return (coordId && usuarios.get(coordId)?.nome) || "—";
  };

  const turmas: TurmaData[] = conselho.turmaIds.map((id) => {
    const turma = turmasPorId.get(id);
    const periodo = periodos.find((p) => p.id === turma?.periodo_id);
    return {
      id,
      nome: turma?.nome ?? `Turma ${id}`,
      alunosList: alunos.filter((a) => turmasDoAluno.get(a.id)?.includes(id)),
      coord: coordenadorDaTurma(turma),
      semestre: periodo ? periodoLabel(periodo) : "",
    };
  });

  const coordenadores = [...new Set(turmas.map((t) => t.coord).filter((c) => c !== "—"))];

  const participantes: Professor[] = conselho.servidores.map((s) => {
    const usuario = usuarios.get(s.usuarioId);
    const disciplinasLecionadas = [
      ...new Set(
        diarios
          .filter((d) => d.professor_id === s.usuarioId && turmaIds.has(d.turma_id))
          .map((d) => disciplinasPorId.get(d.disciplina_id)?.nome)
          .filter(Boolean)
      ),
    ];
    return {
      usuarioId: s.usuarioId,
      nome: usuario?.nome ?? `Servidor ${s.usuarioId}`,
      cargo: perfis.find((p) => p.id === usuario?.perfil_id)?.nome ?? "",
      disciplina: disciplinasLecionadas.join(", ") || "—",
      presente: s.presente === true,
    };
  });

  const abonosPorNota = new Map<number, AbonoApi[]>();
  for (const a of abonos) {
    abonosPorNota.set(a.nota_frequencia_id, [...(abonosPorNota.get(a.nota_frequencia_id) ?? []), a]);
  }

  const disciplinas: Record<string, Disciplina[]> = {};
  for (const aluno of alunos) {
    const matriculaIds = new Set(matriculasDoConselho.filter((m) => m.aluno_id === aluno.id).map((m) => m.id));
    disciplinas[aluno.matricula] = notas
      .filter((n) => matriculaIds.has(n.matricula_id))
      .flatMap((n) => {
        const diario = diariosPorId.get(n.diario_id);
        if (!diario) return [];
        const professor = (diario.professor_id && usuarios.get(diario.professor_id)?.nome) || "—";
        return [toDisciplina(n, diario, disciplinasPorId.get(diario.disciplina_id), professor, abonosPorNota.get(n.id) ?? [])];
      });
  }

  const registros: RegistroDocente[] = registrosApi.map((r) => {
    const aluno = alunosPorId.get(r.aluno_id);
    return {
      id: r.id,
      titulo: r.titulo,
      categoria: r.categoria,
      aluno: aluno?.nome ?? "",
      matricula: aluno?.matricula ?? "",
      turma: turmasPorId.get(r.turma_id)?.nome ?? "",
      docente: usuarios.get(r.docente_id)?.nome ?? "",
      data: formatData(r.data_registro),
      descricao: r.registro,
      encOpcao: r.encaminhamento_id ? "existente" : null,
      encId: r.encaminhamento_id,
    };
  });

  // Encaminhamentos dos alunos do conselho, inclusive os criados em turmas anteriores.
  const alunoIds = new Set(alunos.map((a) => a.id));
  const acompanhamentosPorEnc = new Map<number, AcompanhamentoApi[]>();
  for (const a of acompanhamentosApi) {
    acompanhamentosPorEnc.set(a.encaminhamento_id, [...(acompanhamentosPorEnc.get(a.encaminhamento_id) ?? []), a]);
  }
  const encaminhamentos = encaminhamentosApi
    .filter((e) => alunoIds.has(e.aluno_id))
    .map((e) => {
      const enc = toEncaminhamento(e, acompanhamentosPorEnc.get(e.id) ?? [], alunosPorId, turmasPorId, usuarios);
      if (turmaIds.has(e.turma_id)) return enc;
      const periodo = periodos.find((p) => p.id === turmasPorId.get(e.turma_id)?.periodo_id);
      return { ...enc, turmaAnterior: true, turma: periodo ? `${enc.turma} (${periodoLabel(periodo)})` : enc.turma };
    });

  const siape = getSessionSiape();

  return {
    conselho,
    turmas,
    alunos,
    participantes,
    servidores: usuariosApi.map((u) => ({ id: u.id, nome: u.nome })),
    coordenadores,
    disciplinas,
    demandas,
    registros,
    deliberacoes,
    retificacoes,
    encaminhamentos,
    usuarioLogadoId: usuariosApi.find((u) => u.siape === siape)?.id ?? null,
    referencias: refs,
  };
}

// ── Demandas gerais (formulário por turma) ──

export function toTurmaForm(demanda: ConselhoDemanda | undefined, alunos: Aluno[]): TurmaForm {
  const pontos = demanda?.pontos_positivos ?? [];
  const dificuldades = demanda?.dificuldades_apontadas ?? [];
  return {
    representantes: alunos.find((a) => a.id === demanda?.aluno_representante_id)?.nome ?? "",
    sintese: demanda?.sintese_diagnostico ?? "",
    pontosPositivos: pontos,
    customPontos: pontos.filter((p) => !(PONTOS_PRESET as readonly string[]).includes(p)),
    dificuldades,
    customDificuldades: dificuldades.filter((d) => !(DIFIC_PRESET as readonly string[]).includes(d)),
    demandas: (demanda?.demandasGerais ?? []).map((d) => ({ id: d.id, situacao: d.situacao, gravidade: d.gravidade })),
    registros: demanda?.registros_observacoes ?? "",
  };
}

export const turmaFormVazio = (form: TurmaForm) =>
  !form.representantes.trim() &&
  !form.sintese.trim() &&
  !form.registros.trim() &&
  form.pontosPositivos.length === 0 &&
  form.dificuldades.length === 0 &&
  form.demandas.length === 0;

export async function salvarDemanda(
  conselhoId: number,
  turma: TurmaData,
  form: TurmaForm,
  existe: boolean
): Promise<ConselhoDemanda> {
  const nomeRepresentante = form.representantes.trim().toLowerCase();
  const representante = turma.alunosList.find((a) => a.nome.toLowerCase() === nomeRepresentante);
  if (nomeRepresentante && !representante) {
    throw new Error(`Representante de ${turma.nome}: selecione um aluno da turma na lista.`);
  }

  const dados = {
    alunoRepresentanteId: representante?.id ?? null,
    sinteseDiagnostico: textoOuNull(form.sintese),
    pontosPositivos: form.pontosPositivos,
    dificuldadesApontadas: form.dificuldades,
    registrosObservacoes: textoOuNull(form.registros),
    demandasGerais: form.demandas.map((d) => ({ situacao: d.situacao, gravidade: d.gravidade })),
  };

  return existe
    ? backend<ConselhoDemanda>(`/conselhos/${conselhoId}/demandas/${turma.id}`, {
        method: "PUT",
        body: JSON.stringify(dados),
      })
    : backend<ConselhoDemanda>(`/conselhos/${conselhoId}/demandas`, {
        method: "POST",
        body: JSON.stringify({ turmaId: turma.id, ...dados }),
      });
}

// ── Participantes, deliberações e status ──

export const salvarPresencas = (conselhoId: number, participantes: Professor[]) =>
  conselhosService.update(conselhoId, {
    servidores: participantes.map((p) => ({ usuarioId: p.usuarioId, presente: p.presente })),
  });

export const salvarDeliberacao = (
  conselhoId: number,
  alunoId: number,
  texto: string,
  riscoEvasao: boolean,
  existenteId?: number
) =>
  existenteId
    ? backend<DeliberacaoApi>(`/conselhos/${conselhoId}/deliberacoes/${existenteId}`, {
        method: "PUT",
        body: JSON.stringify({ alteracoesRealizadas: texto, riscoEvasao }),
      })
    : backend<DeliberacaoApi>(`/conselhos/${conselhoId}/deliberacoes`, {
        method: "POST",
        body: JSON.stringify({ alunoId, alteracoesRealizadas: texto, riscoEvasao }),
      });

// ── Abono de faltas (por disciplina do aluno) ──

export const TIPOS_ABONO = [
  "Atestado Médico",
  "Luto",
  "Serviço Militar",
  "Representação Discente",
  "Decisão do Conselho",
] as const;

export const salvarAbono = (
  conselhoId: number,
  dados: { notaFrequenciaId: number; horas: number; tipo: string; fundamentacao: string }
) =>
  backend<AbonoApi>(`/conselhos/${conselhoId}/abonos`, {
    method: "POST",
    body: JSON.stringify({ ...dados, fundamentacao: textoOuNull(dados.fundamentacao) }),
  });

// ── Média retificada (uma por disciplina do aluno em cada conselho) ──
// Autoria de abonos, retificações e acompanhamentos: o backend usa o usuário do token.

export const salvarRetificacao = (conselhoId: number, notaId: number, mediaRetificada: number) =>
  backend<RetificacaoApi>(`/conselhos/${conselhoId}/retificacoes/${notaId}`, {
    method: "PUT",
    body: JSON.stringify({ mediaRetificada }),
  });

export const removerRetificacao = (conselhoId: number, notaId: number) =>
  backend(`/conselhos/${conselhoId}/retificacoes/${notaId}`, { method: "DELETE" });

export const removerAbono = (conselhoId: number, abonoId: number) =>
  backend(`/conselhos/${conselhoId}/abonos/${abonoId}`, { method: "DELETE" });

// ── Registros docentes e encaminhamentos ──

export const adicionarAcompanhamento = (encaminhamentoId: number, tipo: AcompanhamentoApi["tipo"], relato: string) =>
  backend<AcompanhamentoApi>(`/encaminhamentos/${encaminhamentoId}/acompanhamentos`, {
    method: "POST",
    body: JSON.stringify({ tipo, relato }),
  });

export async function criarEncaminhamento(dados: {
  conselhoId: number;
  alunoId: number;
  titulo: string;
  categoria: string;
  servidorResponsavelId: number | null;
  descricao: string;
}): Promise<number> {
  const encaminhamento = await backend<EncaminhamentoApi>("/encaminhamentos", {
    method: "POST",
    body: JSON.stringify({
      alunoId: dados.alunoId,
      conselhoId: dados.conselhoId,
      titulo: dados.titulo,
      categoria: dados.categoria,
      origem: "Conselho de Classe",
      servidorResponsavelId: dados.servidorResponsavelId,
      descricaoInicial: textoOuNull(dados.descricao),
    }),
  });
  await adicionarAcompanhamento(
    encaminhamento.id,
    "criacao",
    dados.descricao.trim() || "Encaminhamento gerado no Conselho de Classe."
  );
  return encaminhamento.id;
}

export async function criarEncaminhamentoNovo(dados: {
  alunoId: number;
  titulo: string;
  categoria: string;
  servidorResponsavelId: number | null;
  descricao: string;
}): Promise<number> {
  const encaminhamento = await backend<EncaminhamentoApi>("/encaminhamentos", {
    method: "POST",
    body: JSON.stringify({
      alunoId: dados.alunoId,
      conselhoId: null,
      titulo: dados.titulo,
      categoria: dados.categoria,
      origem: "Painel de Risco",
      servidorResponsavelId: dados.servidorResponsavelId,
      descricaoInicial: textoOuNull(dados.descricao),
    }),
  });
  await adicionarAcompanhamento(
    encaminhamento.id,
    "criacao",
    dados.descricao.trim() || "Encaminhamento gerado no Painel de Risco."
  );
  return encaminhamento.id;
}

export const criarRegistro = (
  conselhoId: number,
  dados: {
    alunoId: number;
    docenteId: number;
    titulo: string;
    categoria: string;
    registro: string;
    encaminhamentoId: number | null;
  }
) =>
  backend<RegistroDocenteApi>(`/conselhos/${conselhoId}/registros-docentes`, {
    method: "POST",
    body: JSON.stringify(dados),
  });

export async function finalizarEncaminhamento(encaminhamentoId: number, parecer: string) {
  await adicionarAcompanhamento(encaminhamentoId, "conclusao", parecer);
  await backend(`/encaminhamentos/${encaminhamentoId}`, {
    method: "PUT",
    body: JSON.stringify({ status: "finalizado" }),
  });
}

// ── Assinatura eletrônica da ata (após encerramento, apenas membros presentes) ──

export const buscarAssinaturasAta = (conselhoId: number) =>
  backend<AtaAssinaturasStatus>(`/conselhos/${conselhoId}/assinaturas`);

export const assinarAta = (conselhoId: number, senha: string) =>
  backend<AssinaturaAtaCriada>(`/conselhos/${conselhoId}/assinaturas`, {
    method: "POST",
    body: JSON.stringify({ senha }),
  });

// ── Ata em PDF (o backend só emite depois do encerramento) ──

export async function baixarAta(conselhoId: number): Promise<void> {
  const token = getToken();
  const response = await fetch(`${BACKEND_URL}/conselhos/${conselhoId}/ata`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (!response.ok) {
    // Token expirado: encerra a sessão, igual às demais chamadas ao backend.
    if (token && response.status === 401) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const body = await response.json().catch(() => null);
    throw new HttpError(body?.message || "Não foi possível emitir a ata.", response.status);
  }

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `ata-conselho-${conselhoId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
