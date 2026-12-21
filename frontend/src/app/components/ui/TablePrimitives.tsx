import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Edit2, Inbox } from "lucide-react";
import type { SortDirection } from "../../utils/useTableSort";

interface TableContainerProps {
  children: React.ReactNode;
  className?: string;
}

export const TableContainer: React.FC<TableContainerProps> = ({ children, className = "" }) => (
  <div className={`w-full overflow-x-auto ${className}`}>
    <table className="w-full text-left text-sm text-gray-600 font-sans border-collapse">
      {children}
    </table>
  </div>
);

export const Th: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <th className={`px-4 py-3 bg-[#f7f8fa] text-xs font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-200 whitespace-nowrap ${className}`}>
    {children}
  </th>
);

interface SortableThProps {
  children: React.ReactNode;
  active?: boolean;
  direction?: SortDirection;
  onSort: () => void;
  align?: "left" | "right";
  className?: string;
}

export const SortableTh: React.FC<SortableThProps> = ({
  children,
  active = false,
  direction,
  onSort,
  align = "left",
  className = "",
}) => {
  const ariaSort = active
    ? direction === "asc"
      ? "ascending"
      : "descending"
    : "none";

  return (
    <th
      aria-sort={ariaSort}
      className={`px-4 py-3 bg-[#f7f8fa] text-xs font-semibold uppercase tracking-wider border-b border-gray-200 whitespace-nowrap select-none ${
        align === "right" ? "text-right" : "text-left"
      } ${className}`}
    >
      <button
        type="button"
        onClick={onSort}
        className={`inline-flex items-center gap-1.5 uppercase tracking-wider transition-colors cursor-pointer group/sort ${
          align === "right" ? "flex-row-reverse" : ""
        } ${
          active
            ? "text-primary font-bold"
            : "text-gray-500 hover:text-gray-800 font-semibold"
        }`}
        title={
          active
            ? direction === "asc"
              ? "Ordenado crescente — clique para decrescente"
              : "Ordenado decrescente — clique para remover ordenação"
            : "Clique para classificar por esta coluna"
        }
      >
        <span>{children}</span>
        {active ? (
          direction === "asc" ? (
            <ArrowUp size={12} className="shrink-0 text-primary" />
          ) : (
            <ArrowDown size={12} className="shrink-0 text-primary" />
          )
        ) : (
          <ArrowUpDown
            size={12}
            className="shrink-0 text-gray-400/70 group-hover/sort:text-gray-600 transition-colors"
          />
        )}
      </button>
    </th>
  );
};

export const Td: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <td className={`px-4 py-3 border-b border-gray-100 align-middle ${className}`}>
    {children}
  </td>
);

export const TRow: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <tr className={`border-b border-gray-100 last:border-0 hover:bg-gray-50/80 transition-colors duration-150 group ${className}`}>
    {children}
  </tr>
);

export const EmptyState: React.FC<{ message?: string; colSpan?: number }> = ({ 
  message = "Nenhum registro encontrado.", 
  colSpan = 6 
}) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center text-gray-400">
      <Inbox className="mx-auto h-10 w-10 stroke-[1.5] mb-2 text-gray-300" />
      <p className="text-sm font-medium">{message}</p>
    </td>
  </tr>
);

interface RowActionsProps {
  // Sem onEdit (usuário sem permissão de edição), a linha fica sem ações.
  onEdit?: () => void;
  onDelete?: () => void;
  // Nome da linha, para o leitor de tela anunciar "Editar <nome>".
  rotulo?: string;
}

export const RowActions: React.FC<RowActionsProps> = ({ onEdit, rotulo }) => onEdit ? (
  <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
    <button
      type="button"
      aria-label={rotulo ? `Editar ${rotulo}` : "Editar"}
      onClick={onEdit}
      className="p-1.5 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
      title="Editar"
    >
      <Edit2 className="w-4 h-4" />
    </button>
  </div>
) : null;