import type { RefObject } from "react";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Info,
  ChevronRight,
  Download,
} from "lucide-react";
import { MODELOS_IMPORTACAO } from "../../data/importarDados";
import type { ImportState } from "../../types/importarDados";
import type { RecusaImportacao } from "../RelatorioImportacao";
import { CustomSelect } from "../ui/CustomSelect";
import { Button } from "../ui/Button";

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

function baixarModeloCsvConselho() {
  const linhas = [
    ["CURSO", "Técnico em Mecatrônica [2039]/LGS - Técnico - Subsequente - Lages - Presencial"],
    ["ANO", "2026"],
    ["PERÍODO", "2"],
    [],
    [
      "Período",
      "Matrícula",
      "Nome discente",
      "Situação",
      "Código",
      "Nome",
      "Nota",
      "Frequência Consolidada",
      "Percentual de Infrequência (parcial)",
      "ANP - Não participação",
    ],
    [
      "1",
      "202610807001",
      "Maria Eduarda Silva",
      "ATIVO",
      "ALG203901",
      "Algoritmos e Programação",
      "7,5",
      "0%",
      "10%",
      "-",
    ],
    [
      "1",
      "202610807002",
      "João Pedro Souza",
      "ATIVO",
      "ALG203901",
      "Algoritmos e Programação",
      "5,2",
      "0%",
      "28%",
      "-",
    ],
  ];

  // BOM UTF-8 (\uFEFF) garante acentuação correta ao abrir direto no Excel em português.
  const csv = "\uFEFF" + linhas.map((l) => l.join(";")).join("\r\n") + "\r\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "modelo-mapa-conselho-sigep.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
            Envie diretamente a planilha em .xlsx, .xls, .ods ou .csv.
          </p>
        </div>
      </div>

      {/* Corpo do Card */}
      <div className="flex-1 px-5 py-4 space-y-4">
        {/* Passo 1 — Seletor de Modelo */}
        <div>
          <label htmlFor="importacao-card-1-selecione-o-tipo" className="text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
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
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none z-10"
            />
            <CustomSelect id="importacao-card-1-selecione-o-tipo"
              value={modeloImport}
              onChange={onChangeModelo}
              searchable={false}
              className="w-full"
              triggerClassName="pl-9 pr-3 py-2.5 text-sm font-medium rounded-lg border-2 bg-white"
              triggerStyle={{
                borderColor: "var(--primary)",
                color: "var(--foreground)",
              }}
              options={Object.entries(MODELOS_IMPORTACAO).map(([valor, m]) => ({
                value: valor,
                label: m.label,
              }))}
            />
          </div>
          <button
            type="button"
            onClick={baixarModeloCsvConselho}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline transition-opacity"
            style={{ color: "var(--primary)" }}
          >
            <Download size={12} />
            Baixar planilha modelo (.csv)
          </button>
        </div>

        {/* Passo 2 — Label */}
        <label htmlFor="importacao-card-2-selecione-o-arquivo" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-1.25">
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-white"
            style={{ background: "var(--primary)" }}
          >
            2
          </span>
          Selecione o Arquivo da Planilha:
          <span className="font-normal text-muted-foreground ml-1">.xlsx, .xls, .ods ou .csv</span>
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
          aria-live="polite"
          className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 py-8 px-4 text-center transition-all cursor-pointer focus-within:ring-2 focus-within:ring-primary/40"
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
          <input id="importacao-card-2-selecione-o-arquivo"
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.ods,.csv"
            // Visualmente oculto, mas alcançável pelo teclado (Tab + Espaço abre a escolha do arquivo).
            className="sr-only"
            onClick={(e) => e.stopPropagation()}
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
                <p className="text-xs text-muted-foreground mt-1">.xlsx · .xls · .ods · .csv</p>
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
          <Button variant="primary" fullWidth onClick={onRunImport}>
            <Upload size={14} /> Iniciar Importação
            <ChevronRight size={14} />
          </Button>
        )}
      </div>
    </div>
  );
}