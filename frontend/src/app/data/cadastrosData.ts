import { GraduationCap, Users, LayoutGrid, Award, BookMarked, ClipboardList } from "lucide-react";
import type {
  CategoryItem,
  Aluno,
  Servidor,
  Curso,
  Disciplina,
  Turma,
  Diario,
  PeriodoOption,
  CursoPedagogicoVinculo,
} from "../types/cadastros";
import {
  alunosService,
  servidoresService,
  cursosService,
  cursoPedagogicoService,
  disciplinasService,
  turmasService,
  diariosService,
  perfisService,
  funcoesService,
  periodosService,
  periodoLabel,
} from "../services/cadastrosService";

export const CATEGORIES: CategoryItem[] = [
  { key: "alunos", label: "Alunos", icon: GraduationCap, badge: "Alunos", entity: "Aluno", entityPlural: "Alunos Cadastrados" },
  { key: "servidores", label: "Usuários / Servidores", icon: Users, badge: "Servidores", entity: "Servidor", entityPlural: "Usuários e Servidores" },
  { key: "cursos", label: "Cursos", icon: Award, badge: "Cursos", entity: "Curso", entityPlural: "Cursos" },
  { key: "disciplinas", label: "Disciplinas", icon: BookMarked, badge: "Disciplinas", entity: "Disciplina", entityPlural: "Disciplinas" },
  { key: "turmas", label: "Turmas", icon: LayoutGrid, badge: "Turmas", entity: "Turma", entityPlural: "Turmas Cadastradas" },
  { key: "diarios", label: "Diários de Classe", icon: ClipboardList, badge: "Diários", entity: "Diário", entityPlural: "Diários de Classe" },
];

export const FASES = [
  "1ª Fase", "2ª Fase", "3ª Fase", "4ª Fase",
  "5ª Fase", "6ª Fase", "7ª Fase", "8ª Fase"
];

