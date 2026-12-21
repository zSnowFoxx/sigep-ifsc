import { HttpError } from "./apiClient";
import { clearSession, getToken, SESSION_EXPIRED_EVENT } from "./session";
import { BACKEND_URL } from "../data/apiData";

export type ParametrosRelatorio = Record<string, string | number | null | undefined>;

// Monta a query só com os filtros preenchidos ("Todos"/vazio ficam de fora).
function query(params: ParametrosRelatorio): string {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) {
    if (valor === null || valor === undefined) continue;
    const texto = String(valor).trim();
    if (!texto || texto === "Todos" || texto === "Todas") continue;
    busca.set(chave, texto);
  }
  const s = busca.toString();
  return s ? `?${s}` : "";
}

// Baixa um relatório em PDF gerado pelo backend (GET /relatorios/...).
export async function baixarRelatorio(
  caminho: string,
  params: ParametrosRelatorio = {},
  nomeArquivo = "relatorio.pdf"
): Promise<void> {
  const token = getToken();
  const response = await fetch(`${BACKEND_URL}/relatorios/${caminho}${query(params)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (!response.ok) {
    if (token && response.status === 401) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const body = await response.json().catch(() => null);
    throw new HttpError(body?.message || "Não foi possível emitir o relatório.", response.status);
  }

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
