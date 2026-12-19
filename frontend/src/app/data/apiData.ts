// Consulta ao SIGAA no autocadastro. Ainda não há integração real: em desenvolvimento usa o mock
// de tests/server (porta 3002); no build só existe se VITE_SIGAA_URL for definida. Sem ela, a
// tela de cadastro esconde o botão do SIGAA e mostra só o preenchimento manual.
export const SIGAA_URL: string | null =
  import.meta.env.VITE_SIGAA_URL || (import.meta.env.DEV ? "http://localhost:3002/api" : null);

// Backend real (backend/). `npm run dev` usa o backend local; o build (deploy) usa o da Vercel.
// VITE_BACKEND_URL, se definida, substitui os dois.
export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.DEV ? "http://localhost:3001/api" : "https://sigep-ifsc.vercel.app/api");
