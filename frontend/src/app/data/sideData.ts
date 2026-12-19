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
} from "lucide-react";
import type { NavItem } from "../types/sidebar";

// Itens de navegação. A posição na lista é o número da tela (activeNav) usado em App.tsx.
export const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", active: true, permissao: "dashboard.ver" },
  { icon: ClipboardList, label: "Conselhos de Classe", active: false, permissao: "conselhos.ver" },
  { icon: Users, label: "Atendimentos (NAE)", active: false, permissao: "atendimentos.ver" },
  { icon: Send, label: "Encaminhamentos", active: false, permissao: "encaminhamentos.ver" },
  { icon: Upload, label: "Importar Dados", active: false, permissao: "importacao.executar" },
  { icon: Database, label: "Cadastros", active: false, permissao: "cadastros.ver" },
  { icon: ShieldCheck, label: "Logs de Auditoria", active: false, permissao: "auditoria.ver" },
  { icon: KeyRound, label: "Perfis e Permissões", active: false, permissao: "permissoes.gerenciar" },
  { icon: BookOpenCheck, label: "Manual Interativo", active: false },
];

// Primeira tela que o usuário pode abrir (a tela inicial depois do login). Importar Dados abre
// como modal, então não serve de tela inicial. -1: nenhuma tela liberada.
export const telaInicial = (permissoes: string[]) =>
  navItems.findIndex((item, i) => i !== 4 && item.permissao !== undefined && permissoes.includes(item.permissao));