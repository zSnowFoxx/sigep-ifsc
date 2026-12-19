import { Search, Clock, ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import type { LogAuditoria } from "../../types/logs";
import { acaoColors, acaoLabels, formatarData, formatarHora, labelAcao, labelTabela } from "../../data/logsData";
import { useTableSort, type SortValue } from "../../utils/useTableSort";
import { SortableTh, Th } from "../ui/TablePrimitives";

type LogSortKey = "data_hora" | "usuario" | "acao" | "modulo" | "registro" | "ip";

function getLogSortValue(log: LogAuditoria, key: LogSortKey): SortValue {
  switch (key) {
    case "data_hora": {
      const ts = Date.parse(log.data_hora);
      return Number.isNaN(ts) ? log.data_hora : ts;
    }
    case "usuario":
      return log.usuario_nome ?? "";
    case "acao":
      return labelAcao(log.acao);
    case "modulo":
      return labelTabela(log.tabela_afetada);
    case "registro":
      return log.registro_id ?? "";
    case "ip":
      return log.endereco_ip ?? "";
  }
}

const LOG_COLUMNS: { key: LogSortKey; label: string }[] = [
  { key: "data_hora", label: "Data / Hora" },
  { key: "usuario", label: "Usuário" },
  { key: "acao", label: "Ação" },
  { key: "modulo", label: "Módulo" },
  { key: "registro", label: "Registro" },
  { key: "ip", label: "IP" },
];

interface LogsTabelaProps {
  logs: LogAuditoria[];
  total: number;
  pagina: number;
  totalPaginas: number;
  porPagina: number;
  setPagina: (pagina: number) => void;
  onVerDetalhes: (log: LogAuditoria) => void;
}

const TOTAL_COLUNAS = LOG_COLUMNS.length + 1;

export function AcaoBadge({ acao }: { acao: string }) {
  const c = acaoColors[acao] ?? acaoColors.LOGIN;
  return (
    <span
      className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap"
      style={{ background: c.bg, color: c.text, borderColor: c.border }}
      title={acaoLabels[acao] ? acao : undefined}
    >
      {labelAcao(acao)}
    </span>
  );
}

export default function LogsTabela({
  logs,
  total,
  pagina,
  totalPaginas,
  porPagina,
  setPagina,
  onVerDetalhes,
}: LogsTabelaProps) {
  const primeiro = (pagina - 1) * porPagina + 1;
  const { sortedItems, sort, toggleSort } = useTableSort(logs, getLogSortValue);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-6 my-5 bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-[#f7f8fa] border-b border-border">
                {LOG_COLUMNS.map((col) => (
                  <SortableTh
                    key={col.key}
                    active={sort?.key === col.key}
                    direction={sort?.direction}
                    onSort={() => toggleSort(col.key)}
                  >
                    {col.label}
                  </SortableTh>
                ))}
                <Th>Detalhes</Th>
              </tr>
            </thead>
            <tbody>
              {sortedItems.length === 0 ? (
                <tr>
                  <td colSpan={TOTAL_COLUNAS} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search size={20} className="text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">Nenhum log encontrado.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedItems.map((log) => (
                  <tr
                    key={log.id_log}
                    className="border-b border-border last:border-0 hover:bg-[#f7f8fa] transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">{formatarData(log.data_hora)}</span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock size={10} />
                          {formatarHora(log.data_hora)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {log.usuario_nome ? (
                        <div>
                          <p className="text-sm font-medium text-foreground whitespace-nowrap">{log.usuario_nome}</p>
                          <p className="text-xs text-muted-foreground" style={{ fontFamily: "monospace", fontSize: "11px" }}>
                            SIAPE {log.usuario_siape}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">
                          {log.usuario_id ? "Usuário removido" : "Não identificado"}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <AcaoBadge acao={log.acao} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-[#f0f2f5] text-foreground px-2 py-1 rounded-md font-medium whitespace-nowrap">
                        {labelTabela(log.tabela_afetada)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-foreground" style={{ fontFamily: "monospace" }}>
                      {log.registro_id ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap" style={{ fontFamily: "monospace" }}>
                      {log.endereco_ip ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onVerDetalhes(log)}
                        className="flex items-center gap-1.5 text-xs font-semibold transition-colors hover:underline whitespace-nowrap"
                        style={{ color: "var(--primary)" }}
                      >
                        Ver detalhes
                        <ExternalLink size={11} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {logs.length > 0 && (
          <div className="px-4 py-3 bg-[#f7f8fa] border-t border-border flex items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              Exibindo {primeiro}–{primeiro + logs.length - 1} de {total} registros
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPagina(pagina - 1)}
                disabled={pagina <= 1}
                className="p-1.5 rounded-md border border-border text-foreground hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                title="Página anterior"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-xs text-muted-foreground">
                Página {pagina} de {totalPaginas}
              </span>
              <button
                onClick={() => setPagina(pagina + 1)}
                disabled={pagina >= totalPaginas}
                className="p-1.5 rounded-md border border-border text-foreground hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                title="Próxima página"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
