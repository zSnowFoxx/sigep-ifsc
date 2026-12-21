import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
  triggerClassName?: string;
  triggerStyle?: React.CSSProperties;
  align?: "left" | "right";
  searchable?: boolean;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
}

const MAX_MENU_HEIGHT = 264;
const VIEWPORT_PADDING = 8;

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Selecione...",
  disabled = false,
  id,
  ariaLabel,
  className = "",
  triggerClassName = "",
  triggerStyle,
  align = "left",
  searchable,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const [pos, setPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const showSearch = searchable ?? options.length >= 10;

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING;
    const spaceAbove = rect.top - VIEWPORT_PADDING;
    const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
    const available = Math.max(120, Math.min(MAX_MENU_HEIGHT, (openUp ? spaceAbove : spaceBelow) - 6));

    const minWidth = Math.max(rect.width, 180);
    const width = Math.min(minWidth, window.innerWidth - VIEWPORT_PADDING * 2);
    let left = align === "right" ? rect.right - width : rect.left;
    left = Math.max(VIEWPORT_PADDING, Math.min(left, window.innerWidth - width - VIEWPORT_PADDING));

    setPos({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      maxHeight: available,
      openUp,
    });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      computePosition();
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) return;
    if (showSearch) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open, showSearch]);

  useEffect(() => {
    if (!open || highlighted < 0) return;
    const item = listRef.current?.querySelector<HTMLElement>(`[data-option-idx="${highlighted}"]`);
    item?.scrollIntoView({ block: "nearest" });
  }, [open, highlighted]);

  const openMenu = () => {
    if (disabled) return;
    setQuery("");
    const currentIdx = options.findIndex((o) => o.value === value && !o.disabled);
    setHighlighted(currentIdx >= 0 ? currentIdx : options.findIndex((o) => !o.disabled));
    setOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  const selectOption = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    closeMenu(true);
  };

  const moveHighlight = (dir: 1 | -1) => {
    if (filteredOptions.length === 0) return;
    let next = highlighted;
    for (let step = 0; step < filteredOptions.length; step++) {
      next = (next + dir + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[next].disabled) {
        setHighlighted(next);
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) openMenu();
      else moveHighlight(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) openMenu();
      else moveHighlight(-1);
    } else if (e.key === "Enter") {
      if (open) {
        e.preventDefault();
        const opt = filteredOptions[highlighted];
        if (opt && !opt.disabled) selectOption(opt);
      } else {
        e.preventDefault();
        openMenu();
      }
    } else if (e.key === " " && !open) {
      e.preventDefault();
      openMenu();
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    } else if (e.key === "Tab" && open) {
      closeMenu(false);
    }
  };

  const displayLabel = selectedOption ? selectedOption.label : placeholder;
  // Opção destacada pelas setas, anunciada pelo leitor de tela (o foco fica no botão ou na busca).
  const opcaoAtiva =
    open && highlighted >= 0 && highlighted < filteredOptions.length ? `${listboxId}-opcao-${highlighted}` : undefined;
  const isEmptySelection = !value;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={showSearch ? undefined : opcaoAtiva}
        // Sem rótulo ligado (htmlFor) nem ariaLabel, o placeholder dá nome ao campo.
        aria-label={ariaLabel ?? (id ? undefined : placeholder)}
        disabled={disabled}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-2 text-left rounded-lg border bg-[#f7f8fa] outline-none transition-all ${
          disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer hover:border-primary/40"
        } ${
          open ? "border-primary ring-2 ring-primary/12" : "border-border"
        } ${triggerClassName}`}
        style={{
          color: isEmptySelection ? "var(--muted-foreground)" : "var(--foreground)",
          ...triggerStyle,
          ...(open
            ? {
                borderColor: "var(--primary)",
                boxShadow: "0 0 0 3px rgba(21,98,47,0.10)",
              }
            : undefined),
        }}
      >
        <span className="truncate flex-1">{displayLabel}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 text-muted-foreground transition-transform duration-150 ${
            open ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            className="fixed z-[9999] bg-card rounded-xl border border-border overflow-hidden"
            style={{
              left: `${pos.left}px`,
              width: `${pos.width}px`,
              top: pos.openUp ? undefined : `${pos.top}px`,
              bottom: pos.openUp ? `${window.innerHeight - pos.top}px` : undefined,
              boxShadow:
                "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)",
            }}
          >
            {showSearch && (
              <div className="p-2 border-b border-border bg-[#fafbfc]">
                <div className="relative">
                  <Search
                    size={12}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
                  />
                  <input
                    ref={searchRef}
                    type="text"
                    role="combobox"
                    aria-label="Filtrar opções"
                    aria-autocomplete="list"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    aria-activedescendant={opcaoAtiva}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setHighlighted(0);
                    }}
                    placeholder="Filtrar opções..."
                    className="w-full pl-7 pr-2.5 py-1.5 text-xs rounded-lg border border-border bg-white text-foreground outline-none focus:border-primary placeholder:text-muted-foreground"
                  />
                </div>
              </div>
            )}

            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              className="p-1.5 overflow-y-auto space-y-0.5"
              style={{ maxHeight: `${pos.maxHeight}px` }}
            >
              {filteredOptions.length === 0 ? (
                <p role="status" className="px-3 py-4 text-xs text-muted-foreground text-center">
                  Nenhuma opção encontrada.
                </p>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === highlighted;
                  return (
                    <button
                      key={`${opt.value}-${idx}`}
                      type="button"
                      id={`${listboxId}-opcao-${idx}`}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled || undefined}
                      tabIndex={-1}
                      disabled={opt.disabled}
                      data-option-idx={idx}
                      onMouseEnter={() => !opt.disabled && setHighlighted(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectOption(opt);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                        opt.disabled
                          ? "opacity-45 cursor-not-allowed text-muted-foreground"
                          : isSelected
                            ? "bg-[#e8f0eb] text-[#0f4a23] font-semibold"
                            : isActive
                              ? "bg-[#f0fdf4] text-[#0f4a23]"
                              : "text-foreground hover:bg-[#f7f8fa]"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check
                          size={14}
                          className="shrink-0"
                          style={{ color: "var(--primary)" }}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
