import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Users, X, CheckCircle2, Circle } from "lucide-react";
import type { Conselho, ConselhoMode, ReuniaoBrief, ReuniaoRealizada } from "../types/conselho";
import {
  conselhosService,
  fetchConselhoRefs,
  formatData,
  formatHora,
  toReuniaoAberta,
  toReuniaoRealizada,
  type ConselhoRefs,
} from "../services/conselhoService";
import { getSessionSiape } from "../services/authService";
import { normalizar } from "../utils/busca";
import { CriarConselho } from "../components/Conselho/Modals/CriarConselho";
import { AgendarConselho } from "../components/Conselho/Modals/AgendarConselho";
import type { localParaPayload } from "../utils/localConselho";

type LocalPayload = ReturnType<typeof localParaPayload>;
import { ModalAssinarAta } from "../components/Conselho/Modals/ModalAssinarAta";

import { ListaHeader } from "../components/Conselho/Lista/ListaHeader";
import { ListaFiltros } from "../components/Conselho/Lista/ListaFiltros";
import { ListaAbas } from "../components/Conselho/Lista/ListaAbas";
import { ListaAtivos } from "../components/Conselho/Lista/ListaAtivos";
import { ListaHistorico } from "../components/Conselho/Lista/ListaHistorico";
import { StatusBanner } from "../components/ui/StatusBanner";

import { useDialogo } from "../hooks/useDialogo";
interface PropsConselhosLista {
  onEnterConselho: (tipo: ConselhoMode, conselhoId: number) => void;
  // conselhos.gerenciar: criar, agendar e iniciar conselhos.
  podeGerenciar: boolean;
  // conselhos.ver_todos: sem ela, a API devolve só os conselhos a que o usuário está vinculado.
  veTodos: boolean;
  selectedPeriod?: string;
}

const semRefs: ConselhoRefs = { turmas: [], cursos: [], servidores: [], periodos: [], pedagogicos: [] };


