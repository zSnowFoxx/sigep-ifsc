import { useCallback, useEffect, useRef } from "react";

// Janelas abertas, da mais antiga à mais recente: só a do topo responde ao teclado.
const pilha: HTMLElement[] = [];

const FOCAVEIS = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function focaveis(painel: HTMLElement): HTMLElement[] {
  return Array.from(painel.querySelectorAll<HTMLElement>(FOCAVEIS)).filter(
    (el) => !el.closest("[inert]") && el.getClientRects().length > 0
  );
}

/**
 * Acessibilidade de janelas modais (WCAG 2.1.2, 2.4.3):
 * - leva o foco para dentro da janela ao abrir (o campo com autoFocus, se houver);
 * - mantém o Tab circulando dentro dela;
 * - fecha com Esc (a não ser que uma lista aberta dentro dela consuma o Esc);
 * - devolve o foco ao elemento que abriu a janela ao fechar.
 * Use no painel da janela, com role="dialog", aria-modal e aria-labelledby.
 */
export function useDialogo<T extends HTMLElement = HTMLDivElement>(onClose?: () => void) {
  const fechar = useRef(onClose);
  useEffect(() => {
    fechar.current = onClose;
  });

  // Ref de callback: funciona também quando o painel aparece e some sem desmontar o componente.
  return useCallback((painel: T | null) => {
    if (!painel) return;
    const anterior = document.activeElement as HTMLElement | null;
    pilha.push(painel);
    if (!painel.hasAttribute("tabindex")) painel.setAttribute("tabindex", "-1");

    const quadro = requestAnimationFrame(() => {
      if (painel.contains(document.activeElement)) return;
      const inicial = painel.querySelector<HTMLElement>("[autofocus], [data-autofocus]") ?? focaveis(painel)[0];
      (inicial ?? painel).focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (pilha[pilha.length - 1] !== painel || e.defaultPrevented) return;
      if (e.key === "Escape") {
        // Listas e menus abertos dentro da janela fecham primeiro.
        if (painel.querySelector("[aria-expanded='true']")) return;
        if (fechar.current) {
          e.preventDefault();
          fechar.current();
        }
        return;
      }
      if (e.key !== "Tab") return;
      const ativo = document.activeElement as HTMLElement | null;
      // Foco em um menu fora da janela (ex.: lista do CustomSelect, em portal): ele cuida do Tab.
      if (ativo && ativo !== document.body && !painel.contains(ativo)) return;
      const lista = focaveis(painel);
      if (lista.length === 0) {
        e.preventDefault();
        painel.focus();
        return;
      }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (e.shiftKey && (ativo === primeiro || ativo === painel)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && ativo === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("keydown", onKeyDown);
      const i = pilha.lastIndexOf(painel);
      if (i >= 0) pilha.splice(i, 1);
      if (anterior && anterior.isConnected && typeof anterior.focus === "function") {
        requestAnimationFrame(() => {
          // Outra janela pode ter recebido o foco nesse meio-tempo.
          if (!document.activeElement || document.activeElement === document.body) anterior.focus();
        });
      }
    };
  }, []);
}
