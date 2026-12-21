import React from "react";
import type { Aluno } from "../../../types/cadastros";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
  RowActions,
} from "../../ui/TablePrimitives";
import { Avatar, StatusBadge, TurmasBadge } from "../../ui/Badges";
import { useTableSort, type SortValue } from "../../../utils/useTableSort";
import { PaginationBar, usePagination } from "../../ui/Pagination";

type AlunoSortKey = "matricula" | "nome" | "turmas" | "status";

function getAlunoSortValue(a: Aluno, key: AlunoSortKey): SortValue {
  switch (key) {
    case "matricula":
      return a.matricula;
    case "nome":
      return a.nome;
    case "turmas":
      return (a.turmas ?? []).join(", ");
    case "status":
      return a.status;
  }
}

interface Props {
  data: Aluno[];
  onEdit?: (aluno: Aluno) => void;
  onDelete?: (aluno: Aluno) => void;
}

export const AlunosTable: React.FC<Props> = ({ data, onEdit, onDelete }) => {
  const { sortedItems, sort, toggleSort } = useTableSort(data, getAlunoSortValue);
  const pag = usePagination(sortedItems);

  return (
    <div>
    <TableContainer>
      <thead>
        <tr>
          <SortableTh active={sort?.key === "matricula"} direction={sort?.direction} onSort={() => toggleSort("matricula")}>
            Matrícula
          </SortableTh>
          <SortableTh active={sort?.key === "nome"} direction={sort?.direction} onSort={() => toggleSort("nome")}>
            Nome do Aluno
          </SortableTh>
          <SortableTh active={sort?.key === "turmas"} direction={sort?.direction} onSort={() => toggleSort("turmas")}>
            Turmas
          </SortableTh>
          <SortableTh active={sort?.key === "status"} direction={sort?.direction} onSort={() => toggleSort("status")}>
            Status
          </SortableTh>
          <Th className="text-right">Ações</Th>
        </tr>
      </thead>
      <tbody>
        {sortedItems.length === 0 ? (
          <EmptyState colSpan={5} message="Nenhum aluno encontrado." />
        ) : (
          pag.pageItems.map((item) => (
            <TRow key={item.matricula}>
              <Td className="font-mono text-xs text-gray-500">{item.matricula}</Td>
              <Td>
                <div className="flex items-center gap-2.5">
                  <Avatar name={item.nome} />
                  <div>
                    <p className="font-semibold text-gray-800 leading-tight">
                      {item.nome}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{item.email}</p>
                  </div>
                </div>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1.5">
                  {(item.turmas ?? []).map((f, i) => (
                    <TurmasBadge key={i} tag={f} />
                  ))}
                </div>
              </Td>
              <Td>
                <StatusBadge label={item.status} />
              </Td>
              <Td className="text-right">
                <RowActions
                  onEdit={onEdit ? () => onEdit(item) : undefined}
                  onDelete={onDelete ? () => onDelete(item) : undefined}
                  rotulo={item.nome}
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
      itemLabel="alunos"
    />
    </div>
  );
};