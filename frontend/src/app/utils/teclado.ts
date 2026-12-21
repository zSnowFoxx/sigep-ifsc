import type { KeyboardEvent } from "react";

const PASSOS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

// Setas movem e marcam a opção em grupos de rádio feitos com botões (role="radio"),
// como fazem os rádios nativos. Use no onKeyDown do elemento com role="radiogroup".
export function navegarRadios(e: KeyboardEvent<HTMLElement>) {
  const passo = PASSOS[e.key];
  if (!passo) return;
  const radios = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>("[role='radio']:not([disabled])")
  );
  const atual = radios.indexOf(document.activeElement as HTMLElement);
  if (atual < 0) return;
  e.preventDefault();
  const alvo = radios[(atual + passo + radios.length) % radios.length];
  alvo.focus();
  alvo.click();
}

// Abas (role="tablist"): setas esquerda/direita, Home e End movem o foco e ativam a aba,
// como no padrão de abas do WAI-ARIA. Use no onKeyDown do elemento com role="tablist".
export function navegarAbas(e: KeyboardEvent<HTMLElement>) {
  const abas = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[role='tab']:not([disabled])"));
  const atual = abas.indexOf(document.activeElement as HTMLElement);
  if (atual < 0) return;
  let alvo: number;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") alvo = (atual + 1) % abas.length;
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") alvo = (atual - 1 + abas.length) % abas.length;
  else if (e.key === "Home") alvo = 0;
  else if (e.key === "End") alvo = abas.length - 1;
  else return;
  e.preventDefault();
  abas[alvo].focus();
  abas[alvo].click();
}
