import type { Permissao } from "../utils/permissoes";
import type { LucideIcon } from "lucide-react";

export interface CommandItem {
  id: string;
  // Permissão (RBAC) necessária para o item aparecer na busca; sem ela, aparece para todos.
  permissao?: Permissao;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  keywords: string[];
  badge: string;
  action: () => void;
}

export interface CommandActions {
  setActiveNav: (nav: number) => void;
  setConselhoMode: (mode: "list" | "workspace") => void;
  setImportarOpen: (open: boolean) => void;
  setShowPerfil: (show: boolean) => void;
  permissoes: string[];
}

export interface Periodo {
  id: number;
  ano: string;
  semestre: string;
  ativo: boolean;
}