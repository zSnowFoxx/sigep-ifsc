import { useId, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from "react";

interface Opcoes<T> {
  itens: T[];
  aberto: boolean;
  setAberto: (aberto: boolean) => void;
  escolher: (item: T) => void;
}

/**
 * Campo de busca com lista de sugestões no padrão combobox (WAI-ARIA):
 * as setas percorrem as sugestões (anunciadas pelo leitor de tela via aria-activedescendant),
 * Enter escolhe e Esc fecha a lista. O foco continua no campo de texto.
 *
 * O hook guarda só o estado (chame-o antes de qualquer return antecipado); `configurar`
 * é uma função comum e pode ser chamada depois, quando os itens já existem:
 *
 *   const combo = useCombobox();
 *   ...
 *   const cb = combo.configurar({ itens, aberto, setAberto, escolher });
 *   <input {...cb.inputProps} ... />
 *   <div {...cb.listaProps}>{itens.map((t, i) => <button {...cb.opcaoProps(i)} ...>)}</div>
 */
export function useCombobox() {
  const [ativo, setAtivo] = useState(-1);
  const listaId = `${useId()}-sugestoes`;
  return {
    configurar: <T,>(opcoes: Opcoes<T>) => montar(opcoes, ativo, setAtivo, listaId),
  };
}

function montar<T>(
  { itens, aberto, setAberto, escolher }: Opcoes<T>,
  ativo: number,
  setAtivo: Dispatch<SetStateAction<number>>,
  listaId: string
) {
  const visivel = aberto && itens.length > 0;
  const atual = visivel && ativo < itens.length ? ativo : -1;

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (itens.length === 0) return;
      e.preventDefault();
      if (!aberto) setAberto(true);
      const passo = e.key === "ArrowDown" ? 1 : -1;
      setAtivo((i) => {
        const base = i < 0 || i >= itens.length ? (passo > 0 ? -1 : 0) : i;
        return (base + passo + itens.length) % itens.length;
      });
    } else if (e.key === "Enter" && atual >= 0) {
      e.preventDefault();
      escolher(itens[atual]);
      setAtivo(-1);
    } else if (e.key === "Escape" && visivel) {
      e.preventDefault();
      e.stopPropagation();
      setAberto(false);
      setAtivo(-1);
    }
  };

  return {
    ativo: atual,
    inputProps: {
      role: "combobox" as const,
      "aria-autocomplete": "list" as const,
      "aria-expanded": visivel,
      "aria-controls": visivel ? listaId : undefined,
      "aria-activedescendant": atual >= 0 ? `${listaId}-${atual}` : undefined,
      onKeyDown,
    },
    listaProps: { id: listaId, role: "listbox" as const },
    opcaoProps: (i: number) => ({
      id: `${listaId}-${i}`,
      role: "option" as const,
      "aria-selected": i === atual,
      tabIndex: -1,
    }),
  };
}
