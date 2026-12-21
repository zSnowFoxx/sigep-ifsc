import { backend } from "./apiClient";
import type { FiltrosLogs, OpcoesLogs, PaginaLogs } from "../types/logs";

// O dia do filtro é o do navegador: os limites vão como instantes ISO, e não como data,
// para o backend (que pode estar em outro fuso, como na Vercel) não deslocar o intervalo.
const inicioDoDia = (data: string) => new Date(`${data}T00:00:00`).toISOString();
const fimDoDia = (data: string) => new Date(`${data}T23:59:59.999`).toISOString();

// Filtros da tela no formato da API (usado também pelo relatório em PDF).
export function parametrosLogs(filtros: FiltrosLogs): Record<string, string> {
  const params: Record<string, string> = {};
  if (filtros.busca.trim()) params.busca = filtros.busca.trim();
  if (filtros.acao) params.acao = filtros.acao;
  if (filtros.tabela) params.tabela = filtros.tabela;
  if (filtros.usuarioId) params.usuarioId = filtros.usuarioId;
  if (filtros.de) params.de = inicioDoDia(filtros.de);
  if (filtros.ate) params.ate = fimDoDia(filtros.ate);
  return params;
}

export async function fetchLogs(filtros: FiltrosLogs, pagina: number, limite: number): Promise<PaginaLogs> {
  const params = new URLSearchParams({ pagina: String(pagina), limite: String(limite), ...parametrosLogs(filtros) });
  return backend<PaginaLogs>(`/logs-auditoria?${params}`);
}

export async function fetchOpcoesLogs(): Promise<OpcoesLogs> {
  return backend<OpcoesLogs>("/logs-auditoria/opcoes");
}
