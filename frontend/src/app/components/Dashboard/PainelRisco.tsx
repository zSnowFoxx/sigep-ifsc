import { AlertTriangle, UserCheck, ExternalLink } from "lucide-react";
import { pode } from "../../utils/permissoes";
import { useTableSort, type SortValue } from "../../utils/useTableSort";
import type { UserSession } from "../../types/auth";
import type { StudentRisk, NivelRisco } from "../../types/dashboard";
import { riscoConfig } from "../../data/dashData";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
} from "../ui/TablePrimitives";
import { PaginationBar, usePagination } from "../ui/Pagination";

type RiscoSortKey =
  | "matricula"
  | "nome"
  | "turma"
  | "media"
  | "infrequencia"
  | "fatores"
  | "risco";

const RISCO_WEIGHT: Record<NivelRisco, number> = {
  medio: 1,
  alto: 2,
  critico: 3,
};

function getRiscoSortValue(s: StudentRisk, key: RiscoSortKey): SortValue {
  switch (key) {
    case "matricula":
      return s.matricula;
    case "nome":
      return s.nome;
    case "turma":
      return s.turma;
    case "media":
      return s.media;
    case "infrequencia":
      return s.infrequencia;
    case "fatores":
      return Array.isArray(s.fatores) ? s.fatores.join(", ") : "";
    case "risco":
      return RISCO_WEIGHT[s.risco] ?? 0;
  }
}

const RISK_COLUMNS: { key: RiscoSortKey; label: string }[] = [
  { key: "matricula", label: "Matrícula" },
  { key: "nome", label: "Nome do Aluno" },
  { key: "turma", label: "Turma" },
  { key: "media", label: "Média Parcial" },
  { key: "infrequencia", label: "% Infrequência" },
  { key: "fatores", label: "Fatores de Alerta" },
  { key: "risco", label: "Nível de Risco" },
];

interface PainelRiscoProps {
  filteredStudents: StudentRisk[];
  totalRiskStudents: number;
  selectedPeriod: string;
  onEncaminhar: (matricula: string) => void;
  onVerTodosAlunos?: () => void;
  loggedUser?: UserSession | null;
}

