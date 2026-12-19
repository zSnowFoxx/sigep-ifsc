import type { LucideIcon } from "lucide-react";
import type { Permissao } from "../utils/permissoes";

export interface NavItem {
  icon: LucideIcon;
  label: string;
  active: boolean;
  // Permissão (RBAC) necessária para ver o item e a tela. Omitido = visível a todos os perfis autenticados.
  permissao?: Permissao;
}