import { useCallback, useEffect, useRef, useState } from "react";
import { HttpError } from "../services/apiClient";
import {
  importarPlanilha,
  previaPlanilha,
  type RelatorioImportacao,
} from "../services/importacaoService";
import {
  buscarUltimaSincronizacao,
  executarSincronizacaoServidor,
} from "../services/importarDadosService";
import { lerPlanilha, type PlanilhaLida } from "../utils/leituraPlanilha";
import { SYNC_STEPS } from "../data/importarDados";
import type { RecusaImportacao } from "../components/RelatorioImportacao";
import type {
  ImportState,
  SyncState,
  UltimaSincronizacaoApi,
} from "../types/importarDados";

export type EtapaImportacao =
  | "ocioso"
  | "gerando_previa"
  | "previa"
  | "confirmando"
  | "concluida"
  | "recusada";

// Fluxo da importação da planilha do conselho e sincronização com o servidor.
// Mantém compatibilidade total com outras telas que usam apenas { etapa, relatorio, recusa, gerarPrevia, confirmar, limpar }.
export function useImportacaoPlanilha(onDadosAtualizados?: () => void) {
  // ── 1. Estados originais da planilha ──
  const [etapa, setEtapa] = useState<EtapaImportacao>("ocioso");
  const [arquivo, setArquivo] = useState<string | undefined>();
  const [planilha, setPlanilha] = useState<PlanilhaLida | null>(null);
  const [relatorio, setRelatorio] = useState<RelatorioImportacao | null>(null);
  const [recusa, setRecusa] = useState<RecusaImportacao | null>(null);

  // ── 2. Estados de UI do Modal de Importação (Dropzone / Progresso) ──
  const [importState, setImportState] = useState<ImportState>("idle");
  const [importProgress, setImportProgress] = useState(0);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [modeloImport, setModeloImport] = useState("conselho");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── 3. Estados da Sincronização Automática com o Servidor ──
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStep, setSyncStep] = useState("");
  const [syncErro, setSyncErro] = useState("");
  const [ultimaSync, setUltimaSync] = useState<UltimaSincronizacaoApi | null>(null);

  // A sincronização automática via API do SIGAA ainda não está disponível no backend;
  // evita disparar 404 desnecessário em /sincronizacao/ultima ao abrir o modal.
  const apiSyncDisponivel = false;

  useEffect(() => {
    if (!apiSyncDisponivel) return;
    buscarUltimaSincronizacao().then(setUltimaSync);
  }, [apiSyncDisponivel]);

  // ── Lógica Original de Planilha ──
  const recusar = useCallback((err: unknown, nomeArquivo?: string) => {
    const mensagem =
      err instanceof Error ? err.message : "Não foi possível importar a planilha.";
    const detalhes = err instanceof HttpError ? err.details : [];
    const sufixo = detalhes.length > 0 ? `: ${detalhes.join("; ")}` : "";
    const motivo =
      sufixo && mensagem.endsWith(sufixo)
        ? mensagem.slice(0, -sufixo.length)
        : mensagem;

    setRecusa({ arquivo: nomeArquivo, motivo, detalhes });
    setRelatorio(null);
    setEtapa("recusada");
  }, []);

  const gerarPrevia = useCallback(
    async (file: File): Promise<boolean> => {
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
    },
    [recusar]
  );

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

  // ── Ações do Modal de Planilha (Drag & Drop / Execução com barra de progresso) ──
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setImportState("idle");
    const file = e.dataTransfer.files[0];
    if (!file) return;
    setDroppedFile(file);
    setImportState("file_ready");
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDroppedFile(file);
    setImportState("file_ready");
  }, []);

  const runImport = useCallback(async () => {
    if (!droppedFile) return;
    setImportState("importing");
    setImportProgress(35);
    const ok = await gerarPrevia(droppedFile);
    setImportProgress(ok ? 100 : 0);
    setImportState(ok ? "preview" : "error");
  }, [droppedFile, gerarPrevia]);

  const confirmImport = useCallback(async () => {
    setImportState("importing");
    setImportProgress(50);
    const ok = await confirmar();
    setImportProgress(ok ? 100 : 0);
    setImportState(ok ? "success" : "error");
    if (ok) {
      onDadosAtualizados?.();
    }
  }, [confirmar, onDadosAtualizados]);

  const resetImport = useCallback(() => {
    setImportState("idle");
    setDroppedFile(null);
    setImportProgress(0);
    limpar();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [limpar]);

  const alterarModeloImport = useCallback(
    (novoModelo: string) => {
      setModeloImport(novoModelo);
      resetImport();
    },
    [resetImport]
  );

  // ── Ação de Sincronização Automática com o Servidor ──
  const runSync = useCallback(async () => {
    if (syncState === "syncing") return;
    setSyncState("syncing");
    setSyncProgress(5);
    setSyncStep(SYNC_STEPS[0]);
    setSyncErro("");

    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step < SYNC_STEPS.length) {
        const progress = Math.min(Math.round((step / SYNC_STEPS.length) * 100), 90);
        setSyncProgress(progress);
        setSyncStep(SYNC_STEPS[step]);
      }
    }, 650);

    try {
      const resposta = await executarSincronizacaoServidor();
      clearInterval(interval);
      setSyncProgress(100);
      setSyncStep("");
      setSyncState("success");

      if (resposta.ultimaSincronizacao) {
        setUltimaSync(resposta.ultimaSincronizacao);
      } else {
        const atualizada = await buscarUltimaSincronizacao();
        if (atualizada) setUltimaSync(atualizada);
      }

      onDadosAtualizados?.();
    } catch (err: unknown) {
      clearInterval(interval);
      setSyncProgress(0);
      setSyncStep("");
      setSyncState("error");
      setSyncErro(
        err instanceof Error
          ? err.message
          : "Verifique a conectividade ou utilize o método de importação manual."
      );
    }
  }, [syncState, onDadosAtualizados]);

  // ── Progresso consolidado do rodapé ──
  const anyProgress = syncState === "syncing" || importState === "importing";
  const overallProgress =
    syncState === "syncing"
      ? syncProgress
      : importState === "importing"
      ? importProgress
      : syncState === "success" || importState === "success"
      ? 100
      : 0;
  const showProgress =
    anyProgress || syncState === "success" || importState === "success";

  return {
    // Retorno original preservado
    etapa,
    relatorio,
    recusa,
    gerarPrevia,
    confirmar,
    limpar,

    // Controles do Modal (Planilha)
    importState,
    setImportState,
    importProgress,
    droppedFile,
    modeloImport,
    alterarModeloImport,
    fileInputRef,
    handleDrop,
    handleFileInput,
    runImport,
    confirmImport,
    resetImport,

    // Controles de Sincronização (Servidor)
    syncState,
    syncProgress,
    syncStep,
    syncErro,
    ultimaSync,
    runSync,

    // Barra de progresso global
    overallProgress,
    showProgress,
  };
}