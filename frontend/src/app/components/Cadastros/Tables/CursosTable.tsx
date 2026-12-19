import React from "react";
import type { Curso } from "../../../types/cadastros";
import {
  TableContainer,
  Th,
  SortableTh,
  Td,
  TRow,
  EmptyState,
  RowActions,
} from "../../ui/TablePrimitives";
import { Avatar, GrauBadge, PpcBadge } from "../../ui/Badges";
import { stripPrefix } from "../../../utils/cadastrosUtils";
import { useTableSort, type SortValue } from "../../../utils/useTableSort";

type CursoSortKey =
  | "nome"
  | "tipo"
  | "grau"
  | "modalidade"
  | "ppc"
  | "fases"
  | "cargaHoraria"
  | "coordenador";

function getCursoSortValue(c: Curso, key: CursoSortKey): SortValue {
  switch (key) {
    case "nome":
      return stripPrefix(c.nome);
    case "tipo":
      return c.tipo;
    case "grau":
      return c.grau;
    case "modalidade":
      return c.modalidade;
    case "ppc":
      return c.ppc;
    case "fases":
      return c.fases ?? null;
    case "cargaHoraria":
      return c.cargaHoraria;
    case "coordenador":
      return c.coordenador && c.coordenador !== "—" ? c.coordenador : "";
  }
}

interface Props {
  data: Curso[];
  onEdit?: (curso: Curso) => void;
  onDelete?: (curso: Curso) => void;
}

export const CursosTable: React.FC<Props> = ({ data, onEdit, onDelete }) => {
  const { sortedItems, sort, toggleSort } = useTableSort(data, getCursoSortValue);

  return (
    <TableContainer>
      <thead>
        <tr>
          <SortableTh active={sort?.key === "nome"} direction={sort?.direction} onSort={() => toggleSort("nome")}>
            Nome do Curso
          </SortableTh>
          <SortableTh active={sort?.key === "tipo"} direction={sort?.direction} onSort={() => toggleSort("tipo")}>
            Tipo
          </SortableTh>
          <SortableTh active={sort?.key === "grau"} direction={sort?.direction} onSort={() => toggleSort("grau")}>
            Grau
          </SortableTh>
          <SortableTh active={sort?.key === "modalidade"} direction={sort?.direction} onSort={() => toggleSort("modalidade")}>
            Modalidade
          </SortableTh>
          <SortableTh active={sort?.key === "ppc"} direction={sort?.direction} onSort={() => toggleSort("ppc")}>
            PPC
          </SortableTh>
          <SortableTh active={sort?.key === "fases"} direction={sort?.direction} onSort={() => toggleSort("fases")}>
            Fases
          </SortableTh>
          <SortableTh active={sort?.key === "cargaHoraria"} direction={sort?.direction} onSort={() => toggleSort("cargaHoraria")}>
            Carga Horária
          </SortableTh>
          <SortableTh active={sort?.key === "coordenador"} direction={sort?.direction} onSort={() => toggleSort("coordenador")}>
            Coordenador
          </SortableTh>
          <Th className="text-right">Ações</Th>
        </tr>
      </thead>
      <tbody>
        {sortedItems.length === 0 ? (
          <EmptyState colSpan={9} message="Nenhum curso encontrado." />
        ) : (
          sortedItems.map((item) => (
            <TRow key={item.nome}>
              <Td>
                <span className="font-semibold text-gray-800">
                  {stripPrefix(item.nome)}
                </span>
              </Td>
              <Td>
                <span
                  className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold"
                  style={{ background: "#f0f2f5", color: "#374151" }}
                >
                  {item.tipo}
                </span>
              </Td>
              <Td>
                <GrauBadge label={item.grau} />
              </Td>
              <Td>
                <span
                  className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold"
                  style={{ background: "#f0f2f5", color: "#374151" }}
                >
                  {item.modalidade}
                </span>
              </Td>
              <Td>
                <PpcBadge label={item.ppc} />
              </Td>
              <Td>
                <span className="font-semibold text-gray-700">
                  {item.fases ? `${item.fases} fases` : "—"}
                </span>
              </Td>
              <Td>
                <span className="font-semibold" style={{ color: "#15622f" }}>
                  {item.cargaHoraria}
                </span>
              </Td>
              <Td>
                {item.coordenador && item.coordenador !== "—" ? (
                  <div className="flex items-center gap-2">
                    <Avatar name={item.coordenador} size={22} />
                    <span className="text-xs text-gray-700">
                      {item.coordenador}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-gray-400 italic">
                    Não atribuído
                  </span>
                )}
              </Td>
              <Td className="text-right">
                <RowActions
                  onEdit={onEdit ? () => onEdit(item) : undefined}
                  onDelete={onDelete ? () => onDelete(item) : undefined}
                />
              </Td>
            </TRow>
          ))
        )}
      </tbody>
    </TableContainer>
  );
};