import { backend, HttpError } from "./apiClient";
import { clearSession, getToken, SESSION_EXPIRED_EVENT } from "./session";
import { BACKEND_URL } from "../data/apiData";

// Voz neural do leitor de tela (ElevenLabs, via backend: a chave da API nunca chega ao navegador).

export async function vozNeuralConfigurada(): Promise<boolean> {
  const dados = await backend<{ vozNeural: boolean }>("/acessibilidade/voz");
  return Boolean(dados?.vozNeural);
}

// Devolve o áudio MP3 do texto. Lança HttpError (503 sem chave, 429 no limite, 502 se a
// ElevenLabs falhar): quem chama cai para a voz do navegador.
export async function sintetizarVoz(texto: string, signal?: AbortSignal): Promise<Blob> {
  const token = getToken();
  const response = await fetch(`${BACKEND_URL}/acessibilidade/voz`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ texto }),
    signal,
  });
  if (!response.ok) {
    if (token && response.status === 401) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const body = await response.json().catch(() => null);
    throw new HttpError(body?.message || "Serviço de voz indisponível.", response.status);
  }
  return response.blob();
}
