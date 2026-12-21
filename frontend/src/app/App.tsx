import { useState, useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router";

import Login from "./pages/Login";
import PaginaInicial from "./pages/PaginaInicial";
import PaginaNaoEncontrada from "./pages/PaginaNaoEncontrada";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Cadastros from "./pages/Cadastros";
import PerfisPermissoes from "./pages/PerfisPermissoes";
import { abreComoModal, navItems, telaInicial } from "./data/sideData";
import { ROTA, podeAbrirTela, rotaConselho, rotaDaTela, rotaInicial, telaDaRota, tipoConselhoDoSlug } from "./data/rotas";
import { pode } from "./utils/permissoes";
import { focarConteudo } from "./utils/foco";
import Atendimentos from "./pages/Atendimentos";
import AtendimentoSocial from "./pages/AtendimentoSocial";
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
import PainelAcessibilidade from "./components/Acessibilidade/PainelAcessibilidade";

import type { UserSession } from "./types/auth";
import type { StudentRisk } from "./types/dashboard";
import type { Permissao } from "./utils/permissoes";
import { fetchRiskStudents } from "./services/dashService";
import { fetchSessionUser, logoutUser } from "./services/authService";
import { SESSION_EXPIRED_EVENT } from "./services/session";

// Telas que mostram o seletor de período no cabeçalho.
const TELAS_COM_PERIODO = new Set<string>([ROTA.dashboard, ROTA.conselhos, ROTA.cadastros]);

// Base do app (vite.config `base`), sem a barra final, para o roteador.
const BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, "");

export default function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <DialogProvider>
        <Routes>
          {/* Formulário anônimo do Pré-Conselho, acessível sem login. */}
          <Route path={ROTA.preConselhoPublico} element={<PreConselhoPublicoRota />} />
          <Route path="*" element={<LinkAntigoPreConselho />} />
        </Routes>
        {/* Leitor de tela com voz e VLibras, em todas as telas. */}
        <PainelAcessibilidade />
      </DialogProvider>
    </BrowserRouter>
  );
}

function PreConselhoPublicoRota() {
  const { token = "" } = useParams();
  return <PreConselhoPublico token={token} />;
}

// Links de Pré-Conselho gerados antes das rotas (/?pre-conselho=<token>) continuam valendo.
function LinkAntigoPreConselho() {
  const token = new URLSearchParams(useLocation().search).get("pre-conselho")?.trim();
  if (token) return <Navigate to={`/pre-conselho/${encodeURIComponent(token)}`} replace />;
  return <AuthenticatedApp />;
}

// Para onde ir depois do login: a tela que a pessoa tentou abrir, se ela puder abri-la.
function destinoPosLogin(de: unknown, permissoes: string[]): string {
  if (typeof de === "string") {
    const tela = telaDaRota(de);
    if (tela && podeAbrirTela(tela, permissoes)) return de;
  }
  return rotaInicial(permissoes) ?? ROTA.manual;
}

