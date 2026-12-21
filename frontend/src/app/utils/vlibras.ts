// VLibras (governo federal): avatar que traduz para Libras o texto clicado na página.
// O plugin (v7) cria sozinho o botão (#vlibras-access-wrapper) e, ao abrir, o avatar
// (#vlibras-app-root). Ele não pode ser descarregado: desligar esconde os dois com uma
// classe no <body>, que vale também para o que o plugin criar depois.

const URL_APP = "https://vlibras.gov.br/app";
const CLASSE_OCULTO = "sigep-vlibras-oculto";

declare global {
  interface Window {
    VLibras?: { Widget: new (url: string) => unknown };
  }
}

let carregamento: Promise<void> | null = null;

function garantirEstilo() {
  if (document.getElementById("sigep-vlibras-estilo")) return;
  const estilo = document.createElement("style");
  estilo.id = "sigep-vlibras-estilo";
  estilo.textContent =
    `body.${CLASSE_OCULTO} #vlibras-access-wrapper,` +
    `body.${CLASSE_OCULTO} #vlibras-app-root,` +
    `body.${CLASSE_OCULTO} [vw] { display: none !important; }`;
  document.head.appendChild(estilo);
}

function carregar(): Promise<void> {
  if (carregamento) return carregamento;
  carregamento = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${URL_APP}/vlibras-plugin.js`;
    script.async = true;
    script.onload = () => {
      if (!window.VLibras) return reject(new Error("VLibras indisponível"));
      new window.VLibras.Widget(URL_APP);
      resolve();
    };
    script.onerror = () => {
      carregamento = null;
      script.remove();
      reject(new Error("Não foi possível carregar o VLibras"));
    };
    document.body.appendChild(script);
  });
  return carregamento;
}

export async function ativarVLibras(ativo: boolean): Promise<void> {
  garantirEstilo();
  document.body.classList.toggle(CLASSE_OCULTO, !ativo);
  if (!ativo) {
    // Fecha o avatar, se estiver aberto, para não voltar aberto ao religar.
    const avatar = document.getElementById("vlibras-app-root");
    if (avatar) avatar.dataset.active = "false";
    return;
  }
  await carregar();
}
