import React from "react";
import type { Diario } from "../../../types/cadastros";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
  RowActions,
} from "../../ui/TablePrimitives";
import { Avatar } from "../../ui/Badges";
import { useTableSort, type SortValue } from "../../../utils/useTableSort";
import { PaginationBar, usePagination } from "../../ui/Pagination";

type DiarioSortKey = "codigo" | "disciplina" | "turma" | "professor" | "cargaHoraria";

function getDiarioSortValue(d: Diario, key: DiarioSortKey): SortValue {
  switch (key) {
    case "codigo":
      return d.codigo;
    case "disciplina":
      return d.disciplina;
    case "turma":
      return d.turma;
    case "professor":
      return d.professor ?? "";
    case "cargaHoraria":
      return d.cargaHoraria;
  }
}

interface Props {
  data: Diario[];
  onEdit?: (diario: Diario) => void;
  onDelete?: (diario: Diario) => void;
}

export const DiariosTable: React.FC<Props> = ({ data, onEdit, onDelete }) => {
  const { sortedItems, sort, toggleSort } = useTableSort(data, getDiarioSortValue);
  const pag = usePagination(sortedItems);

  return (
    <div>
    <TableContainer>
      <thead>
        <tr>
          <SortableTh active={sort?.key === "codigo"} direction={sort?.direction} onSort={() => toggleSort("codigo")}>
            Código Diário
          </SortableTh>
          <SortableTh active={sort?.key === "disciplina"} direction={sort?.direction} onSort={() => toggleSort("disciplina")}>
            Disciplina
          </SortableTh>
          <SortableTh active={sort?.key === "turma"} direction={sort?.direction} onSort={() => toggleSort("turma")}>
            Turma
          </SortableTh>
          <SortableTh active={sort?.key === "professor"} direction={sort?.direction} onSort={() => toggleSort("professor")}>
            Professor Responsável
          </SortableTh>
          <SortableTh active={sort?.key === "cargaHoraria"} direction={sort?.direction} onSort={() => toggleSort("cargaHoraria")}>
            CH / Aulas Previstas
          </SortableTh>
          <Th className="text-right">Ações</Th>
        </tr>
      </thead>
      <tbody>
        {sortedItems.length === 0 ? (
          <EmptyState colSpan={6} message="Nenhum diário encontrado." />
        ) : (
          pag.pageItems.map((item) => (
            <TRow key={item.codigo}>
              <Td className="font-mono text-xs text-gray-500">{item.codigo}</Td>
              <Td>
                <span className="font-semibold text-gray-800">
                  {item.disciplina}
                </span>
              </Td>
              <Td>
                <span className="text-xs text-gray-600">{item.turma}</span>
              </Td>
              <Td>
                <div className="flex items-center gap-2">
                  <Avatar name={item.professor ?? ""} size={22} />
                  <span className="text-xs text-gray-700">{item.professor}</span>
                </div>
              </Td>
              <Td>
                <span className="font-semibold" style={{ color: "#15622f" }}>
                  {item.cargaHoraria}
                </span>
                <span className="text-xs text-gray-400 mx-1">/</span>
                <span className="text-xs text-gray-600">
                  {item.aulasPrevistas} aulas
                </span>
              </Td>
              <Td className="text-right">
                <RowActions
                  onEdit={onEdit ? () => onEdit(item) : undefined}
                  onDelete={onDelete ? () => onDelete(item) : undefined}
                  rotulo={`diário ${item.codigo}`}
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
      itemLabel="diários"
    />
    </div>
  );
};