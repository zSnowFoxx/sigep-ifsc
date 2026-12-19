import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, X, Plus, Check } from "lucide-react";
import { CustomSelect } from "./CustomSelect";

const DROPDOWN_SHADOW =
  "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)";

// ── Utilitários e Estilos Base ──────────────────────────────────────────────

export const inputBase =
  "w-full px-3 py-2.5 text-sm rounded-xl border bg-gray-50 outline-none transition-all";

export const inputStyle: React.CSSProperties = {
  borderColor: "#e5e7eb",
  color: "#111827",
  boxShadow: "inset 0 1px 2px rgba(0,0,0,0.03)",
};

export const focusCss = (
  e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
) => {
  e.currentTarget.style.borderColor = "#15622f";
  e.currentTarget.style.boxShadow =
    "0 0 0 3px rgba(21,98,47,0.08), inset 0 1px 2px rgba(0,0,0,0.03)";
};

export const blurCss = (
  e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
) => {
  e.currentTarget.style.borderColor = "#e5e7eb";
  e.currentTarget.style.boxShadow = "inset 0 1px 2px rgba(0,0,0,0.03)";
};

// ── Componentes de Formulário Primitivos ──────────────────────────────────────

export const FLabel: React.FC<{ children: React.ReactNode; required?: boolean }> = ({
  children,
  required,
}) => (
  <label className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5 flex items-center gap-1">
    {children}
    {required && <span className="text-rose-500">*</span>}
  </label>
);

export interface FInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  type?: string;
  disabled?: boolean;
}

export const FInput: React.FC<FInputProps> = ({
  value,
  onChange,
  placeholder,
  mono,
  type = "text",
  disabled,
}) => (
  <input
    type={type}
    value={value}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className={inputBase}
    style={{
      ...inputStyle,
      fontFamily: mono ? "'JetBrains Mono', monospace" : undefined,
    }}
    onFocus={focusCss}
    onBlur={blurCss}
  />
);

export const FNumber: React.FC<Omit<FInputProps, "type">> = ({
  value,
  onChange,
  placeholder,
  disabled,
}) => (
  <input
    type="number"
    value={value}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className={inputBase}
    style={inputStyle}
    onFocus={focusCss}
    onBlur={blurCss}
  />
);

export interface FSelectOption {
  value: string;
  label: string;
}

export interface FSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: (string | FSelectOption)[];
  placeholder?: string;
  disabled?: boolean;
}

export const FSelect: React.FC<FSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Selecione...",
  disabled,
}) => (
  <CustomSelect
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    disabled={disabled}
    className="w-full"
    triggerClassName="px-3 py-2.5 text-sm rounded-xl bg-gray-50"
    triggerStyle={{
      ...inputStyle,
      color: value ? "#111827" : "#9ca3af",
    }}
    options={[
      { value: "", label: placeholder },
      ...options.map((opt) =>
        typeof opt === "string"
          ? { value: opt, label: opt }
          : { value: opt.value, label: opt.label }
      ),
    ]}
  />
);

