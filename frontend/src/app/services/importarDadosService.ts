import { backend } from "./apiClient";
import type {
  SincronizacaoResponse,
  UltimaSincronizacaoApi,
} from "../types/importarDados";

/**
 * Busca o registro da última sincronização automática realizada no sistema.
 */
export async function buscarUltimaSincronizacao(): Promise<UltimaSincronizacaoApi | null> {
  try {
    return await backend<UltimaSincronizacaoApi>("/sincronizacao/ultima");
  } catch {
    return null;
  }
}

/**
 * Dispara a sincronização em tempo real no servidor (SIGAA / API Institucional).
 */
export async function executarSincronizacaoServidor(): Promise<SincronizacaoResponse> {
  return backend<SincronizacaoResponse>("/sincronizacao", {
    method: "POST",
  });
}