export default function PainelRisco({
  filteredStudents,
  totalRiskStudents,
  selectedPeriod,
  onEncaminhar,
  onVerTodosAlunos,
  loggedUser = null,
}: PainelRiscoProps) {

  // A coluna "Encaminhar" só aparece para quem pode abrir encaminhamentos (RBAC).
  const semEncaminhar = !pode(loggedUser, "encaminhamentos.registrar");
  const { sortedItems, sort, toggleSort } = useTableSort(filteredStudents, getRiscoSortValue);
  const pag = usePagination(sortedItems);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
      {/* Header do Card */}
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-500" />
            <h2 className="text-sm font-semibold text-foreground">
              Painel de Monitoramento de Risco Acadêmico
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {filteredStudents.length} aluno{filteredStudents.length !== 1 ? "s" : ""} em situação de alerta — período {selectedPeriod}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />Médio
          </span>
          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-400 inline-block" />Alto
          </span>
          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />Crítico
          </span>
        </div>
      </div>

      {/* Tabela Padronizada com Primitivos */}
      <TableContainer>
        <thead>
          <tr>
            {RISK_COLUMNS.map((col) => (
              <SortableTh
                key={col.key}
                active={sort?.key === col.key}
                direction={sort?.direction}
                onSort={() => toggleSort(col.key)}
              >
                {col.label}
              </SortableTh>
            ))}
            {!semEncaminhar && <Th className="text-right">Ações</Th>}
          </tr>
        </thead>
        <tbody>
          {sortedItems.length === 0 ? (
            <EmptyState
              colSpan={semEncaminhar ? 7 : 8}
              message="Nenhum aluno encontrado para os filtros selecionados."
            />
          ) : (
            pag.pageItems.map((s, i) => {
              const risco = s.risco as NivelRisco;
              const cfg = riscoConfig[risco] ?? {
                rowClass: "",
                badgeClass: "bg-gray-100 text-gray-800",
                label: risco || "Desconhecido",
              };

              const mediaVal = s.media ?? 0;
              const freqVal = s.infrequencia ?? 0;

              // --- Lógica do Indicador de Média ---
              // Vermelho: < 6 | Amarelo: <= 7 | Normal: > 7
              let mediaColorClass = "text-foreground";
              let mediaIcon = null;

              if (typeof mediaVal === "number") {
                if (mediaVal < 6) {
                  mediaColorClass = "text-red-600";
                  mediaIcon = <span className="ml-1.5 text-xs text-red-500" title="Abaixo de 6 (Atenção Crítica)"><span aria-hidden="true">▼</span><span className="sr-only"> (Abaixo de 6 (Atenção Crítica))</span></span>;
                } else if (mediaVal < 7) {
                  mediaColorClass = "text-amber-500";
                  mediaIcon = <span className="ml-1.5 text-xs text-amber-500" title="Abaixo ou igual a 7 (Atenção)"><span aria-hidden="true">▼</span><span className="sr-only"> (Abaixo ou igual a 7 (Atenção))</span></span>;
                } else if (mediaVal >= 7) {
                  mediaColorClass = "text-green-500";
                  mediaIcon = <span className="ml-1.5 text-xs text-green-500" title="Acima de 7 (Normal)"><span aria-hidden="true">▲</span><span className="sr-only"> (Acima de 7 (Normal))</span></span>;
                }
              }

              // --- Lógica do Indicador de Frequência ---
              // Vermelho: < 20 | Amarelo: < 15 (se a prioridade for o valor mais crítico primeiro: < 15 vermelho e < 20 amarelo)
              let freqColorClass = "text-foreground";
              let freqIcon = null;

              if (typeof freqVal === "number") {
                if (freqVal <= 15) {
                  freqColorClass = "text-green-500";
                  freqIcon = <span className="ml-1.5 text-xs text-green-500" title="Abaixo de 15%"><span aria-hidden="true">▼</span><span className="sr-only"> (Abaixo de 15%)</span></span>;
                } else if (freqVal > 15 && freqVal < 20) {
                  freqColorClass = "text-amber-500";
                  freqIcon = <span className="ml-1.5 text-xs text-amber-500" title="Acima de 15%"><span aria-hidden="true">▲</span><span className="sr-only"> (Acima de 15%)</span></span>;
                } else if (freqVal >= 20) {
                  freqColorClass = "text-red-600";
                  freqIcon = <span className="ml-1.5 text-xs text-red-500" title="Acima de 20%"><span aria-hidden="true">▲</span><span className="sr-only"> (Acima de 20%)</span></span>;
                }
              }

              const fatoresList = Array.isArray(s.fatores) ? s.fatores : [];

              return (
                <TRow key={s.matricula || i} className={cfg.rowClass}>
                  <Td className="font-mono text-xs text-muted-foreground font-medium">
                    {s.matricula}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: "var(--secondary)", color: "var(--primary)" }}
                      >
                        {s.nome ? s.nome.split(" ").map((n) => n[0]).slice(0, 2).join("") : "AL"}
                      </div>
                      <span className="text-sm font-medium text-foreground">{s.nome}</span>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-xs bg-[#f0f2f5] text-foreground px-2 py-1 rounded-md font-medium">
                      {s.turma || "Sem Turma"}
                    </span>
                  </Td>
                  <Td>
                    <span
                      className={`text-sm font-bold ${mediaColorClass}`}
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {typeof mediaVal === "number" ? mediaVal.toFixed(1) : "N/A"}
                    </span>
                    {mediaIcon}
                  </Td>
                  <Td>
                    <span
                      className={`text-sm font-bold ${freqColorClass}`}
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {typeof freqVal === "number" ? `${freqVal}%` : "N/A"}
                    </span>
                    {freqIcon}
                  </Td>
                  <Td className="max-w-55">
                    <div className="flex flex-wrap gap-1">
                      {fatoresList.map((f, j) => (
                        <span
                          key={j}
                          className="text-xs bg-orange-50 text-orange-800 border border-orange-200 px-2 py-0.5 rounded-full"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </Td>
                  <Td>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.badgeClass}`}>
                      {cfg.label}
                    </span>
                  </Td>
                  {!semEncaminhar && (
                    <Td className="text-right">
                      <button
                        onClick={() => onEncaminhar(s.matricula)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 hover:opacity-90 active:scale-95"
                        style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
                      >
                        <UserCheck size={12} />
                        Encaminhar
                      </button>
                    </Td>
                  )}
                </TRow>
              );
            })
          )}
        </tbody>
      </TableContainer>

      <PaginationBar
        page={pag.page}
        totalPages={pag.totalPages}
        totalItems={pag.totalItems}
        startIndex={pag.startIndex}
        endIndex={pag.endIndex}
        pageSize={pag.pageSize}
        onPageChange={pag.setPage}
        onPageSizeChange={pag.setPageSize}
        itemLabel="alunos em alerta"
      />

      {/* Footer do Card */}
      {onVerTodosAlunos && (
        <div className="px-5 py-2.5 bg-[#f7f8fa] border-t border-border flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Total geral em alerta: {totalRiskStudents}
          </p>
          <button
            type="button"
            onClick={onVerTodosAlunos}
            className="text-xs font-medium flex items-center gap-1 hover:underline"
            style={{ color: "var(--primary)" }}
          >
            Ver todos os alunos <ExternalLink size={11} />
          </button>
        </div>
      )}
    </div>
  );
}