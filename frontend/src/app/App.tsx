import { useState, useEffect } from "react";

import Login from "./pages/Login";
import PaginaInicial from "./pages/PaginaInicial";
import PaginaNaoEncontrada from "./pages/PaginaNaoEncontrada";
import { enderecoValido } from "./utils/enderecos";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Cadastros from "./pages/Cadastros";
import PerfisPermissoes from "./pages/PerfisPermissoes";
import { telaInicial } from "./data/sideData";
import { pode } from "./utils/permissoes";
import Atendimentos from "./pages/Atendimentos";
import ConselhosLista from "./pages/ConselhosLista";
import ConselhoDeClasse from "./pages/ConselhoDeClasse";
import ImportarDados from "./pages/ImportarDados";
import Encaminhamentos from "./pages/Encaminhamentos";
import Logs from "./pages/Logs";
import ManualInterativo from "./pages/ManualInterativo";
import PreConselhoPublico from "./pages/PreConselhoPublico";
import PreConselhoWorkspace from "./pages/PreConselhoWorkspace";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import { DialogProvider } from "./components/ui/DialogProvider";

import type { UserSession } from "./types/auth";
import type { ConselhoMode } from "./types/conselho";
import type { StudentRisk } from "./types/dashboard";
import { fetchRiskStudents } from "./services/dashService";
import { fetchSessionUser, logoutUser } from "./services/authService";
import { SESSION_EXPIRED_EVENT } from "./services/session";

export default function App() {
  // O app tem uma só página; qualquer outro caminho é inválido.
  if (!enderecoValido(window.location.pathname)) return <PaginaNaoEncontrada />;

  // Link externo anônimo de Pré-Conselho (?pre-conselho=<token>) — acessível sem login.
  const preConselhoToken = new URLSearchParams(window.location.search).get("pre-conselho")?.trim() || null;
  if (preConselhoToken) {
    return (
      <DialogProvider>
        <PreConselhoPublico token={preConselhoToken} />
      </DialogProvider>
    );
  }
  return <AuthenticatedApp />;
}

// A página inicial é pública; o login fica em #login, para que o link possa ser aberto
// direto e o botão Voltar do navegador retorne à página inicial.
function useTelaLogin() {
  const [naTelaLogin, setNaTelaLogin] = useState(() => window.location.hash === "#login");
  useEffect(() => {
    const sincronizar = () => setNaTelaLogin(window.location.hash === "#login");
    window.addEventListener("hashchange", sincronizar);
    return () => window.removeEventListener("hashchange", sincronizar);
  }, []);
  const irParaLogin = () => {
    window.location.hash = "login";
  };
  const voltarAoInicio = () => {
    history.pushState(null, "", window.location.pathname + window.location.search);
    setNaTelaLogin(false);
  };
  return { naTelaLogin, irParaLogin, voltarAoInicio };
}

