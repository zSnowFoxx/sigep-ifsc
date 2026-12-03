import { useCallback, useState } from "react";
import { HttpError } from "../services/apiClient";
import { importarPlanilha, previaPlanilha, type RelatorioImportacao } from "../services/importacaoService";
import { lerPlanilha, type PlanilhaLida } from "../utils/leituraPlanilha";
import type { RecusaImportacao } from "../components/RelatorioImportacao";

export type EtapaImportacao = "ocioso" | "gerando_previa" | "previa" | "confirmando" | "concluida" | "recusada";

// Fluxo da importação da planilha do conselho, independente da tela que o usa:
// gerarPrevia (nada é gravado) → confirmar (grava) ou limpar. Uma recusa em qualquer passo vira `recusa`.
// Para exibir, basta passar `relatorio`, `recusa` e as ações ao componente RelatorioImportacao.
export function useImportacaoPlanilha() {
  const [etapa, setEtapa] = useState<EtapaImportacao>("ocioso");
  const [arquivo, setArquivo] = useState<string | undefined>();
  const [planilha, setPlanilha] = useState<PlanilhaLida | null>(null);
  const [relatorio, setRelatorio] = useState<RelatorioImportacao | null>(null);
  const [recusa, setRecusa] = useState<RecusaImportacao | null>(null);

  const recusar = useCallback((err: unknown, nomeArquivo?: string) => {
    // O HttpError junta os detalhes na mensagem ("motivo: d1; d2"); o relatório mostra os dois separados.
    const mensagem = err instanceof Error ? err.message : "Não foi possível importar a planilha.";
    const detalhes = err instanceof HttpError ? err.details : [];
    const sufixo = detalhes.length > 0 ? `: ${detalhes.join("; ")}` : "";
    const motivo = sufixo && mensagem.endsWith(sufixo) ? mensagem.slice(0, -sufixo.length) : mensagem;

    setRecusa({ arquivo: nomeArquivo, motivo, detalhes });
    setRelatorio(null);
    setEtapa("recusada");
  }, []);

  // Devolve true se a prévia foi gerada.
  const gerarPrevia = useCallback(async (file: File): Promise<boolean> => {
    setEtapa("gerando_previa");
    setArquivo(file.name);
    setRelatorio(null);
    setRecusa(null);
    try {
      const lida = await lerPlanilha(file);
      setRelatorio(await previaPlanilha(lida));
      setPlanilha(lida);
      setEtapa("previa");
      return true;
    } catch (err) {
      recusar(err, file.name);
      return false;
    }
  }, [recusar]);

  // Grava a planilha da prévia atual. Devolve true se a importação foi concluída.
  const confirmar = useCallback(async (): Promise<boolean> => {
    if (!planilha) return false;
    setEtapa("confirmando");
    try {
      setRelatorio(await importarPlanilha(planilha));
      setEtapa("concluida");
      return true;
    } catch (err) {
      recusar(err, arquivo);
      return false;
    }
  }, [planilha, arquivo, recusar]);

  const limpar = useCallback(() => {
    setEtapa("ocioso");
    setArquivo(undefined);
    setPlanilha(null);
    setRelatorio(null);
    setRecusa(null);
  }, []);

  return { etapa, relatorio, recusa, gerarPrevia, confirmar, limpar };
}
