import { useId, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from "../../utils/paginacao";

export function usePagination<T>(items: T[], defaultPageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(defaultPageSize);

  const totalItems = items.length;
  // Quando a lista muda de tamanho (filtro, busca, novo registro), volta para a primeira página.
  const [prevTotal, setPrevTotal] = useState(totalItems);
  if (prevTotal !== totalItems) {
    setPrevTotal(totalItems);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const pageItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setPage(1);
  };

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    pageItems,
  };
}

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  itemLabel?: string;
}

function buildPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemLabel = "registros",
}: PaginationBarProps) {
  const idPaginacao = useId();
  if (totalItems === 0) return null;

  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border bg-[#fafbfc] text-xs">
      <div className="flex items-center gap-3 flex-wrap text-muted-foreground">
        <span>
          Mostrando{" "}
          <strong className="text-foreground tabular-nums">
            {startIndex + 1}–{endIndex}
          </strong>{" "}
          de <strong className="text-foreground tabular-nums">{totalItems}</strong> {itemLabel}
        </span>

        <div className="flex items-center gap-1.5">
          <span id={`${idPaginacao}-por-pagina`}>Por página:</span>
          <div className="inline-flex rounded-lg border border-border bg-card overflow-hidden" role="group" aria-labelledby={`${idPaginacao}-por-pagina`}>
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onPageSizeChange(opt)}
                aria-pressed={pageSize === opt}
                className={`px-2 py-1 text-[11px] font-semibold transition-colors ${
                  pageSize === opt
                    ? "bg-[#15622f] text-white"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Paginação">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Página anterior"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground font-semibold hover:bg-muted transition-colors disabled:opacity-40"
          >
            <ChevronLeft size={11} />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          {pageNumbers.map((p, idx) =>
            p === "..." ? (
              <span key={`e-${idx}`} aria-hidden="true" className="px-1.5 text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-label={`Página ${p}`}
                aria-current={p === page ? "page" : undefined}
                className={`min-w-7 h-7 px-2 rounded-lg font-semibold tabular-nums transition-colors ${
                  p === page
                    ? "bg-[#15622f] text-white shadow-sm"
                    : "border border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Próxima página"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground font-semibold hover:bg-muted transition-colors disabled:opacity-40"
          >
            <span className="hidden sm:inline">Próxima</span>
            <ChevronRight size={11} />
          </button>
        </nav>
      )}
    </div>
  );
}
