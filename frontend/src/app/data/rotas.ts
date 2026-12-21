import { navItems, telaInicial } from "./sideData";
import type { ConselhoMode } from "../types/conselho";

// Rotas do sistema. As telas do menu têm o endereço em navItems (sideData.ts).
export const ROTA = {
  inicio: "/",
  login: "/login",
  perfil: "/perfil",
  dashboard: "/dashboard",
  conselhos: "/conselhos",
  atendimentos: "/atendimentos",
  atendimentoSocial: "/atendimento-social",
  encaminhamentos: "/encaminhamentos",
  cadastros: "/cadastros",
  logs: "/logs",
  permissoes: "/perfis-permissoes",
  manual: "/manual",
  preConselhoPublico: "/pre-conselho/:token",
} as const;

// No endereço, o tipo do conselho usa hífen (pre-conselho); no código, sublinhado.
const SLUG_CONSELHO: Record<ConselhoMode, string> = {
  pre_conselho: "pre-conselho",
  intermediario: "intermediario",
  final: "final",
};

export const rotaConselho = (tipo: ConselhoMode, id: number) => `${ROTA.conselhos}/${SLUG_CONSELHO[tipo]}/${id}`;

export function tipoConselhoDoSlug(slug: string | undefined): ConselhoMode | null {
  const tipo = (Object.keys(SLUG_CONSELHO) as ConselhoMode[]).find((t) => SLUG_CONSELHO[t] === slug);
  return tipo ?? null;
}

// Endereço da tela de número `nav` (posição em navItems).
export const rotaDaTela = (nav: number) => navItems[nav]?.rota ?? ROTA.dashboard;

// Primeira tela que o usuário pode abrir; null se nenhuma estiver liberada.
export function rotaInicial(permissoes: string[]): string | null {
  const nav = telaInicial(permissoes);
  return nav >= 0 ? rotaDaTela(nav) : null;
}

export interface TelaAtual {
  nav: number; // posição em navItems; -1 no perfil
  perfil: boolean;
  conselho: { tipo: ConselhoMode; id: number } | null;
}

// Qual tela do sistema o endereço representa; null se não for uma tela do sistema.
export function telaDaRota(pathname: string): TelaAtual | null {
  const caminho = pathname.replace(/\/+$/, "") || "/";
  if (caminho === ROTA.perfil) return { nav: -1, perfil: true, conselho: null };

  const conselho = caminho.match(/^\/conselhos\/([a-z-]+)\/(\d+)$/);
  if (conselho) {
    const tipo = tipoConselhoDoSlug(conselho[1]);
    return tipo ? { nav: 1, perfil: false, conselho: { tipo, id: Number(conselho[2]) } } : null;
  }

  const nav = navItems.findIndex((item) => item.rota === caminho);
  return nav >= 0 ? { nav, perfil: false, conselho: null } : null;
}

// O usuário pode abrir a tela? (o perfil e o manual são de todos)
export function podeAbrirTela(tela: TelaAtual, permissoes: string[]): boolean {
  if (tela.perfil) return true;
  const permissao = navItems[tela.nav]?.permissao;
  return !permissao || permissoes.includes(permissao);
}
