import React from "react";
import type { Servidor } from "../../../types/cadastros";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
  RowActions,
} from "../../ui/TablePrimitives";
import { Avatar, CargoBadge, FuncaoBadge } from "../../ui/Badges";
import { useTableSort, type SortValue } from "../../../utils/useTableSort";
import { PaginationBar, usePagination } from "../../ui/Pagination";

type ServidorSortKey = "siape" | "nome" | "cargo" | "funcoes";

function getServidorSortValue(s: Servidor, key: ServidorSortKey): SortValue {
  switch (key) {
    case "siape":
      return s.siape;
    case "nome":
      return s.nome;
    case "cargo":
      return s.cargo;
    case "funcoes":
      return (s.funcoes ?? []).join(", ");
  }
}

interface Props {
  data: Servidor[];
  onEdit?: (servidor: Servidor) => void;
  onDelete?: (servidor: Servidor) => void;
}

export const ServidoresTable: React.FC<Props> = ({ data, onEdit, onDelete }) => {
  const { sortedItems, sort, toggleSort } = useTableSort(data, getServidorSortValue);
  const pag = usePagination(sortedItems);

  return (
    <div>
    <TableContainer>
      <thead>
        <tr>
          <SortableTh active={sort?.key === "siape"} direction={sort?.direction} onSort={() => toggleSort("siape")}>
            SIAPE
          </SortableTh>
          <SortableTh active={sort?.key === "nome"} direction={sort?.direction} onSort={() => toggleSort("nome")}>
            Servidor
          </SortableTh>
          <SortableTh active={sort?.key === "cargo"} direction={sort?.direction} onSort={() => toggleSort("cargo")}>
            Cargo
          </SortableTh>
          <SortableTh active={sort?.key === "funcoes"} direction={sort?.direction} onSort={() => toggleSort("funcoes")}>
            Função / Área
          </SortableTh>
          <Th className="text-right">Ações</Th>
        </tr>
      </thead>
      <tbody>
        {sortedItems.length === 0 ? (
          <EmptyState colSpan={5} message="Nenhum servidor encontrado." />
        ) : (
          pag.pageItems.map((item) => (
            <TRow key={item.siape}>
              <Td className="font-mono text-xs text-gray-500">{item.siape}</Td>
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
                <CargoBadge label={item.cargo} />
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1.5">
                  {(item.funcoes?.length ? item.funcoes : ["Nenhuma função vinculada"]).map((f, i) => (
                    <FuncaoBadge key={i} tag={f} />
                  ))}
                </div>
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
      itemLabel="servidores"
    />
    </div>
  );
};