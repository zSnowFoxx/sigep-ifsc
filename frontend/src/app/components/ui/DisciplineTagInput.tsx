import { useState, useEffect, useId } from "react";
import { X, Loader2 } from "lucide-react";
import { backend, type Lookup } from "../../services/apiClient";

interface DisciplineTagInputProps {
  id?: string;
  value: string[];
  onChange: (v: string[]) => void;
}

export function DisciplineTagInput({ id, value, onChange }: DisciplineTagInputProps) {
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // Opção destacada pelas setas (combobox com aria-activedescendant).
  const [ativo, setAtivo] = useState(-1);
  const listaId = `${useId()}-disciplinas`;

  // Busca a lista de disciplinas no backend ao montar o componente
  useEffect(() => {
    const fetchDisciplines = async () => {
      try {
        const disciplinas = await backend<Lookup[]>("/disciplinas");
        setOptions(disciplinas.map((d) => d.nome));
      } catch (err) {
        console.error("Erro ao carregar lista de disciplinas:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDisciplines();
  }, []);

  const filtered = options.filter(
    (d) => !value.includes(d) && d.toLowerCase().includes(search.toLowerCase())
  );
  const aberto = Boolean(search) && filtered.length > 0;

  const escolher = (d: string) => {
    onChange([...value, d]);
    setSearch("");
    setAtivo(-1);
  };

  return (
    <div>
      {/* Tags Selecionadas */}
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-6">
        {value.map((d) => (
          <span
            key={d}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold"
            style={{ background: "#e8f0eb", color: "#0f4a23" }}
          >
            {d}
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== d))}
              aria-label={`Remover ${d}`}
              className="hover:opacity-70"
            >
              <X size={9} strokeWidth={3} />
            </button>
          </span>
        ))}
      </div>

      {/* Input de Busca */}
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={aberto}
          aria-controls={aberto ? listaId : undefined}
          aria-activedescendant={aberto && ativo >= 0 ? `${listaId}-${ativo}` : undefined}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setAtivo(-1);
          }}
          onKeyDown={(e) => {
            if (!aberto) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAtivo((i) => (i + 1) % filtered.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAtivo((i) => (i <= 0 ? filtered.length - 1 : i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              const escolhida = filtered[ativo >= 0 ? ativo : 0];
              if (escolhida) escolher(escolhida);
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              setSearch("");
            }
          }}
          placeholder={loading ? "Carregando disciplinas..." : "Buscar disciplina..."}
          disabled={loading}
          className="w-full px-3 py-2 text-sm rounded-xl border bg-gray-50 outline-none disabled:opacity-60 transition-all"
          style={{ borderColor: "#e5e7eb", color: "#111827" }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "#15622f";
          }}
          onBlur={(e) => {
            setTimeout(() => setSearch(""), 150);
            e.currentTarget.style.borderColor = "#e5e7eb";
          }}
        />

        {loading && (
          <Loader2
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-gray-400"
          />
        )}

        {/* Dropdown de Resultados */}
        {aberto && (
          <div
            id={listaId}
            role="listbox"
            className="absolute z-20 left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 max-h-44 overflow-y-auto"
            style={{
              boxShadow:
                "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)",
            }}
          >
            {filtered.map((d, i) => (
              <div
                key={d}
                id={`${listaId}-${i}`}
                role="option"
                aria-selected={ativo === i}
                onMouseDown={(e) => {
                  e.preventDefault();
                  escolher(d);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs text-foreground hover:bg-[#f0fdf4] hover:text-[#0f4a23] transition-colors cursor-pointer ${
                  ativo === i ? "bg-[#f0fdf4] text-[#0f4a23]" : ""
                }`}
              >
                {d}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}