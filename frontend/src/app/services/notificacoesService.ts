import { backend } from "./apiClient";

export type NotificacaoTipo =
  | "risco"
  | "conselho"
  | "assinatura"
  | "encaminhamento"
  | "importacao";

export interface NotificacaoItem {
  id: number;
  tipo: NotificacaoTipo;
  titulo: string;
  mensagem: string;
  referenciaModulo: string | null;
  referenciaId: number | null;
  lida: boolean;
  criadaEm: string;
}

export interface NotificacoesResponse {
  naoLidas: number;
  itens: NotificacaoItem[];
}

export const fetchNotificacoes = () => backend<NotificacoesResponse>("/notificacoes");

export const marcarNotificacaoLida = (id: number) =>
  backend<{ id: number; lida: boolean }>(`/notificacoes/${id}/lida`, { method: "PATCH" });

export const marcarTodasNotificacoesLidas = () =>
  backend<{ ok: boolean }>("/notificacoes/marcar-todas-lidas", { method: "PATCH" });
