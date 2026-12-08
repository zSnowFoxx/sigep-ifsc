import type { RefObject } from "react";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Info,
  ChevronRight,
} from "lucide-react";
import { MODELOS_IMPORTACAO } from "../../data/importarDados";
import type { ImportState } from "../../types/importarDados";
import type { RecusaImportacao } from "../RelatorioImportacao";

interface ImportacaoCardProps {
  importState: ImportState;
  setImportState: (state: ImportState) => void;
  importProgress: number;
  droppedFile: File | null;
  modeloImport: string;
  onChangeModelo: (novoModelo: string) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onDrop: (e: React.DragEvent) => void;
  onFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRunImport: () => void;
  onResetImport: () => void;
  recusa: RecusaImportacao | null;
}

export default function ImportacaoCard({
  importState,
  setImportState,
  importProgress,
  droppedFile,
  modeloImport,
  onChangeModelo,
  fileInputRef,
  onDrop,
  onFileInput,
  onRunImport,
  onResetImport,
  recusa,
}: ImportacaoCardProps) {
  const isSuccessOrReady =
    importState === "file_ready" ||
    importState === "success" ||
    importState === "preview";

  return (
    <div
      className="flex flex-col rounded-xl border-2 border-border overflow-hidden"
      style={{ borderStyle: "dashed" }}
    >
      {/* Header do Card */}
      <div className="px-5 py-3.5 flex items-center gap-3 bg-[#f7f8fa] border-b border-border">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-muted">
          <WifiOff size={15} className="text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-foreground">
            Importação de planilhas
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Envie e carregue dados com um arquivo csv.
          </p>
        </div>
      </div>

      {/* Corpo do Card */}
      <div className="flex-1 px-5 py-4 space-y-4">
        {/* Passo 1 — Seletor de Modelo */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
            <span
              className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-white"
              style={{ background: "var(--primary)" }}
            >
              1
            </span>
            Selecione o Tipo de Modelo para Importação:
          </label>
          <div className="relative">
            <FileSpreadsheet
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <select
              value={modeloImport}
              onChange={(e) => onChangeModelo(e.target.value)}
              className="w-full appearance-none text-sm font-medium pl-9 pr-8 py-2.5 rounded-lg border-2 bg-white outline-none cursor-pointer transition-all"
              style={{
                borderColor: "var(--primary)",
                color: "var(--foreground)",
              }}
            >
              {Object.entries(MODELOS_IMPORTACAO).map(([valor, m]) => (
                <option key={valor} value={valor}>
                  {m.label}
                </option>
              ))}
            </select>
            <ChevronRight
              size={13}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none rotate-90"
            />
          </div>
        </div>

        {/* Passo 2 — Label */}
        <label className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-1.25">
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-white"
            style={{ background: "var(--primary)" }}
          >
            2
          </span>
          Selecione o Arquivo da Planilha:
          <span className="font-normal text-muted-foreground ml-1">.csv</span>
        </label>

        {/* Drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setImportState("dragging");
          }}
          onDragLeave={() => {
            if (importState === "dragging") setImportState("idle");
          }}
          onDrop={onDrop}
          onClick={() => importState === "idle" && fileInputRef.current?.click()}
          className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 py-8 px-4 text-center transition-all cursor-pointer"
          style={{
            borderColor:
              importState === "dragging"
                ? "var(--primary)"
                : isSuccessOrReady
                ? "#22c55e"
                : importState === "error"
                ? "#ef4444"
                : "var(--border)",
            background:
              importState === "dragging"
                ? "var(--secondary)"
                : isSuccessOrReady
                ? "#f0fdf4"
                : importState === "error"
                ? "#fef2f2"
                : "#f7f8fa",
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={onFileInput}
          />

          {importState === "idle" || importState === "dragging" ? (
            <>
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{
                  background:
                    importState === "dragging"
                      ? "var(--primary)"
                      : "var(--muted)",
                }}
              >
                <FileSpreadsheet
                  size={22}
                  style={{
                    color:
                      importState === "dragging"
                        ? "white"
                        : "var(--muted-foreground)",
                  }}
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {importState === "dragging"
                    ? "Solte o arquivo aqui"
                    : "Arraste as planilhas aqui"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  ou{" "}
                  <span
                    className="underline"
                    style={{ color: "var(--primary)" }}
                  >
                    clique para procurar no computador
                  </span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">.csv</p>
              </div>
            </>
          ) : importState === "file_ready" ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <FileSpreadsheet size={22} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  {droppedFile?.name}
                </p>
                <p className="text-xs text-emerald-600 mt-0.5">
                  {droppedFile ? (droppedFile.size / 1024).toFixed(1) : "—"} KB
                  · Pronto para importar
                </p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetImport();
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground underline mt-1"
                >
                  Remover arquivo
                </button>
              </div>
            </>
          ) : importState === "importing" ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <Upload size={22} className="text-blue-600 animate-bounce" />
              </div>
              <div className="w-full space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  Importando planilha...
                </p>
                <div className="w-full bg-border rounded-full h-2 overflow-hidden">
                  <div
                    className="h-2 rounded-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${importProgress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {importProgress}% concluído
                </p>
              </div>
            </>
          ) : importState === "preview" ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <FileSpreadsheet size={22} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  {droppedFile?.name}
                </p>
                <p className="text-xs text-emerald-600 mt-0.5">
                  Prévia pronta · confira o relatório abaixo
                </p>
              </div>
            </>
          ) : importState === "success" ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 size={22} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  Importação concluída!
                </p>
                <p className="text-xs text-emerald-600 mt-0.5">
                  Dados validados e persistidos com sucesso.
                </p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetImport();
                  }}
                  className="text-xs underline mt-1"
                  style={{ color: "var(--primary)" }}
                >
                  Importar outro arquivo
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                <AlertTriangle size={22} className="text-red-500" />
              </div>
              <div>
                <p className="text-sm font-semibold text-red-800">
                  Erro no arquivo
                </p>
                {recusa && (
                  <p className="text-xs text-red-600 mt-0.5">
                    {recusa.motivo} · veja o relatório abaixo
                  </p>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetImport();
                  }}
                  className="text-xs underline mt-1"
                  style={{ color: "var(--primary)" }}
                >
                  Tentar novamente
                </button>
              </div>
            </>
          )}
        </div>

        {/* Aviso de Integridade */}
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 flex items-start gap-2">
          <Info size={13} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-800">
              Integridade e Parser
            </p>
            <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
              O tipo de modelo selecionado determina as regras do parser
              aplicadas antes de persistir os dados no MySQL. Arquivos com
              esquema divergente do modelo ativo serão rejeitados
              automaticamente.
            </p>
          </div>
        </div>

        {/* CTA de Importação */}
        {importState === "file_ready" && (
          <button
            onClick={onRunImport}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98]"
            style={{ background: "var(--primary)" }}
          >
            <Upload size={14} /> Iniciar Importação
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
}