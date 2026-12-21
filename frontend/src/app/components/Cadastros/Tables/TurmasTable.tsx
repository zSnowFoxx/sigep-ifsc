import React from "react";
import type { Turma } from "../../../types/cadastros";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
  RowActions,
} from "../../ui/TablePrimitives";
import { PeriodBadge, FaseBadge } from "../../ui/Badges";
import { stripPrefix } from "../../../utils/cadastrosUtils";
import { useTableSort, type SortValue } from "../../../utils/useTableSort";
import { PaginationBar, usePagination } from "../../ui/Pagination";

type TurmaSortKey = "nome" | "fase" | "periodo" | "curso" | "alunos";

function getTurmaSortValue(t: Turma, key: TurmaSortKey): SortValue {
  switch (key) {
    case "nome":
      return t.nome;
    case "fase":
      return t.fase ?? "";
    case "periodo":
      return t.periodo ?? "";
    case "curso":
      return stripPrefix(t.curso ?? "");
    case "alunos":
      return t.alunos ?? 0;
  }
}

interface Props {
  data: Turma[];
  onEdit?: (turma: Turma) => void;
  onDelete?: (turma: Turma) => void;
}

export const TurmasTable: React.FC<Props> = ({ data, onEdit, onDelete }) => {
  const { sortedItems, sort, toggleSort } = useTableSort(data, getTurmaSortValue);
  const pag = usePagination(sortedItems);

  return (
    <div>
    <TableContainer>
      <thead>
        <tr>
          <SortableTh active={sort?.key === "nome"} direction={sort?.direction} onSort={() => toggleSort("nome")}>
            Nome da Turma
          </SortableTh>
          <SortableTh active={sort?.key === "fase"} direction={sort?.direction} onSort={() => toggleSort("fase")}>
            Fase
          </SortableTh>
          <SortableTh active={sort?.key === "periodo"} direction={sort?.direction} onSort={() => toggleSort("periodo")}>
            Período Letivo
          </SortableTh>
          <SortableTh active={sort?.key === "curso"} direction={sort?.direction} onSort={() => toggleSort("curso")}>
            Curso Vinculado
          </SortableTh>
          <SortableTh active={sort?.key === "alunos"} direction={sort?.direction} onSort={() => toggleSort("alunos")}>
            Qtd. Alunos
          </SortableTh>
          <Th className="text-right">Ações</Th>
        </tr>
      </thead>
      <tbody>
        {sortedItems.length === 0 ? (
          <EmptyState colSpan={6} message="Nenhuma turma encontrada." />
        ) : (
          pag.pageItems.map((item) => (
            <TRow key={`${item.nome}-${item.periodo}`}>
              <Td>
                <span className="font-semibold text-gray-800">{item.nome}</span>
              </Td>
              <Td>
                {item.fase ? <FaseBadge label={item.fase} /> : <span className="text-xs text-gray-400">—</span>}
              </Td>
              <Td>
                <PeriodBadge label={item.periodo ?? ""} />
              </Td>
              <Td>
                <span className="text-xs text-gray-600">
                  {stripPrefix(item.curso ?? "")}
                </span>
              </Td>
              <Td>
                <span className="font-bold" style={{ color: "#15622f" }}>
                  {item.alunos}
                </span>
                <span className="text-xs text-gray-400 ml-1">alunos</span>
              </Td>
              <Td className="text-right">
                <RowActions
                  onEdit={onEdit ? () => onEdit(item) : undefined}
                  onDelete={onDelete ? () => onDelete(item) : undefined}
                  rotulo={`${item.nome} (${item.periodo})`}
                />
              </Td>
            </TRow>
          ))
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
      itemLabel="turmas"
    />
    </div>
  );
};