import { backend } from "./apiClient";
import type { PlanilhaLida } from "../utils/leituraPlanilha";

const LIMITE_BYTES = 4 * 1024 * 1024;

export type NivelOcorrencia = "erro" | "conflito" | "aviso";

export interface Ocorrencia {
  nivel: NivelOcorrencia;
  mensagem: string;
  // Ausente nas ocorrências que não vêm de uma linha (curso, período, turma inteira).
  linha?: number;
}

export interface Contagem {
  novos: number;
  atualizados: number;
  inalterados: number;
}

export type CampoResumo =
  | "periodos"
  | "cursos"
  | "alunos"
  | "turmas"
  | "matriculas"
  | "disciplinas"
  | "diarios"
  | "notas";

export interface RelatorioImportacao {
  arquivo: string;
  // true na prévia: nada foi gravado.
  simulacao: boolean;
  contexto: { curso: string; ano: number; semestre: number };
  linhas: { total: number; importadas: number; ignoradas: number };
  resumo: Record<CampoResumo, Contagem>;
  // Ordenadas por linha pelo backend.
  ocorrencias: Ocorrencia[];
}

function enviar(caminho: string, planilha: PlanilhaLida): Promise<RelatorioImportacao> {
  const corpo = JSON.stringify(planilha);
  const tamanho = new Blob([corpo]).size;

  // Acima do limite, a Vercel recusa antes de chegar ao backend, e o motivo não iria para o relatório.
  return backend<RelatorioImportacao>(caminho, {
    method: "POST",
    body: tamanho > LIMITE_BYTES ? JSON.stringify({ arquivo: planilha.arquivo, linhas: [], tamanho }) : corpo,
  });
}

// Relata o que a importação faria, sem gravar nada.
export function previaPlanilha(planilha: PlanilhaLida): Promise<RelatorioImportacao> {
  return enviar("/importacoes/conselho/previa", planilha);
}

export function importarPlanilha(planilha: PlanilhaLida): Promise<RelatorioImportacao> {
  return enviar("/importacoes/conselho", planilha);
}