export default function ConselhosLista({
  onEnterConselho,
  podeGerenciar,
  veTodos,
  selectedPeriod,
}: PropsConselhosLista) {
  const [activeTab, setActiveTab] = useState<"abertas" | "historico">("abertas");
  const [search, setSearch] = useState("");
  const [filterCurso, setFilterCurso] = useState("");
  const [filterEtapa, setFilterEtapa] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [agendarFinalFor, setAgendarFinalFor] = useState<Conselho | null>(null);
  const [assinarAtaFor, setAssinarAtaFor] = useState<ReuniaoRealizada | null>(null);
  const [detalheConselho, setDetalheConselho] = useState<Conselho | null>(null);
  const dialogoRef = useDialogo(() => setDetalheConselho(null));

  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [refs, setRefs] = useState<ConselhoRefs>(semRefs);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [lista, referencias] = await Promise.all([
        conselhosService.getAll(),
        fetchConselhoRefs(),
      ]);
      setConselhos(lista);
      setRefs(referencias);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar os conselhos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCriar = async (dados: {
    nome: string;
    turmaIds: number[];
    servidorIds: number[];
    local: LocalPayload | null;
    tipo: 1 | 2 | 3;
    dataRealizacao?: string;
  }) => {
    const agendado = Boolean(dados.dataRealizacao);
    const novo = await conselhosService.create({
      nome: dados.nome,
      tipo: dados.tipo,
      status: agendado ? "agendado" : "em_andamento",
      // Final iniciado agora: a data de realização é o momento da criação.
      dataRealizacao: dados.dataRealizacao ?? (dados.tipo === 2 ? new Date().toISOString() : null),
      ...(dados.local ?? {}),
      turmaIds: dados.turmaIds,
      servidores: dados.servidorIds.map((usuarioId) => ({ usuarioId })),
    });
    // Agendado volta para a lista; criado em andamento já abre o conselho.
    if (agendado) {
      await load();
      return;
    }
    const mode: ConselhoMode =
      dados.tipo === 3 ? "pre_conselho" : dados.tipo === 2 ? "final" : "intermediario";
    onEnterConselho(mode, novo.id);
  };

  // "Iniciar Conselho" de um intermediário ou final agendado passa a realização para em andamento.
  const handleEnter = async (tipo: ConselhoMode, conselhoId: number) => {
    const conselho = conselhos.find((c) => c.id === conselhoId);
    if ((tipo === "final" || tipo === "intermediario") && conselho?.status === "agendado") {
      try {
        await conselhosService.update(conselhoId, { status: "em_andamento" });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao iniciar o conselho.");
        return;
      }
    }
    onEnterConselho(tipo, conselhoId);
  };

  const handleAgendarFinal = async (dados: {
    origemId: number;
    nome: string;
    turmaIds: number[];
    servidorIds: number[];
    dataRealizacao: string;
    local: LocalPayload;
  }) => {
    await conselhosService.create({
      nome: dados.nome,
      tipo: 2,
      status: "agendado",
      ...dados.local,
      conselhoOrigemId: dados.origemId,
      dataRealizacao: dados.dataRealizacao,
      turmaIds: dados.turmaIds,
      servidores: dados.servidorIds.map((usuarioId) => ({ usuarioId })),
    });
    await load();
  };

  const turmasPorId = useMemo(() => new Map(refs.turmas.map((t) => [t.id, t])), [refs.turmas]);

  const periodoSelecionadoId = useMemo(() => {
    if (!selectedPeriod) return null;
    return refs.periodos.find((p) => `${p.ano}.${p.semestre}` === selectedPeriod)?.id ?? null;
  }, [refs.periodos, selectedPeriod]);

  // Filtra os conselhos pelo período letivo selecionado no cabeçalho.
  const conselhosDoPeriodo = useMemo(() => {
    if (periodoSelecionadoId === null) return conselhos;
    return conselhos.filter(
      (c) =>
        c.turmaIds.length === 0 ||
        c.turmaIds.some((tid) => turmasPorId.get(tid)?.periodo_id === periodoSelecionadoId)
    );
  }, [conselhos, periodoSelecionadoId, turmasPorId]);

  // Um intermediário que já originou um conselho final deixa de aparecer como aberto.
  const origemIds = useMemo(
    () =>
      new Set(
        conselhosDoPeriodo.flatMap((c) => (c.conselho_origem_id !== null ? [c.conselho_origem_id] : []))
      ),
    [conselhosDoPeriodo]
  );

  // Conselhos visíveis em cada aba, antes dos filtros (base dos contadores das abas).
  const conselhosAbertos = useMemo(
    () =>
      conselhosDoPeriodo.filter(
        (c) => c.status !== "encerrado" && !(c.tipo === 1 && origemIds.has(c.id))
      ),
    [conselhosDoPeriodo, origemIds]
  );
  const conselhosRealizados = useMemo(
    () => conselhosDoPeriodo.filter((c) => c.status === "encerrado"),
    [conselhosDoPeriodo]
  );

  // Cursos das turmas que têm conselho, para as opções do filtro.
  const cursosOpcoes = useMemo(() => {
    const cursoIds = new Set(
      conselhos.flatMap((c) => c.turmaIds.map((id) => turmasPorId.get(id)?.curso_id))
    );
    return refs.cursos
      .filter((c) => cursoIds.has(c.id) || c.nome === filterCurso)
      .map((c) => c.nome)
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [conselhos, refs.cursos, turmasPorId, filterCurso]);

  const busca = normalizar(search);
  const cursoId = refs.cursos.find((c) => c.nome === filterCurso)?.id;

  const matchesFilter = (c: Conselho) => {
    const turmas = c.turmaIds.map((id) => turmasPorId.get(id));
    if (
      busca &&
      !normalizar(c.nome).includes(busca) &&
      !turmas.some((t) => t && normalizar(t.nome).includes(busca))
    )
      return false;
    if (filterCurso && !turmas.some((t) => t?.curso_id === cursoId)) return false;
    const etapaNome = c.tipo === 3 ? "Pré-Conselho" : c.tipo === 1 ? "Intermediário" : "Final";
    if (filterEtapa && etapaNome !== filterEtapa) return false;
    return true;
  };

  const filteredAbertas = conselhosAbertos
    .filter(matchesFilter)
    .map((c) => toReuniaoAberta(c, refs));

  const filteredPreConselhos = filteredAbertas.filter((r) => r.etapa === "Pré-Conselho");

  const filteredInter = filteredAbertas.filter((r) => r.etapa === "Intermediário");

  const filteredFinais = filteredAbertas.filter((r) => r.etapa === "Final");

  const usuarioLogadoId = useMemo(() => {
    const siape = getSessionSiape();
    if (!siape) return null;
    return refs.servidores.find((s) => s.siape === siape)?.id ?? null;
  }, [refs.servidores]);

  // Somente o coordenador do curso pode criar conselho intermediário e agendar o conselho final.
  const cursosCoordenadosIds = useMemo(
    () =>
      new Set(
        usuarioLogadoId !== null
          ? refs.cursos.filter((c) => c.coordenador_id === usuarioLogadoId).map((c) => c.id)
          : []
      ),
    [refs.cursos, usuarioLogadoId]
  );
  const podeCriarOuAgendar = podeGerenciar && cursosCoordenadosIds.size > 0;

  const filteredHistorico = conselhosRealizados
    .filter(matchesFilter)
    .map((c) => toReuniaoRealizada(c, usuarioLogadoId));

  const handleOpenAgendar = (reuniao: ReuniaoBrief) =>
    setAgendarFinalFor(conselhos.find((c) => c.id === reuniao.id) ?? null);

  return (
    <div
      className="flex flex-col h-full bg-background overflow-x-hidden"
      style={{ width: "100%" }}
    >
      {/* Page Header */}
      <ListaHeader
        onOpenCriarConselho={podeCriarOuAgendar ? () => setDrawerOpen(true) : undefined}
        periodo={selectedPeriod}
      />

      {error && <StatusBanner variant="error" message={error} onClose={() => setError("")} />}
      {!veTodos && (
        <StatusBanner
          variant="info"
          message="Você vê apenas os conselhos em que foi convocado ou cujas turmas são do curso que coordena."
        />
      )}

      {/* Filter Toolbar */}
      <ListaFiltros
        search={search}
        onSearchChange={setSearch}
        filterCurso={filterCurso}
        onFilterCursoChange={setFilterCurso}
        filterEtapa={filterEtapa}
        onFilterEtapaChange={setFilterEtapa}
        cursos={cursosOpcoes}
        onClearFilters={() => {
          setSearch("");
          setFilterCurso("");
          setFilterEtapa("");
        }}
      />

      {/* Tabs Header */}
      <ListaAbas
        activeTab={activeTab}
        onTabChange={setActiveTab}
        countAbertas={conselhosAbertos.length}
        countHistorico={conselhosRealizados.length}
      />

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-16">
            Carregando conselhos...
          </p>
        ) : (
          <>
            {/* Tab A: Conselhos Abertos */}
            {activeTab === "abertas" && (
              <ListaAtivos
                filterEtapa={filterEtapa}
                filteredPreConselhos={filteredPreConselhos}
                filteredInter={filteredInter}
                filteredFinais={filteredFinais}
                onAgendarFinal={podeCriarOuAgendar ? handleOpenAgendar : undefined}
                podeIniciar={podeGerenciar}
                onEnterConselho={handleEnter}
                onVerDetalhes={(id) =>
                  setDetalheConselho(conselhos.find((c) => c.id === id) ?? null)
                }
              />
            )}

            {/* Tab B: Histórico */}
            {activeTab === "historico" && (
              <ListaHistorico
                filteredHistorico={filteredHistorico}
                origemIdsComFinal={origemIds}
                onAgendarFinal={
                  podeCriarOuAgendar
                    ? (id) => setAgendarFinalFor(conselhos.find((c) => c.id === id) ?? null)
                    : undefined
                }
                onAbrirAssinaturas={(reuniao) => setAssinarAtaFor(reuniao)}
                onAbrirPreConselho={(id) => onEnterConselho("pre_conselho", id)}
              />
            )}
          </>
        )}
      </div>

      {/* Modais */}
      <CriarConselho
        isOpen={drawerOpen}
        refs={refs}
        cursosCoordenadosIds={cursosCoordenadosIds}
        onClose={() => setDrawerOpen(false)}
        onConfirm={handleCriar}
      />

      <AgendarConselho
        agendarFinalFor={agendarFinalFor}
        refs={refs}
        cursosCoordenadosIds={cursosCoordenadosIds}
        onClose={() => setAgendarFinalFor(null)}
        onConfirm={handleAgendarFinal}
      />

      {assinarAtaFor && (
        <ModalAssinarAta
          key={assinarAtaFor.id}
          reuniao={assinarAtaFor}
          onClose={() => setAssinarAtaFor(null)}
          onAssinado={load}
        />
      )}

      {detalheConselho && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDetalheConselho(null)}
        >
          <div
            className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
            ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby="modal-detalhe-conselho-titulo" onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">
                  Conselho {detalheConselho.tipo === 1 ? "Intermediário" : "Final"} ·{" "}
                  {detalheConselho.status === "em_andamento" ? "Em andamento" : "Agendado"}
                </p>
                <h3 id="modal-detalhe-conselho-titulo" className="text-base font-bold text-foreground mt-0.5">
                  {detalheConselho.nome}
                </h3>
              </div>
              <button aria-label="Fechar"
                type="button"
                onClick={() => setDetalheConselho(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Calendar size={12} />
                  {detalheConselho.data_realizacao
                    ? `${formatData(detalheConselho.data_realizacao)} às ${formatHora(detalheConselho.data_realizacao)}`
                    : `Criado em ${formatData(detalheConselho.data_criacao)}`}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users size={12} />
                  {detalheConselho.servidores.length} servidor(es) convocado(s)
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                  Turmas vinculadas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {detalheConselho.turmaIds.map((tid) => (
                    <span
                      key={tid}
                      className="text-xs bg-[#f0f2f5] text-foreground px-2.5 py-1 rounded-md font-medium"
                    >
                      {turmasPorId.get(tid)?.nome ?? `Turma ${tid}`}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                  Servidores convocados
                </p>
                <div className="rounded-xl border border-border divide-y divide-border">
                  {detalheConselho.servidores.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-muted-foreground">
                      Nenhum servidor convocado.
                    </p>
                  ) : (
                    detalheConselho.servidores.map((s) => {
                      const servidor = refs.servidores.find((u) => u.id === s.usuarioId);
                      return (
                        <div
                          key={s.usuarioId}
                          className="px-4 py-2.5 flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-foreground">
                            {servidor?.nome ?? `Servidor ${s.usuarioId}`}
                          </span>
                          <span className="flex items-center gap-1 text-muted-foreground">
                            {s.presente === true ? (
                              <>
                                <CheckCircle2 size={12} className="text-emerald-600" />
                                <span className="text-emerald-700 font-semibold">Presente</span>
                              </>
                            ) : s.presente === false ? (
                              <>
                                <Circle size={12} className="text-red-400" />
                                <span className="text-red-600 font-semibold">Ausente</span>
                              </>
                            ) : (
                              <span>A confirmar</span>
                            )}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
            <div className="px-6 py-3.5 border-t border-border bg-[#fafbfc] flex justify-end">
              <button
                type="button"
                onClick={() => setDetalheConselho(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-border text-foreground hover:bg-muted transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