function AuthenticatedApp() {
  const navigate = useNavigate();
  const location = useLocation();
  const tela = telaDaRota(location.pathname);

  const [authenticated, setAuthenticated] = useState(false);
  // Enquanto a sessão salva é verificada, não mostra nada: evita piscar a página inicial
  // ou o login para quem já está logado.
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [userProfile, setUserProfile] = useState<UserSession | null>(null);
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

  const permissoes = userProfile?.permissoes ?? [];
  const activeNav = tela?.nav ?? -1;

  // Título da aba do navegador conforme a tela (a página 404 define o próprio).
  const tituloTela = tela?.perfil
    ? "Meu perfil"
    : tela?.conselho
      ? "Conselho de Classe"
      : tela
        ? navItems[tela.nav]?.label
        : null;
  useEffect(() => {
    if (tituloTela) document.title = `${tituloTela} · SIGEP`;
  }, [tituloTela]);

  // A cada troca de página (não na primeira carga), o foco vai para o título da nova tela,
  // para o leitor de tela anunciar onde o usuário está.
  const primeiraRota = useRef(true);
  useEffect(() => {
    if (primeiraRota.current) {
      primeiraRota.current = false;
      return;
    }
    const quadro = requestAnimationFrame(focarConteudo);
    return () => cancelAnimationFrame(quadro);
  }, [location.pathname]);

  useEffect(() => {
    const loadUserProfile = async () => {
      try {
        const user = await fetchSessionUser();
        if (user) {
          setUserProfile(user);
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

  // O próximo login começa do zero: período ativo e sem filtros. Com a sessão expirada, o
  // login volta depois para a tela em que a pessoa estava.
  const sair = (sessaoExpirada: boolean) => {
    logoutUser();
    const de = window.location.pathname.slice(BASENAME.length) || "/";
    navigate(ROTA.login, { replace: true, state: sessaoExpirada ? { de } : undefined });
    setAuthenticated(false);
    setUserProfile(null);
    setImportarOpen(false);
    setNaeStudent(null);
    setSelectedPeriod("");
    setFilterCurso("");
    setFilterFase("");
    setFilterTurma("");
    setFilterDisciplina("");
  };
  const logout = () => sair(false);

  // Token expirado ou inválido (resposta 401 do backend): volta para o login.
  const sairRef = useRef(sair);
  useEffect(() => {
    sairRef.current = sair;
  });
  useEffect(() => {
    const aoExpirar = () => sairRef.current(true);
    window.addEventListener(SESSION_EXPIRED_EVENT, aoExpirar);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, aoExpirar);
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

  if (verificandoSessao) return null;

  const caminho = location.pathname.replace(/\/+$/, "") || "/";

  // ── Sem login: página inicial, login, ou login com volta para a tela pedida ──
  if (!authenticated) {
    if (caminho === ROTA.inicio) return <PaginaInicial onEntrar={() => navigate(ROTA.login)} />;
    if (caminho === ROTA.login) {
      return (
        <Login
          onVoltar={() => navigate(ROTA.inicio)}
          onLogin={(user) => {
            // O redirecionamento de /login (abaixo, já logado) leva à tela pedida antes do login.
            setUserProfile(user);
            setAuthenticated(true);
          }}
        />
      );
    }
    if (tela) return <Navigate to={ROTA.login} replace state={{ de: caminho }} />;
    return <PaginaNaoEncontrada />;
  }

  // ── Logado ──
  const inicial = rotaInicial(permissoes);
  if (caminho === ROTA.login) {
    return <Navigate to={destinoPosLogin((location.state as { de?: unknown } | null)?.de, permissoes)} replace />;
  }
  if (caminho === ROTA.inicio) return <Navigate to={inicial ?? ROTA.manual} replace />;
  // Tela que o perfil não pode abrir (link antigo, permissão retirada): vai para a inicial.
  if (tela && !podeAbrirTela(tela, permissoes)) {
    return <Navigate to={inicial ?? ROTA.manual} replace />;
  }

  const emWorkspace = Boolean(tela?.conselho);
  const podeTela = (permissao: Permissao) => pode(userProfile, permissao);

  return (
    <div
      className="flex h-screen w-full overflow-hidden bg-background"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <a
        href="#conteudo"
        onClick={(e) => {
          e.preventDefault();
          focarConteudo();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-white focus:text-[#15622f] focus:text-sm focus:font-semibold focus:shadow-lg focus:ring-2 focus:ring-[#15622f]"
      >
        Pular para o conteúdo
      </a>
      <Sidebar
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeNav={activeNav}
        emWorkspace={emWorkspace}
        showPerfil={Boolean(tela?.perfil)}
        setImportarOpen={setImportarOpen}
        userProfile={userProfile}
        onLogout={logout}
      />

      <div id="conteudo" className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          notifOpen={notifOpen}
          setNotifOpen={setNotifOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          selectedPeriod={selectedPeriod}
          setSelectedPeriod={setSelectedPeriod}
          setImportarOpen={setImportarOpen}
          onLogout={logout}
          permissoes={permissoes}
          showPeriodSelector={TELAS_COM_PERIODO.has(navItems[activeNav]?.rota ?? "")}
          hidden={Boolean(tela?.perfil) || emWorkspace}
        />

        {tela?.perfil && userProfile ? (
          <Profile profile={userProfile} onLogout={logout} />
        ) : (
          <main className="flex-1 overflow-auto relative">
            {/* O Dashboard fica montado (só escondido) para não recarregar ao voltar a ele. */}
            {podeTela("dashboard.ver") && (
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
                hidden={navItems[activeNav]?.rota !== ROTA.dashboard}
                loggedUser={userProfile}
                onVerTodosAlunos={() => {
                  if (filterCurso || filterFase || filterTurma || filterDisciplina) {
                    setFilterCurso("");
                    setFilterFase("");
                    setFilterTurma("");
                    setFilterDisciplina("");
                  } else if (podeTela("cadastros.ver")) {
                    navigate(ROTA.cadastros);
                  }
                }}
              />
            )}

            <Routes>
              <Route path={ROTA.dashboard} element={null} />

              <Route
                path={ROTA.conselhos}
                element={
                  <ConselhosLista
                    podeGerenciar={podeTela("conselhos.gerenciar")}
                    veTodos={podeTela("conselhos.ver_todos")}
                    selectedPeriod={selectedPeriod}
                    onEnterConselho={(tipo, id) => navigate(rotaConselho(tipo, id))}
                  />
                }
              />
              <Route
                path={`${ROTA.conselhos}/:tipo/:id`}
                element={
                  <ConselhoAberto
                    podeGerenciar={podeTela("conselhos.gerenciar")}
                    podeEncaminhar={podeTela("encaminhamentos.registrar")}
                    onImportar={podeTela("importacao.executar") ? () => setImportarOpen(true) : undefined}
                  />
                }
              />

              <Route
                path={ROTA.atendimentos}
                element={
                  <Atendimentos
                    initialStudent={naeStudent}
                    onClearInitialStudent={() => setNaeStudent(null)}
                    podeRegistrar={podeTela("atendimentos.registrar")}
                  />
                }
              />

              <Route path={ROTA.atendimentoSocial} element={<AtendimentoSocial />} />

              <Route
                path={ROTA.encaminhamentos}
                element={
                  <Encaminhamentos
                    podeRegistrar={podeTela("encaminhamentos.registrar")}
                    veTodos={podeTela("encaminhamentos.ver_todos")}
                  />
                }
              />

              <Route
                path={ROTA.cadastros}
                element={
                  <Cadastros
                    podeEditarCadastros={podeTela("cadastros.gerenciar")}
                    podeEditarUsuarios={podeTela("usuarios.gerenciar")}
                    podeVerTodosCursos={podeTela("alunos.ver_todos")}
                    selectedPeriod={selectedPeriod}
                  />
                }
              />

              <Route path={ROTA.logs} element={<Logs />} />

              <Route
                path={ROTA.permissoes}
                element={
                  <PerfisPermissoes
                    onSalvo={() => fetchSessionUser().then((u) => u && setUserProfile(u)).catch(() => {})}
                  />
                }
              />

              <Route
                path={ROTA.manual}
                element={
                  <ManualInterativo
                    userProfile={userProfile}
                    onNavigate={(destino) => {
                      if (destino === "perfil") navigate(ROTA.perfil);
                      else if (abreComoModal(destino)) setImportarOpen(true);
                      else navigate(rotaDaTela(destino));
                    }}
                  />
                }
              />

              <Route path="*" element={<PaginaNaoEncontrada embutida />} />
            </Routes>

            {importarOpen && podeTela("importacao.executar") && (
              <ImportarDados isOpen={importarOpen} onClose={() => setImportarOpen(false)} />
            )}

            {telaInicial(permissoes) === -1 && navItems[activeNav]?.rota !== ROTA.manual && (
              <div className="p-10 text-center text-sm text-muted-foreground">
                Seu perfil ainda não tem acesso a nenhuma tela. Procure a coordenação.
              </div>
            )}
          </main>
        )}
      </div>
    </div>
  );
}

// Conselho aberto (/conselhos/<tipo>/<id>): Pré-Conselho ou conselho intermediário/final.
function ConselhoAberto({
  podeGerenciar,
  podeEncaminhar,
  onImportar,
}: {
  podeGerenciar: boolean;
  podeEncaminhar: boolean;
  onImportar?: () => void;
}) {
  const navigate = useNavigate();
  const params = useParams();
  const tipo = tipoConselhoDoSlug(params.tipo);
  const id = Number(params.id);
  if (!tipo || !Number.isInteger(id) || id <= 0) return <PaginaNaoEncontrada embutida />;

  const voltar = () => navigate(ROTA.conselhos);
  if (tipo === "pre_conselho") {
    return (
      <PreConselhoWorkspace
        key={id}
        conselhoId={id}
        onBack={voltar}
        podeGerenciar={podeGerenciar}
        onAbrirConselho={(modo, novoId) => navigate(rotaConselho(modo, novoId))}
      />
    );
  }
  return (
    <ConselhoDeClasse
      key={`${tipo}-${id}`}
      conselhoId={id}
      onBack={voltar}
      mode={tipo}
      podeGerenciar={podeGerenciar}
      podeEncaminhar={podeEncaminhar}
      onImportar={onImportar}
    />
  );
}
