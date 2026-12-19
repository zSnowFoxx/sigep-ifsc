import { backend } from "./apiClient";

export interface PermissaoCatalogo {
  chave: string;
  modulo: string;
  descricao: string;
  sensivel: boolean;
}

export interface PerfilPermissoes {
  id: number;
  nome: string;
  permissoes: string[];
}

export interface MatrizPermissoes {
  catalogo: PermissaoCatalogo[];
  perfis: PerfilPermissoes[];
}

export async function fetchMatrizPermissoes(): Promise<MatrizPermissoes> {
  return backend<MatrizPermissoes>("/permissoes");
}

export async function salvarPermissoesDoPerfil(perfilId: number, permissoes: string[]): Promise<PerfilPermissoes> {
  return backend<PerfilPermissoes>(`/permissoes/perfis/${perfilId}`, {
    method: "PUT",
    body: JSON.stringify({ permissoes }),
  });
}
