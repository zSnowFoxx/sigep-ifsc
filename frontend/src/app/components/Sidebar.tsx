import { useEffect } from "react";
import { GraduationCap, ChevronLeft, LogOut, X } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { navItems } from "../data/sideData";
import { ROTA } from "../data/rotas";
import type { UserSession } from "../types/auth";
import { pode } from "../utils/permissoes";

interface SidebarProps {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  // Tela aberta (posição em navItems), derivada do endereço.
  activeNav: number;
  // Dentro de um conselho aberto, o menu lateral fica oculto.
  emWorkspace: boolean;
  setImportarOpen: (open: boolean) => void;
  userProfile: UserSession | null;
  showPerfil: boolean;
  onLogout?: () => void;
}

export default function Sidebar({
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileOpen = false,
  onCloseMobile,
  activeNav,
  emWorkspace,
  setImportarOpen,
  userProfile,
  showPerfil,
  onLogout,
}: SidebarProps) {
  const navigate = useNavigate();
  const ocultoNoWorkspace = emWorkspace;
  const recolhido = !mobileOpen && sidebarCollapsed;

  // Esc fecha o menu aberto no celular.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onCloseMobile?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {mobileOpen && !ocultoNoWorkspace && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={[
          "flex flex-col shrink-0 h-full transition-all duration-300 ease-in-out overflow-hidden",
          ocultoNoWorkspace
            ? "w-0 invisible"
            : [
                "fixed inset-y-0 left-0 z-40 lg:static lg:z-auto lg:translate-x-0",
                // Fechado no celular, o menu sai também da ordem do Tab e do leitor de tela.
                mobileOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full max-lg:invisible",
                recolhido ? "lg:w-14" : "lg:w-64",
              ].join(" "),
        ].join(" ")}
        style={{ background: "var(--sidebar)" }}
      >
      <div
        className="flex items-center gap-2.5 border-b shrink-0"
        style={{
          borderColor: "var(--sidebar-border)",
          padding: recolhido ? "16px 0" : "14px 14px 14px 16px",
          justifyContent: recolhido ? "center" : "space-between",
          minHeight: "64px",
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: "var(--sidebar-primary)" }}
          >
            <GraduationCap size={19} color="white" />
          </div>
          {!recolhido && (
            <div className="min-w-0 flex-1">
              <p
                className="text-sm font-bold tracking-wide truncate leading-tight"
                style={{ color: "var(--sidebar-foreground)" }}
              >
                SIGEP
              </p>
              <p
                className="text-[11px] leading-tight truncate mt-0.5"
                style={{ color: "rgba(232,240,235,0.6)" }}
                title="Sistema de Gestão e Estratégia Pedagógica"
              >
                Sistema de Gestão e Estratégia Pedagógica
              </p>
            </div>
          )}
        </div>

        {!recolhido && (
          <>
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="hidden lg:flex w-7 h-7 rounded-lg items-center justify-center shrink-0 transition-colors hover:bg-white/10"
              style={{ color: "rgba(232,240,235,0.65)" }}
              title="Recolher menu"
              aria-label="Recolher menu"
            >
              <ChevronLeft size={14} />
            </button>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="flex lg:hidden w-7 h-7 rounded-lg items-center justify-center shrink-0 transition-colors hover:bg-white/10"
                style={{ color: "rgba(232,240,235,0.75)" }}
                title="Fechar menu"
                aria-label="Fechar menu"
              >
                <X size={15} />
              </button>
            )}
          </>
        )}
      </div>

      {recolhido && (
        <button
          type="button"
          onClick={() => setSidebarCollapsed(false)}
          className="hidden lg:flex w-full items-center justify-center py-2 transition-colors hover:bg-white/10"
          style={{
            color: "rgba(232,240,235,0.65)",
            borderBottom: "1px solid var(--sidebar-border)",
          }}
          title="Expandir menu"
          aria-label="Expandir menu"
        >
          <ChevronLeft size={14} style={{ transform: "rotate(180deg)" }} />
        </button>
      )}

      <nav
        aria-label="Menu principal"
        className="flex-1 py-3 flex flex-col gap-0.5 overflow-y-auto overflow-x-hidden"
        style={{ padding: recolhido ? "12px 0" : "16px 12px" }}
      >
        {navItems.map((item, i) => {
          if (item.permissao && !pode(userProfile, item.permissao)) return null;
          const isActive = !showPerfil && activeNav === i;
          // Telas são links de verdade (abrem em nova aba com o botão do meio); Importar Dados,
          // que não tem endereço, é um botão que abre o modal.
          const estilo = {
            gap: recolhido ? "0" : "12px",
            padding: recolhido ? "10px 0" : "10px 12px",
            justifyContent: recolhido ? "center" : "flex-start",
            background: isActive ? "var(--sidebar-accent)" : "transparent",
            color: isActive ? "var(--sidebar-foreground)" : "rgba(232,240,235,0.65)",
          };
          const comuns = {
            title: recolhido ? item.label : undefined,
            "aria-label": recolhido ? item.label : undefined,
            className: "flex items-center rounded-lg text-left w-full transition-colors duration-150 relative group",
            style: estilo,
            onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
              if (!isActive) {
                e.currentTarget.style.background = "rgba(255,255,255,0.07)";
                e.currentTarget.style.color = "var(--sidebar-foreground)";
              }
            },
            onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
              if (!isActive) {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "rgba(232,240,235,0.65)";
              }
            },
          };
          const conteudo = (
            <>
              <item.icon size={17} className="shrink-0" />
              {!recolhido && (
                <span className="text-sm font-medium leading-tight truncate">{item.label}</span>
              )}
            </>
          );
          return item.rota ? (
            <Link key={i} to={item.rota} aria-current={isActive ? "page" : undefined} onClick={onCloseMobile} {...comuns}>
              {conteudo}
            </Link>
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => {
                setImportarOpen(true);
                onCloseMobile?.();
              }}
              {...comuns}
            >
              {conteudo}
            </button>
          );
        })}
      </nav>

      {userProfile && (() => {
        const initials = userProfile.name
          .split(" ")
          .filter(Boolean)
          .map((n) => n[0].toUpperCase())
          .slice(0, 2)
          .join("");

        const roleShort = (() => {
          if (userProfile.role === "Professor") {
            const first = userProfile.disciplines?.[0];
            return first
              ? `Prof. — ${first.length > 16 ? first.slice(0, 14) + "…" : first}`
              : "Professor";
          }
          if (userProfile.role === "Coordenador de Curso") return "Coordenador de Curso";
          if (userProfile.role === "Equipe Pedagógica/NAE") return "Equipe Pedagógica";
          return userProfile.role;
        })();

        const displayName = userProfile.name.split(" ").slice(0, 2).join(" ");

        return (
          <div
            className="border-t shrink-0"
            style={{
              borderColor: "var(--sidebar-border)",
              background: showPerfil ? "rgba(255,255,255,0.08)" : "transparent",
            }}
          >
            <div
              className="flex items-center"
              style={{
                padding: recolhido ? "10px 6px" : "10px 12px",
                flexDirection: recolhido ? "column" : "row",
                gap: "8px",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  navigate(ROTA.perfil);
                  onCloseMobile?.();
                }}
                className="flex items-center flex-1 min-w-0 rounded-lg p-1.5 text-left transition-colors hover:bg-white/10"
                style={{
                  gap: recolhido ? "0" : "10px",
                  justifyContent: recolhido ? "center" : "flex-start",
                }}
                title={
                  recolhido
                    ? `${userProfile.name} — ${roleShort}`
                    : "Meu Perfil"
                }
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                  style={{
                    background: "var(--sidebar-primary)",
                    color: "white",
                  }}
                >
                  {initials}
                </div>
                {!recolhido && (
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-xs font-semibold truncate leading-tight"
                      style={{ color: "var(--sidebar-foreground)" }}
                    >
                      {displayName}
                    </p>
                    <p
                      className="text-xs truncate leading-tight mt-0.5"
                      style={{ color: "rgba(232,240,235,0.55)" }}
                    >
                      {roleShort}
                    </p>
                  </div>
                )}
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile?.();
                    onLogout();
                  }}
                  title="Sair da conta"
                  aria-label="Sair da conta"
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors hover:bg-red-500/20 hover:text-red-200"
                  style={{ color: "rgba(232,240,235,0.7)" }}
                >
                  <LogOut size={15} />
                </button>
              )}
            </div>
          </div>
        );
      })()}
      </aside>
    </>
  );
}