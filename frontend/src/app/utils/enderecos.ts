export const RAIZ_APP = import.meta.env.BASE_URL;

// O app tem uma única página: só a raiz (e o index.html) são endereços válidos.
export function enderecoValido(pathname: string): boolean {
  const caminho = pathname.replace(/\/+$/, "") + "/";
  return caminho === RAIZ_APP || caminho === `${RAIZ_APP}index.html/`;
}
