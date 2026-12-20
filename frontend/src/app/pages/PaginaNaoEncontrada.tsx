import { useEffect } from "react";
import { GraduationCap, Home, LogIn, Search } from "lucide-react";
import { Link, useLocation } from "react-router";
import LoginBackground from "../components/Login/LoginBackground";
import { ROTA } from "../data/rotas";

const VERDE = "#0f4a23";

// embutida: dentro do sistema (usuário logado), no lugar do conteúdo da tela, com o menu ao lado.
export default function PaginaNaoEncontrada({ embutida = false }: { embutida?: boolean }) {
  const endereco = decodeURIComponent(useLocation().pathname);
  // Dentro do sistema, o conteúdo já está num <main>.
  const Cartao = embutida ? "section" : "main";

  useEffect(() => {
    const tituloAnterior = document.title;
    document.title = "Página não encontrada · SIGEP";
    return () => {
      document.title = tituloAnterior;
    };
  }, []);

  return (
    <div
      className={`w-full flex flex-col items-center justify-center p-6 relative overflow-hidden ${
        embutida ? "min-h-full" : "min-h-screen"
      }`}
      style={{ background: embutida ? undefined : "#f0f2f5", fontFamily: "'Inter', sans-serif" }}
    >
      {!embutida && <LoginBackground />}

      <Cartao
        className="relative z-10 w-full max-w-md bg-white px-8 py-10 text-center"
        style={{
          borderRadius: "12px",
          boxShadow:
            "0 4px 6px -1px rgba(0,0,0,0.07), 0 10px 40px -4px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.05)",
        }}
      >
        <div
          className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: "#e8f0eb" }}
        >
          <Search size={24} color={VERDE} />
        </div>

        <p className="text-5xl font-bold tracking-tight" style={{ color: VERDE }}>
          404
        </p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-gray-900">Página não encontrada</h1>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          O endereço que você abriu não existe no SIGEP. Ele pode ter sido digitado errado ou o link pode estar
          desatualizado.
        </p>
        <p
          className="mt-4 break-all rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-600"
          title="Endereço solicitado"
        >
          {endereco}
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            to={ROTA.inicio}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
            style={{ background: `linear-gradient(135deg, ${VERDE} 0%, #15622f 100%)` }}
          >
            <Home size={15} color="white" />
            {embutida ? "Ir para o início" : "Página inicial"}
          </Link>
          {!embutida && (
            <Link
              to={ROTA.login}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
              style={{ color: VERDE }}
            >
              <LogIn size={15} color={VERDE} />
              Entrar no sistema
            </Link>
          )}
        </div>
      </Cartao>

      {!embutida && (
        <p className="relative z-10 mt-6 flex items-center gap-2 text-xs text-gray-500">
          <GraduationCap size={14} color={VERDE} />
          SIGEP · IFSC – Câmpus Lages
        </p>
      )}
    </div>
  );
}
