// Leva o foco ao título (h1) visível da tela, ou à área de conteúdo se não houver título.
// Usado ao trocar de página e pelo link "Pular para o conteúdo": o leitor de tela anuncia a nova tela.
export function focarConteudo() {
  const area = document.getElementById("conteudo");
  if (!area) return;
  const titulo = Array.from(area.querySelectorAll<HTMLElement>("h1")).find((h) => h.getClientRects().length > 0);
  const alvo = titulo ?? area;
  if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
  alvo.focus({ preventScroll: true });
}
