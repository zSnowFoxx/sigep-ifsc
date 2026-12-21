import { Search, Filter } from "lucide-react";
import { CustomSelect } from "../../ui/CustomSelect";

interface ListaFiltrosProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterCurso: string;
  onFilterCursoChange: (value: string) => void;
  filterEtapa: string;
  onFilterEtapaChange: (value: string) => void;
  cursos: string[];
  onClearFilters: () => void;
}

export function ListaFiltros({
  search,
  onSearchChange,
  filterCurso,
  onFilterCursoChange,
  filterEtapa,
  onFilterEtapaChange,
  cursos,
  onClearFilters,
}: ListaFiltrosProps) {
  return (
    <div className="bg-card border-b border-border px-6 py-3 shrink-0">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input aria-label="Buscar por nome da turma ou conselho"
            type="text"
            placeholder="Buscar por nome da turma ou conselho..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all"
          />
        </div>

        <Filter size={13} className="text-muted-foreground shrink-0" />

        {[
          {
            label: "Filtrar por Curso",
            value: filterCurso,
            set: onFilterCursoChange,
            opts: cursos,
          },
          {
            label: "Etapa Regulamentar",
            value: filterEtapa,
            set: onFilterEtapaChange,
            opts: ["Pré-Conselho", "Intermediário", "Final"],
          },
        ].map((f) => (
          <CustomSelect
            key={f.label}
            value={f.value}
            onChange={f.set}
            placeholder={f.label}
            className="min-w-44"
            triggerClassName="px-3 py-2 text-sm rounded-lg bg-[#f7f8fa]"
            options={[
              { value: "", label: f.label },
              ...f.opts.map((o) => ({ value: o, label: o })),
            ]}
          />
        ))}

        {(search || filterCurso || filterEtapa) && (
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            onClick={onClearFilters}
          >
            Limpar
          </button>
        )}
      </div>
    </div>
  );
}