export const FRow: React.FC<{ children: React.ReactNode; cols?: number }> = ({
  children,
  cols = 2,
}) => (
  <div className={`grid gap-4 ${cols === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
    {children}
  </div>
);

export const ToggleStatus: React.FC<{ value: string; onChange: (v: string) => void }> = ({
  value,
  onChange,
}) => (
  <div className="flex gap-2 w-full">
    {["Ativo", "Inativo"].map((s) => (
      <button
        key={s}
        type="button"
        onClick={() => onChange(s)}
        className="flex-1 py-2 rounded-xl text-sm font-semibold border-2 transition-all"
        style={{
          borderColor: value === s ? (s === "Ativo" ? "#16a34a" : "#dc2626") : "#e5e7eb",
          background: value === s ? (s === "Ativo" ? "#f0fdf4" : "#fff8f8") : "white",
          color: value === s ? (s === "Ativo" ? "#166534" : "#dc2626") : "#9ca3af",
        }}
      >
        {s}
      </button>
    ))}
  </div>
);

// ── Creatable Tag Input (Autocompletar / Criar Funções) ─────────────────────

export interface CreatableTagInputProps {
  value: string[];
  onChange: (v: string[]) => void;
  allTags: string[];
  placeholder?: string;
}

export const CreatableTagInput: React.FC<CreatableTagInputProps> = ({
  value,
  onChange,
  allTags,
  placeholder = "Adicionar função...",
}) => {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  const suggestions = allTags.filter(
    (t) => !value.includes(t) && t.toLowerCase().includes(text.toLowerCase())
  );
  const canCreate =
    text.trim().length > 0 &&
    !allTags.some((t) => t.toLowerCase() === text.trim().toLowerCase()) &&
    !value.includes(text.trim());

  const showMenu = open && (suggestions.length > 0 || canCreate);

  const add = (tag: string) => {
    if (!value.includes(tag)) onChange([...value, tag]);
    setText("");
    setOpen(false);
  };

  const remove = (tag: string) => onChange(value.filter((v) => v !== tag));

  return (
    <div className="w-full">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border"
              style={{
                background: "#faf5ff",
                color: "#7e22ce",
                borderColor: "#e9d5ff",
              }}
            >
              {tag}
              <button
                type="button"
                onClick={() => remove(tag)}
                className="hover:opacity-60 ml-0.5"
              >
                <X className="w-2.5 h-2.5 stroke-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && text.trim()) {
              e.preventDefault();
              add(text.trim());
            }
          }}
          placeholder={placeholder}
          className={inputBase}
          style={inputStyle}
          onFocusCapture={focusCss}
          onBlurCapture={blurCss}
        />
        {showMenu && (
          <div
            className="absolute z-20 left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 max-h-44 overflow-y-auto"
            style={{ boxShadow: DROPDOWN_SHADOW }}
          >
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onMouseDown={() => add(s)}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-foreground hover:bg-[#f0fdf4] hover:text-[#0f4a23] transition-colors"
              >
                {s}
              </button>
            ))}
            {canCreate && (
              <button
                type="button"
                onMouseDown={() => add(text.trim())}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium hover:bg-purple-50 transition-colors flex items-center gap-2 border-t border-border mt-1 pt-2"
                style={{ color: "#7e22ce" }}
              >
                <Plus className="w-3 h-3" /> Criar nova função: &ldquo;{text.trim()}&rdquo;
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Multi-select pills (Dropdown com Seleção Múltipla) ─────────────────────

export interface MultiSelectPillsProps {
  value: string[];
  onChange: (v: string[]) => void;
  options: string[];
  placeholder?: string;
  selectedLabel?: (count: number) => string;
}

export const MultiSelectPills: React.FC<MultiSelectPillsProps> = ({
  value,
  onChange,
  options,
  placeholder,
  selectedLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggle = (opt: string) =>
    value.includes(opt)
      ? onChange(value.filter((v) => v !== opt))
      : onChange([...value, opt]);

  return (
    <div ref={containerRef} className="w-full">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {value.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border"
              style={{
                background: "#eff6ff",
                color: "#1d4ed8",
                borderColor: "#bfdbfe",
              }}
            >
              {v}
              <button
                type="button"
                onClick={() => toggle(v)}
                className="hover:opacity-60"
              >
                <X className="w-2.5 h-2.5 stroke-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-xl border bg-gray-50 transition-all cursor-pointer hover:border-primary/40"
          style={{
            borderColor: open ? "#15622f" : "#e5e7eb",
            boxShadow: open ? "0 0 0 3px rgba(21,98,47,0.10)" : "inset 0 1px 2px rgba(0,0,0,0.03)",
            color: value.length ? "#111827" : "#9ca3af",
          }}
        >
          <span>
            {value.length
              ? selectedLabel
                ? selectedLabel(value.length)
                : `${value.length} turma(s) selecionada(s)`
              : placeholder || "Selecionar turmas..."}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-150 ${
              open ? "rotate-180 text-primary" : ""
            }`}
          />
        </button>
        {open && (
          <div
            className="absolute z-20 left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 max-h-48 overflow-y-auto"
            style={{ boxShadow: DROPDOWN_SHADOW }}
          >
            {options.length === 0 ? (
              <p className="px-3 py-3 text-xs text-muted-foreground text-center">
                Nenhuma opção disponível.
              </p>
            ) : (
              options.map((opt) => {
                const selected = value.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggle(opt)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center gap-2 ${
                      selected
                        ? "bg-[#e8f0eb] text-[#0f4a23] font-semibold"
                        : "text-foreground hover:bg-[#f0fdf4] hover:text-[#0f4a23]"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                        selected
                          ? "bg-[#15622f] border-[#15622f]"
                          : "border-gray-300 bg-white"
                      }`}
                    >
                      {selected && (
                        <Check className="w-2.5 h-2.5 text-white stroke-3" />
                      )}
                    </div>
                    {opt}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};