function AuthenticatedApp() {
  const { naTelaLogin, irParaLogin, voltarAoInicio } = useTelaLogin();
  const [authenticated, setAuthenticated] = useState(false);
  // Enquanto a sessão salva é verificada, não mostra nada: evita piscar a página inicial
  // para quem já está logado.
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [userProfile, setUserProfile] = useState<UserSession | null>(null);
  // const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState(0);
  const [conselhoMode, setConselhoMode] = useState<"list" | "workspace">("list");
  const [conselhoTipo, setConselhoTipo] = useState<ConselhoMode>("intermediario");
  const [conselhoId, setConselhoId] = useState<number | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [importarOpen, setImportarOpen] = useState(false);
  const [naeStudent, setNaeStudent] = useState<{ matricula: string; nome: string; turma: string } | null>(null);
  const [riskStudents, setRiskStudents] = useState<StudentRisk[]>([]);
  const [totalRiskStudents, setTotalRiskStudents] = useState(0);
  // Vazio até o Header carregar os períodos e selecionar o ativo.
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [filterCurso, setFilterCurso] = useState("");
  const [filterFase, setFilterFase] = useState("");
  const [filterTurma, setFilterTurma] = useState("");
  const [filterDisciplina, setFilterDisciplina] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [showPerfil, setShowPerfil] = useState(false);

  useEffect(() => {
    const loadUserProfile = async () => {
      try {
        const user = await fetchSessionUser();
        if (user) {
          setUserProfile(user);
          setActiveNav(Math.max(telaInicial(user.permissoes), 0));
          setAuthenticated(true);
        } else {
          setAuthenticated(false);
        }
      } catch (err) {
        console.error("Erro ao buscar perfil do usuário:", err);
        setUserProfile(null);
        setAuthenticated(false);
      } finally {
        setVerificandoSessao(false);
      }
    };

    loadUserProfile();
  }, []);

  // O próximo login começa do zero: Dashboard, período ativo e sem filtros.
  const logout = () => {
    logoutUser();
    irParaLogin(); // ao sair ou com a sessão expirada, volta direto para o login
    setAuthenticated(false);
    setUserProfile(null);
    setShowPerfil(false);
    setActiveNav(0);
    setConselhoMode("list");
    setConselhoId(null);
    setImportarOpen(false);
    setNaeStudent(null);
    setSelectedPeriod("");
    setFilterCurso("");
    setFilterFase("");
    setFilterTurma("");
    setFilterDisciplina("");
  };

  // Token expirado ou inválido (resposta 401 do backend): volta para o login.
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, logout);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, logout);
  }, []);

  // Painel de risco do período selecionado; com filtros, busca também o total do período
  // para o "Exibindo X de Y".
  useEffect(() => {
    if (!authenticated || !pode(userProfile, "dashboard.ver")) return;
    let mounted = true;
    const temFiltro = Boolean(filterCurso || filterFase || filterTurma || filterDisciplina);
    Promise.all([
      fetchRiskStudents({
        periodo: selectedPeriod,
        curso: filterCurso,
        fase: filterFase,
        turma: filterTurma,
        disciplina: filterDisciplina,
      }),
      temFiltro ? fetchRiskStudents({ periodo: selectedPeriod }) : null,
    ])
      .then(([filtrados, todos]) => {
        if (!mounted) return;
        setRiskStudents(filtrados);
        setTotalRiskStudents((todos ?? filtrados).length);
      })
      .catch((err) => console.error("Erro ao carregar o painel de risco:", err));
    return () => {
      mounted = false;
    };
  }, [authenticated, userProfile, selectedPeriod, filterCurso, filterFase, filterTurma, filterDisciplina]);

  if (!authenticated) {
    if (verificandoSessao) return null;
    if (!naTelaLogin) return <PaginaInicial onEntrar={irParaLogin} />;
    return (
      <DialogProvider>
        <Login
          onVoltar={voltarAoInicio}
          onLogin={(user) => {
            // Tira o #login da barra de endereço depois de entrar.
            history.replaceState(null, "", window.location.pathname + window.location.search);
            setUserProfile(user);
            setActiveNav(Math.max(telaInicial(user.permissoes), 0));
            setAuthenticated(true);
          }}
        />
      </DialogProvider>
    );
  }

  return (
    <DialogProvider>
    <div
      className="flex h-screen w-full overflow-hidden bg-background"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <Sidebar
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeNav={activeNav}
        setActiveNav={(nav) => {
          setActiveNav(nav);
          // Reseta para visualização em lista ao mudar de aba
          if (nav === 1) setConselhoMode("list");
        }}
        setImportarOpen={setImportarOpen}
        setConselhoMode={setConselhoMode}
        conselhoMode={conselhoMode}
        userProfile={userProfile}
        showPerfil={showPerfil}
        setShowPerfil={setShowPerfil}
        onLogout={logout}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          notifOpen={notifOpen}
          setNotifOpen={setNotifOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          selectedPeriod={selectedPeriod}
          setSelectedPeriod={setSelectedPeriod}
          setActiveNav={setActiveNav}
          setConselhoMode={setConselhoMode}
          setImportarOpen={setImportarOpen}
          setShowPerfil={setShowPerfil}
          onLogout={logout}
          permissoes={userProfile?.permissoes ?? []}
          showPeriodSelector={activeNav === 0 || activeNav === 1 || activeNav === 5}
          hidden={showPerfil || (activeNav === 1 && conselhoMode === "workspace")}
        />

        {showPerfil && userProfile ? (
          <Profile
            profile={userProfile}
            onLogout={logout}
          />
        ) : (
          <main className="flex-1 overflow-auto relative">
            {pode(userProfile, "dashboard.ver") && (
            <Dashboard
              selectedPeriod={selectedPeriod}
              filterCurso={filterCurso}
              setFilterCurso={setFilterCurso}
              filterFase={filterFase}
              setFilterFase={setFilterFase}
              filterTurma={filterTurma}
              setFilterTurma={setFilterTurma}
              filterDisciplina={filterDisciplina}
              setFilterDisciplina={setFilterDisciplina}
              filteredStudents={riskStudents}
              totalRiskStudents={totalRiskStudents}
              hidden={activeNav !== 0}
              loggedUser={userProfile}
              onVerTodosAlunos={() => {
                if (filterCurso || filterFase || filterTurma || filterDisciplina) {
                  setFilterCurso("");
                  setFilterFase("");
                  setFilterTurma("");
                  setFilterDisciplina("");
                } else if (pode(userProfile, "cadastros.ver")) {
                  setActiveNav(5);
                }
              }}
            />
            )}

            {activeNav === 1 && pode(userProfile, "conselhos.ver") && (
              conselhoMode === "list" ? (
                <ConselhosLista
                  podeGerenciar={pode(userProfile, "conselhos.gerenciar")}
                  veTodos={pode(userProfile, "conselhos.ver_todos")}
                  selectedPeriod={selectedPeriod}
                  onEnterConselho={(tipo, id) => { setConselhoTipo(tipo); setConselhoId(id); setConselhoMode("workspace"); }}
                />
              ) : (
                conselhoId !== null && (
                  conselhoTipo === "pre_conselho" ? (
                    <PreConselhoWorkspace
                      key={conselhoId}
                      conselhoId={conselhoId}
                      onBack={() => setConselhoMode("list")}
                      podeGerenciar={pode(userProfile, "conselhos.gerenciar")}
                      onAbrirConselho={(mode, id) => {
                        setConselhoTipo(mode);
                        setConselhoId(id);
                        setConselhoMode("workspace");
                      }}
                    />
                  ) : (
                    <ConselhoDeClasse
                      key={conselhoId}
                      conselhoId={conselhoId}
                      onBack={() => setConselhoMode("list")}
                      mode={conselhoTipo}
                      podeGerenciar={pode(userProfile, "conselhos.gerenciar")}
                      podeEncaminhar={pode(userProfile, "encaminhamentos.registrar")}
                      onImportar={
                        pode(userProfile, "importacao.executar")
                          ? () => setImportarOpen(true)
                          : undefined
                      }
                    />
                  )
                )
              )
            )}

            {activeNav === 2 && pode(userProfile, "atendimentos.ver") && (
              <Atendimentos
                initialStudent={naeStudent}
                onClearInitialStudent={() => setNaeStudent(null)}
                podeRegistrar={pode(userProfile, "atendimentos.registrar")}
              />
            )}

            {activeNav === 3 && pode(userProfile, "encaminhamentos.ver") && <Encaminhamentos podeRegistrar={pode(userProfile, "encaminhamentos.registrar")} veTodos={pode(userProfile, "encaminhamentos.ver_todos")} />}

            {(activeNav === 4 || importarOpen) && pode(userProfile, "importacao.executar") && (
              <ImportarDados
                isOpen={importarOpen || activeNav === 4}
                onClose={() => {
                  setImportarOpen(false);
                  if (activeNav === 4) setActiveNav(Math.max(telaInicial(userProfile?.permissoes ?? []), 0));
                }}
              />
            )}

            {activeNav === 5 && pode(userProfile, "cadastros.ver") && (
              <Cadastros
                podeEditarCadastros={pode(userProfile, "cadastros.gerenciar")}
                podeEditarUsuarios={pode(userProfile, "usuarios.gerenciar")}
                podeVerTodosCursos={pode(userProfile, "alunos.ver_todos")}
                selectedPeriod={selectedPeriod}
              />
            )}

            {activeNav === 6 && pode(userProfile, "auditoria.ver") && <Logs />}

            {activeNav === 7 && pode(userProfile, "permissoes.gerenciar") && <PerfisPermissoes
                onSalvo={() => fetchSessionUser().then((u) => u && setUserProfile(u)).catch(() => {})}
              />}

            {activeNav === 8 && (
              <ManualInterativo
                userProfile={userProfile}
                onNavigate={(destino) => {
                  if (destino === "perfil") {
                    setShowPerfil(true);
                  } else if (destino === 4) {
                    setImportarOpen(true);
                  } else {
                    setShowPerfil(false);
                    setActiveNav(destino);
                    if (destino !== 1) setConselhoMode("list");
                  }
                }}
              />
            )}

            {telaInicial(userProfile?.permissoes ?? []) === -1 && activeNav !== 8 && (
              <div className="p-10 text-center text-sm text-muted-foreground">
                Seu perfil ainda não tem acesso a nenhuma tela. Procure a coordenação.
              </div>
            )}
          </main>
        )}
      </div>
    </div>
    </DialogProvider>
  );
}