export async function fetchAllInitialData() {
  const [
    rawAlunos,
    rawUsuarios,
    rawCursos,
    rawDisciplinas,
    rawTurmas,
    rawDiarios,
    rawPerfis,
    rawFuncoes,
    rawPeriodos,
    rawVinculosPedagogicos,
  ] = await Promise.all([
    alunosService.getAll().catch(() => []),
    servidoresService.getAll().catch(() => []),
    cursosService.getAll().catch(() => []),
    disciplinasService.getAll().catch(() => []),
    turmasService.getAll().catch(() => []),
    diariosService.getAll().catch(() => []),
    perfisService.getAll().catch(() => []),
    funcoesService.getAll().catch(() => []),
    periodosService.getAll().catch(() => []),
    cursoPedagogicoService.getAll().catch(() => [] as CursoPedagogicoVinculo[]),
  ]);

  const periodosList: PeriodoOption[] = rawPeriodos.map((p) => ({
    id: p.id,
    label: periodoLabel(p),
    ativo: Boolean(p.ativo),
  }));
  const periodoAtivoId = periodosList.find((p) => p.ativo)?.id ?? periodosList[0]?.id ?? null;

  // Conversão de IDs para String garante compatibilidade no Map.get() independente se o backend envia número ou texto
  const cursosMap = new Map(rawCursos.map((c: any) => [String(c.id), c.nome]));
  const turmasMap = new Map(rawTurmas.map((t: any) => [String(t.id), t.nome]));
  const usuariosMap = new Map(rawUsuarios.map((u: any) => [String(u.id), u.nome]));
  const disciplinasMap = new Map(rawDisciplinas.map((d: any) => [String(d.id), d.nome]));
  const perfisMap = new Map(rawPerfis.map((p) => [String(p.id), p.nome]));
  const funcoesMap = new Map(rawFuncoes.map((f) => [String(f.id), f.nome]));
  const periodosMap = new Map(rawPeriodos.map((p) => [String(p.id), periodoLabel(p)]));

  // 1. Servidores / Usuários (backend retorna perfil_id, funcaoIds, disciplinaIds e cursoIds)
  const servidores: Servidor[] = rawUsuarios.map((u: any) => {
    const cursoCoordenadoId = u.cursoIds?.[0] ?? u.curso_id ?? null;
    return {
      ...u,
      cargo: perfisMap.get(String(u.perfil_id)) || "Não especificado",
      funcoes: (u.funcaoIds || [])
        .map((fid: number) => funcoesMap.get(String(fid)))
        .filter(Boolean),
      disciplinas: (u.disciplinaIds || [])
        .map((did: number) => disciplinasMap.get(String(did)))
        .filter(Boolean),
      cursoCoord: cursoCoordenadoId ? (cursosMap.get(String(cursoCoordenadoId)) || "") : "",
    };
  });

  // 2. Alunos (backend retorna turmaIds, vindos das matrículas)
  const alunos: Aluno[] = rawAlunos.map((a: any) => ({
    ...a,
    // turmas: (a.turmas_id || a.turmasIds || [])
    turmas: (a.turmaIds || [])
      .map((tid: any) => turmasMap.get(String(tid)))
      .filter(Boolean),
  }));

  // 3. Cursos
  const vinculosPorCurso = new Map<number, Record<number, string[]>>();
  for (const v of rawVinculosPedagogicos) {
    const nomeServidor = v.usuario_nome || usuariosMap.get(String(v.usuario_id));
    if (!nomeServidor) continue;
    const porPeriodo = vinculosPorCurso.get(v.curso_id) ?? {};
    porPeriodo[v.periodo_id] = [...(porPeriodo[v.periodo_id] ?? []), nomeServidor];
    vinculosPorCurso.set(v.curso_id, porPeriodo);
  }

  const cursos: Curso[] = rawCursos.map((c: any) => {
    const coordId = c.coordenador_id ?? c.coordenadorId;
    const pedagogicoPorPeriodo = vinculosPorCurso.get(Number(c.id)) ?? {};
    return {
      ...c,
      // Calculada no backend pela soma das disciplinas do curso.
      cargaHoraria: c.cargaHoraria || "—",
      coordenador: coordId ? (usuariosMap.get(String(coordId)) || c.coordenador) : "Sem coordenador vinculado",
      equipePedagogica: periodoAtivoId ? (pedagogicoPorPeriodo[periodoAtivoId] ?? []) : [],
      pedagogicoPorPeriodo,
    };
  });

  // 4. Disciplinas
  const disciplinas: Disciplina[] = rawDisciplinas.map((d: any) => {
    const cursoId = d.curso_id ?? d.cursoId;
    return {
      ...d,
      curso: cursoId ? (cursosMap.get(String(cursoId)) || d.curso) : "Sem curso vinculado",
    };
  });

  // 5. Turmas
  const turmas: Turma[] = rawTurmas.map((t: any) => {
    const cursoId = t.curso_id ?? t.cursoId;
    return {
      ...t,
      curso: cursoId ? (cursosMap.get(String(cursoId)) || t.curso) : "Sem curso vinculado",
      // periodo: t.periodo || (t.periodo_id === 3 ? "2026.2" : "2026.1"),
      periodo: periodosMap.get(String(t.periodo_id)) || "—",
      alunos: t.alunos_qtd || t.alunosQtd || 0,
      fase: t.fase ? `${t.fase}ª Fase` : "",
    };
  });

  // 6. Diários
  const diarios: Diario[] = rawDiarios.map((d: any) => {
    // Aceita múltiplos nomes de chaves que o backend costuma retornar
    const profId = d.professor_usuario_id ?? d.professor_id ?? d.professorUsuarioId ?? d.usuario_id;
    const discId = d.disciplina_id ?? d.disciplinaId;
    const turmaId = d.turma_id ?? d.turmaId;

    return {
      ...d,
      codigo: d.codigo || "—",
      disciplina: discId ? (disciplinasMap.get(String(discId)) || d.disciplina) : "—",
      turma: turmaId ? (turmasMap.get(String(turmaId)) || d.turma) : "—",
      professor: profId ? (usuariosMap.get(String(profId)) || d.professor) : "Sem professor vinculado",
      cargaHoraria: d.cargaHoraria || d.carga_horaria || "—",
      aulasPrevistas: d.aulasPrevistas ?? d.aulas_previstas ?? 0,
    };
  });

  return {
    alunos,
    servidores,
    cursos,
    disciplinas,
    turmas,
    diarios,
    perfis: rawPerfis.map((p) => p.nome),
    funcoes: rawFuncoes.map((f) => f.nome),
    periodos: rawPeriodos.map(periodoLabel),
    periodosList,
  };
}