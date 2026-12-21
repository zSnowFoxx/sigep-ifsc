import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Send,
  Upload,
  Database,
  ShieldCheck,
  KeyRound,
  BookOpenCheck,
  HandHeart,
} from "lucide-react";
import type { NavItem } from "../types/sidebar";

// Itens de navegação, com o endereço de cada tela. A posição na lista é o número da tela.
export const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", active: true, permissao: "dashboard.ver", rota: "/dashboard" },
  { icon: ClipboardList, label: "Conselhos de Classe", active: false, permissao: "conselhos.ver", rota: "/conselhos" },
  { icon: Users, label: "Atendimentos (NAE)", active: false, permissao: "atendimentos.ver", rota: "/atendimentos" },
  // Só quem tem a função Assistente Social (a permissão vem da função, não do perfil).
  { icon: HandHeart, label: "Atendimento Social", active: false, permissao: "atendimento_social.registrar", rota: "/atendimento-social" },
  { icon: Send, label: "Encaminhamentos", active: false, permissao: "encaminhamentos.ver", rota: "/encaminhamentos" },
  { icon: Upload, label: "Importar Dados", active: false, permissao: "importacao.executar" },
  { icon: Database, label: "Cadastros", active: false, permissao: "cadastros.ver", rota: "/cadastros" },
  { icon: ShieldCheck, label: "Logs de Auditoria", active: false, permissao: "auditoria.ver", rota: "/logs" },
  { icon: KeyRound, label: "Perfis e Permissões", active: false, permissao: "permissoes.gerenciar", rota: "/perfis-permissoes" },
  { icon: BookOpenCheck, label: "Manual Interativo", active: false, rota: "/manual" },
];

// Importar Dados é o único item sem endereço: abre como modal sobre a tela atual.
export const abreComoModal = (nav: number) => navItems[nav] !== undefined && navItems[nav].rota === undefined;

// Primeira tela que o usuário pode abrir (a tela inicial depois do login). Importar Dados abre
// como modal, então não serve de tela inicial. -1: nenhuma tela liberada.
export const telaInicial = (permissoes: string[]) =>
  navItems.findIndex(
    (item, i) => !abreComoModal(i) && item.permissao !== undefined && permissoes.includes(item.permissao)
  );