import React from "react";
import type { Disciplina } from "../../../types/cadastros";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
  RowActions,
} from "../../ui/TablePrimitives";
import { SiglaBadge, FaseBadge } from "../../ui/Badges";
import { stripPrefix } from "../../../utils/cadastrosUtils";
import { useTableSort, type SortValue } from "../../../utils/useTableSort";
import { PaginationBar, usePagination } from "../../ui/Pagination";

type DisciplinaSortKey = "sigla" | "nome" | "cargaHoraria" | "faseOferta" | "curso";

function getDisciplinaSortValue(d: Disciplina, key: DisciplinaSortKey): SortValue {
  switch (key) {
    case "sigla":
      return d.sigla;
    case "nome":
      return d.nome;
    case "cargaHoraria":
      return d.cargaHoraria;
    case "faseOferta":
      return d.faseOferta;
    case "curso":
      return stripPrefix(d.curso ?? "");
  }
}

interface Props {
  data: Disciplina[];
  onEdit?: (disciplina: Disciplina) => void;
  onDelete?: (disciplina: Disciplina) => void;
}

export const DisciplinasTable: React.FC<Props> = ({
  data,
  onEdit,
  onDelete,
}) => {
  const { sortedItems, sort, toggleSort } = useTableSort(data, getDisciplinaSortValue);
  const pag = usePagination(sortedItems);

  return (
    <div>
    <TableContainer>
      <thead>
        <tr>
          <SortableTh active={sort?.key === "sigla"} direction={sort?.direction} onSort={() => toggleSort("sigla")}>
            Sigla
          </SortableTh>
          <SortableTh active={sort?.key === "nome"} direction={sort?.direction} onSort={() => toggleSort("nome")}>
            Nome da Disciplina
          </SortableTh>
          <SortableTh active={sort?.key === "cargaHoraria"} direction={sort?.direction} onSort={() => toggleSort("cargaHoraria")}>
            Carga Horária
          </SortableTh>
          <SortableTh active={sort?.key === "faseOferta"} direction={sort?.direction} onSort={() => toggleSort("faseOferta")}>
            Fase Oferta
          </SortableTh>
          <SortableTh active={sort?.key === "curso"} direction={sort?.direction} onSort={() => toggleSort("curso")}>
            Curso Vinculado
          </SortableTh>
          <Th className="text-right">Ações</Th>
        </tr>
      </thead>
      <tbody>
        {sortedItems.length === 0 ? (
          <EmptyState colSpan={6} message="Nenhuma disciplina encontrada." />
        ) : (
          pag.pageItems.map((item, i) => (
            <TRow key={`${item.sigla}-${i}`}>
              <Td>
                <SiglaBadge label={item.sigla} />
              </Td>
              <Td>
                <span className="font-semibold text-gray-800">{item.nome}</span>
              </Td>
              <Td>
                <span className="font-semibold" style={{ color: "#15622f" }}>
                  {item.cargaHoraria}
                </span>
              </Td>
              <Td>
                <FaseBadge label={item.faseOferta} />
              </Td>
              <Td>
                <span className="text-xs text-gray-600">
                  {stripPrefix(item.curso ?? "")}
                </span>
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
      itemLabel="disciplinas"
    />
    </div>
  );
};