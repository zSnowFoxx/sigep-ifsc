import type { UserSession } from "../types/auth";

// Chaves de permissão do RBAC. A lista oficial, com descrições, está no backend
// (backend/src/utils/rbac.js); o frontend só esconde o que o perfil não pode usar, e o backend
// confere as mesmas permissões em cada rota.
export type Permissao =
  | "dashboard.ver"
  | "alunos.ver_todos"
  | "conselhos.ver"
  | "conselhos.ver_todos"
  | "conselhos.registrar"
  | "conselhos.gerenciar"
  | "atendimentos.ver"
  | "atendimentos.registrar"
  | "encaminhamentos.ver"
  | "encaminhamentos.ver_todos"
  | "encaminhamentos.registrar"
  | "cadastros.ver"
  | "cadastros.gerenciar"
  | "usuarios.gerenciar"
  | "importacao.executar"
  | "auditoria.ver"
  | "permissoes.gerenciar"
  // Vem da função Assistente Social, não do perfil (não aparece em "Perfis e Permissões").
  | "atendimento_social.registrar";

export const pode = (user: UserSession | null | undefined, permissao: Permissao) =>
  Boolean(user?.permissoes?.includes(permissao));
