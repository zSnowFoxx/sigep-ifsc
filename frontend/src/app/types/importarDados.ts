export type SyncState = "idle" | "syncing" | "success" | "error";

export type ImportState =
  | "idle"
  | "dragging"
  | "file_ready"
  | "importing"
  | "preview"
  | "success"
  | "error";

export interface ImportarDadosProps {
  isOpen?: boolean;
  onClose: () => void;
  /** Callback opcional executado após sincronização ou importação concluída para recarregar telas pai */
  onDadosAtualizados?: () => void;
}

export interface UltimaSincronizacaoApi {
  dataHora: string; // Ex: "24/06/2026 às 18:30"
  autor: string;    // Ex: "Coord. Pedagógica"
  sucesso: boolean;
}

export interface SincronizacaoResponse {
  mensagem: string;
  ultimaSincronizacao?: UltimaSincronizacaoApi;
}

export interface ModeloImportacaoConfig {
  label: string;
}