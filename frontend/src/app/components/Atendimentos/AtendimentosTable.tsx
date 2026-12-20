import { Search, Clock, HeartHandshake, ExternalLink } from "lucide-react";
import type { AtendimentoItem } from "../../types/atendimentos";
import { motivoIcons, motivoColors } from "../../data/atendimentosData";
import { parseBrDateTime, useTableSort, type SortValue } from "../../utils/useTableSort";
import { SortableTh, Th } from "../ui/TablePrimitives";
import { PaginationBar, usePagination } from "../ui/Pagination";

type AtendimentoSortKey = "data" | "aluno" | "turma" | "servidor" | "motivo";

function getAtendimentoSortValue(a: AtendimentoItem, key: AtendimentoSortKey): SortValue {
  switch (key) {
    case "data":
      return parseBrDateTime(a.data, a.hora);
    case "aluno":
      return a.aluno;
    case "turma":
      return a.turma;
    case "servidor":
      return a.servidor;
    case "motivo":
      return a.motivo;
  }
}

const ATENDIMENTO_COLUMNS: { key: AtendimentoSortKey; label: string }[] = [
  { key: "data", label: "Data / Hora" },
  { key: "aluno", label: "Aluno" },
  { key: "turma", label: "Turma" },
  { key: "servidor", label: "Servidor Responsável" },
  { key: "motivo", label: "Motivo Principal" },
];

interface AtendimentosTableProps {
  filtered: AtendimentoItem[];
  totalAtendimentos: number;
  onViewRelato: (atendimento: AtendimentoItem) => void;
}

export default function AtendimentosTable({
  filtered,
  totalAtendimentos,
  onViewRelato,
}: AtendimentosTableProps) {
  const { sortedItems, sort, toggleSort } = useTableSort(filtered, getAtendimentoSortValue);
  const pag = usePagination(sortedItems, 15);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-6 my-5 bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-[#f7f8fa] border-b border-border">
                {ATENDIMENTO_COLUMNS.map((col) => (
                  <SortableTh
                    key={col.key}
                    active={sort?.key === col.key}
                    direction={sort?.direction}
                    onSort={() => toggleSort(col.key)}
                  >
                    {col.label}
                  </SortableTh>
                ))}
                <Th>Ações</Th>
              </tr>
            </thead>
            <tbody>
              {sortedItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search size={20} className="text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">
                        Nenhum atendimento encontrado.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                pag.pageItems.map((a) => {
                  const MotivoIcon = motivoIcons[a.motivo] ?? HeartHandshake;
                  const colors = motivoColors[a.motivo] ?? motivoColors["Outro"];
                  return (
                    <tr
                      key={a.id}
                      className="border-b border-border last:border-0 hover:bg-[#f7f8fa] transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-foreground">
                            {a.data}
                          </span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock size={10} />
                            {a.hora}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                            style={{
                              background: "var(--secondary)",
                              color: "var(--primary)",
                            }}
                          >
                            {a.aluno
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {a.aluno}
                            </p>
                            <p
                              className="text-xs text-muted-foreground"
                              style={{ fontFamily: "monospace", fontSize: "11px" }}
                            >
                              {a.matricula}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-[#f0f2f5] text-foreground px-2 py-1 rounded-md font-medium whitespace-nowrap">
                          {a.turma}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                            style={{
                              background: "var(--muted)",
                              color: "var(--muted-foreground)",
                            }}
                          >
                            {a.servidor
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")}
                          </div>
                          <div>
                            <p className="text-xs font-medium text-foreground whitespace-nowrap">
                              {a.servidor}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {a.cargo}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap"
                          style={{
                            background: colors.bg,
                            color: colors.text,
                            borderColor: colors.border,
                          }}
                        >
                          <MotivoIcon size={11} />
                          {a.motivo}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => onViewRelato(a)}
                          className="flex items-center gap-1.5 text-xs font-semibold transition-colors hover:underline"
                          style={{ color: "var(--primary)" }}
                        >
                          Ver Relato Completo
                          <ExternalLink size={11} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={pag.page}
          totalPages={pag.totalPages}
          totalItems={pag.totalItems}
          startIndex={pag.startIndex}
          endIndex={pag.endIndex}
          pageSize={pag.pageSize}
          onPageChange={pag.setPage}
          onPageSizeChange={pag.setPageSize}
          itemLabel={
            filtered.length < totalAtendimentos
              ? `de ${totalAtendimentos} atendimentos`
              : "atendimentos"
          }
        />
      </div>
    </div>
  );
}