import { BACKEND_URL } from "../data/apiData";
import { backend, HttpError } from "./apiClient";
import { clearSession, getToken, SESSION_EXPIRED_EVENT } from "./session";

export interface TurmaPublicaPreConselho {
  id: number;
  nome: string;
  fase: string | null;
  cursoNome: string;
}

export interface FormularioPublicoPreConselho {
  conselhoId: number;
  token: string;
  nome: string;
  aceitandoRespostas: boolean;
  periodo: string | null;
  turmas: TurmaPublicaPreConselho[];
}

export interface RespostaPreConselhoPayload {
  turmaId: number;
  anoIngresso?: string;
  faseAtual?: string;
  dificuldadeIrAulas: string;
  dificuldadesSemestre: string[];
  dificuldadesOutro?: string;
  dedicacao: string;
  resolucaoDuvidas: string[];
  resolucaoDuvidasOutro?: string;
  avaliacoesRefletem: string;
  fatoresPositivos: string[];
  destaquePositivo?: string;
  participacaoTurma: string;
  infraestruturaNota: string;
  infraestruturaDetalhes?: string;
  atendimentoNota: string;
  atendimentoDetalhes?: string;
  observacoesFinais?: string;
}

export interface ContagemOpcao {
  opcao: string;
  quantidade: number;
  percentual: number;
}

export interface ResumoAgregadoPreConselho {
  totalRespostas: number;
  anoIngresso?: ContagemOpcao[];
  faseAtual?: ContagemOpcao[];
  dificuldadeIrAulas: ContagemOpcao[];
  dificuldadesSemestre: ContagemOpcao[];
  dedicacao: ContagemOpcao[];
  resolucaoDuvidas: ContagemOpcao[];
  avaliacoesRefletem: ContagemOpcao[];
  fatoresPositivos: ContagemOpcao[];
  participacaoTurma: ContagemOpcao[];
  infraestruturaNota: ContagemOpcao[];
  atendimentoNota: ContagemOpcao[];
  relatos: {
    destaquesPositivos: string[];
    dificuldadesOutros: string[];
    duvidasOutros: string[];
    infraestruturaDetalhes: string[];
    atendimentoDetalhes: string[];
    observacoesFinais: string[];
  };
}

export interface DadosPreConselho {
  conselhoId: number;
  preConselhoNome?: string;
  link: {
    conselho_id: number;
    token: string;
    ativo: boolean;
  };
  geral: ResumoAgregadoPreConselho;
  porTurma: {
    turmaId: number;
    turmaNome: string;
    cursoNome: string;
    fase: string | null;
    resumo: ResumoAgregadoPreConselho;
  }[];
}

// Endereço público do formulário: /pre-conselho/<token> (rota do App). Links antigos no
// formato /?pre-conselho=<token> continuam funcionando.
export function montarUrlPublicaPreConselho(token: string): string {
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`.replace(/\/+$/, "");
  return `${base}/pre-conselho/${encodeURIComponent(token)}`;
}

// ── Chamadas públicas (sem Authorization header) ─────────────────────────────

export async function fetchFormularioPublico(token: string): Promise<FormularioPublicoPreConselho> {
  const res = await fetch(`${BACKEND_URL}/pre-conselho/${encodeURIComponent(token)}`);
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.message || "Não foi possível carregar o formulário.");
  }
  return body.data;
}

export async function enviarRespostaPreConselho(
  token: string,
  payload: RespostaPreConselhoPayload
): Promise<void> {
  const res = await fetch(`${BACKEND_URL}/pre-conselho/${encodeURIComponent(token)}/respostas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.message || "Não foi possível enviar sua resposta.");
  }
}

export async function baixarRelatorioPreConselhoPdf(conselhoId: number): Promise<void> {
  const token = getToken();
  const response = await fetch(`${BACKEND_URL}/conselhos/${conselhoId}/pre-conselho/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (!response.ok) {
    if (token && response.status === 401) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const body = await response.json().catch(() => null);
    throw new HttpError(
      body?.message || "Não foi possível gerar o relatório em PDF do Pré-Conselho.",
      response.status
    );
  }

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `relatorio-pre-conselho-${conselhoId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Chamadas autenticadas (gestão do Pré-Conselho) ───────────────────────────

export const preConselhoService = {
  obterResumo: (conselhoId: number) =>
    backend<DadosPreConselho>(`/conselhos/${conselhoId}/pre-conselho`),
  obterResumoVinculado: (conselhoId: number) =>
    backend<DadosPreConselho | null>(`/conselhos/${conselhoId}/pre-conselho`),
  baixarPdf: baixarRelatorioPreConselhoPdf,
  alterarLinkAtivo: (conselhoId: number, ativo: boolean) =>
    backend<{ conselho_id: number; token: string; ativo: boolean }>(
      `/conselhos/${conselhoId}/pre-conselho/link`,
      { method: "PATCH", body: JSON.stringify({ ativo }) }
    ),
  transferirParaConselho: (preConselhoId: number, destinoConselhoId: number) =>
    backend<{ turmasTransferidas: number }>(
      `/conselhos/${preConselhoId}/pre-conselho/transferir`,
      { method: "POST", body: JSON.stringify({ destinoConselhoId }) }
    ),
};
