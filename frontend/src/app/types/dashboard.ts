import type { LucideIcon } from "lucide-react";

export type NivelRisco = "medio" | "alto" | "critico";

export interface DashboardStats {
  totalTurmas: number;
  totalAlunos: number;
  atencaoPedagogica: number;
  percentualAtencao: string;
  encaminhamentosAtivos: number;
}

export interface CardItem {
  label: string;
  value: number;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  sub: string;
  highlight: false | "red" | "amber";
}

export interface StudentRisk {
  id: number;
  matricula: string;
  nome: string;
  turma: string;
  media: number | null;
  infrequencia: number | null;
  fatores: string[];
  risco: NivelRisco;
}

export interface RiscoConfig {
  label: string;
  badgeClass: string;
  rowClass: string;
}

// GET /dashboard/estatisticas (backend/src/models/dashboard.model.js: getEstatisticas).
export interface EstatisticasAlunos {
  resumo: {
    alunos: number;
    matriculas: number;
    mediaGeral: number | null;
    infrequenciaMedia: number | null;
    aprovacaoParcial: number;
    acimaLimiteFaltas: number;
    semNotas: number;
    emRisco: number;
  };
  risco: { nivel: "baixo" | NivelRisco | "sem_dados"; alunos: number }[];
  faixasMedia: { faixa: string; alunos: number }[];
  faixasInfrequencia: { faixa: string; alunos: number }[];
  turmas: {
    turma: string;
    curso: string;
    periodo: string;
    alunos: number;
    emRisco: number;
    percentualRisco: number;
    media: number | null;
    infrequencia: number | null;
  }[];
  disciplinas: {
    disciplina: string;
    alunos: number;
    media: number | null;
    abaixoDeSeis: number;
    percentualAbaixo: number;
  }[];
  periodos: {
    periodo: string;
    alunos: number;
    emRisco: number;
    percentualRisco: number;
    media: number | null;
    infrequencia: number | null;
  }[];
}

export interface CourseOption {
  nome: string;
  fases: number;
}

export interface FilterOptions {
  courses: CourseOption[];
  turmas: string[];
  disciplines: string[];
}