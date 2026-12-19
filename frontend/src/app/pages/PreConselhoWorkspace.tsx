import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRightCircle,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  GraduationCap,
  Link2,
  Lock,
  RefreshCw,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Users,
} from "lucide-react";
import type { Conselho, ConselhoMode } from "../types/conselho";
import {
  conselhosService,
  fetchConselhoRefs,
  type ConselhoRefs,
} from "../services/conselhoService";
import { getSessionSiape } from "../services/authService";
import {
  montarUrlPublicaPreConselho,
  preConselhoService,
  type DadosPreConselho,
} from "../services/preConselhoService";
import { CustomSelect } from "../components/ui/CustomSelect";
import { StatusBanner } from "../components/ui/StatusBanner";
import { showAlert, showConfirm } from "../components/ui/DialogProvider";
import PreConselhoPainelAnalitico from "../components/Conselho/Abas/PreConselhoPainelAnalitico";
import {
  CriarConselho,
  type CriarConselhoInitialValues,
} from "../components/Conselho/Modals/CriarConselho";
import type { localParaPayload } from "../utils/localConselho";

const semRefs: ConselhoRefs = { turmas: [], cursos: [], servidores: [], periodos: [], pedagogicos: [] };

interface PreConselhoWorkspaceProps {
  conselhoId: number;
  onBack: () => void;
  podeGerenciar: boolean;
  onAbrirConselho: (mode: ConselhoMode, id: number) => void;
}

type PreConselhoTab = 0 | 1 | 2;

export default function PreConselhoWorkspace({
  conselhoId,
  onBack,
  podeGerenciar,
  onAbrirConselho,
}: PreConselhoWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<PreConselhoTab>(0);
  const [conselho, setConselho] = useState<Conselho | null>(null);
  const [refs, setRefs] = useState<ConselhoRefs>(semRefs);
  const [outrosConselhos, setOutrosConselhos] = useState<Conselho[]>([]);
  const [dados, setDados] = useState<DadosPreConselho | null>(null);
  const [destinoTransferencia, setDestinoTransferencia] = useState("");
  const [criarDestinoTipo, setCriarDestinoTipo] = useState<1 | 2 | null>(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [todos, resumo, referencias] = await Promise.all([
        conselhosService.getAll(),
        preConselhoService.obterResumo(conselhoId),
        fetchConselhoRefs(),
      ]);
      const atual = todos.find((c) => c.id === conselhoId) ?? null;
      setConselho(atual);
      setRefs(referencias);
      setOutrosConselhos(
        todos.filter(
          (c) =>
            c.id !== conselhoId &&
            (c.tipo === 1 || c.tipo === 2) &&
            c.status !== "encerrado" &&
            atual &&
            c.turmaIds.some((tid) => atual.turmaIds.includes(tid))
        )
      );
      setDados(resumo);
      setErro("");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível carregar o Pré-Conselho.");
    } finally {
      setLoading(false);
    }
  }, [conselhoId]);

  const cursosCoordenadosIds = useMemo(() => {
    const siape = getSessionSiape();
    const usuarioAtual = refs.servidores.find((s) => s.siape === siape);
    if (!usuarioAtual) return new Set<number>();
    return new Set(refs.cursos.filter((c) => c.coordenador_id === usuarioAtual.id).map((c) => c.id));
  }, [refs]);

  const criarInitialValues: CriarConselhoInitialValues | null = useMemo(() => {
    if (!conselho || !criarDestinoTipo) return null;
    const rotulo = criarDestinoTipo === 1 ? "Intermediário" : "Final";
    const baseNome = conselho.nome.replace(/Pré-Conselho/i, `Conselho ${rotulo}`);
    const nomeSugerido = baseNome === conselho.nome ? `Conselho ${rotulo} — ${conselho.nome}` : baseNome;
    return {
      tipo: criarDestinoTipo,
      nome: nomeSugerido,
      turmaIds: conselho.turmaIds,
      servidorIds: conselho.servidores.map((s) => s.usuarioId),
      origemLabel: conselho.nome,
    };
  }, [conselho, criarDestinoTipo]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const urlPublica = dados?.link.token ? montarUrlPublicaPreConselho(dados.link.token) : "";
  const encerrado = conselho?.status === "encerrado";
  const totalRespostas = dados?.geral.totalRespostas ?? 0;
  const totalTurmas = dados?.porTurma.length ?? 0;

  const copiarLink = async () => {
    if (!urlPublica) return;
    try {
      await navigator.clipboard.writeText(urlPublica);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      await showAlert({
        title: "Copiar link",
        message: `Copie o link abaixo:\n${urlPublica}`,
        variant: "info",
      });
    }
  };

  const handleBaixarPdf = async () => {
    setGerandoPdf(true);
    setErro("");
    try {
      await preConselhoService.baixarPdf(conselhoId);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao gerar o PDF do Pré-Conselho.");
    } finally {
      setGerandoPdf(false);
    }
  };

  const handleToggleAtivo = async () => {
    if (!dados || encerrado) return;
    setSalvando(true);
    setErro("");
    try {
      const novoLink = await preConselhoService.alterarLinkAtivo(conselhoId, !dados.link.ativo);
      setDados((prev) => (prev ? { ...prev, link: novoLink } : prev));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao atualizar status do formulário.");
    } finally {
      setSalvando(false);
    }
  };

  const handleEncerrar = async () => {
    if (!conselho || encerrado) return;
    const ok = await showConfirm({
      title: "Encerrar Pré-Conselho",
      message:
        "Ao encerrar, o link público deixará de aceitar novas respostas dos estudantes. Você ainda poderá consultar os resultados, emitir o relatório em PDF e transferir os dados para o Conselho Intermediário ou Final.",
      variant: "warning",
      confirmLabel: "Encerrar Pré-Conselho",
      cancelLabel: "Cancelar",
    });
    if (!ok) return;
    setSalvando(true);
    setErro("");
    try {
      await conselhosService.update(conselhoId, { status: "encerrado" });
      await carregar();
      setAviso("Pré-Conselho encerrado e formulário público fechado.");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao encerrar o Pré-Conselho.");
    } finally {
      setSalvando(false);
    }
  };

  const handleConfirmarCriacaoConselho = async (payload: {
    nome: string;
    turmaIds: number[];
    servidorIds: number[];
    local: ReturnType<typeof localParaPayload> | null;
    tipo: 1 | 2 | 3;
    dataRealizacao?: string;
  }) => {
    if (!conselho) return;
    const agendado = Boolean(payload.dataRealizacao);
    const novo = await conselhosService.create({
      nome: payload.nome,
      tipo: payload.tipo,
      status: agendado ? "agendado" : "em_andamento",
      conselhoOrigemId: conselho.id,
      dataRealizacao: payload.dataRealizacao ?? (payload.tipo === 2 ? new Date().toISOString() : null),
      ...(payload.local ?? {}),
      turmaIds: payload.turmaIds,
      servidores: payload.servidorIds.map((usuarioId) => ({ usuarioId })),
    });
    setCriarDestinoTipo(null);
    if (agendado) {
      setAviso(`Conselho "${novo.nome}" agendado com sucesso e preenchido com os dados do Pré-Conselho!`);
      await carregar();
    } else {
      onAbrirConselho(payload.tipo === 1 ? "intermediario" : "final", novo.id);
    }
  };

  const handleTransferirExistente = async () => {
    if (!destinoTransferencia) return;
    setSalvando(true);
    setErro("");
    setAviso("");
    try {
      const res = await preConselhoService.transferirParaConselho(conselhoId, Number(destinoTransferencia));
      setAviso(
        res.turmasTransferidas > 0
          ? `Dados transferidos com sucesso para ${res.turmasTransferidas} turma(s) do conselho selecionado!`
          : "Nenhuma turma em comum com respostas para transferir."
      );
      setDestinoTransferencia("");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao transferir dados.");
    } finally {
      setSalvando(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <p className="text-sm text-muted-foreground">Carregando Pré-Conselho...</p>
      </div>
    );
  }

  const tabs: {
    id: PreConselhoTab;
    label: string;
    icon: typeof BarChart3;
    displayNum: number;
    badge?: string;
  }[] = [
    {
      id: 0,
      label: "Resultados e Gráficos",
      icon: BarChart3,
      displayNum: 1,
      badge: `${totalRespostas}`,
    },
    {
      id: 1,
      label: "Formulário Público",
      icon: Link2,
      displayNum: 2,
      badge: encerrado ? "Encerrado" : dados?.link.ativo ? "Aberto" : "Pausado",
    },
    ...(podeGerenciar
      ? [
          {
            id: 2 as const,
            label: "Transferir para Conselho",
            icon: ArrowRightCircle,
            displayNum: 3,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      {/* ── Top Header Bar (Branca, padronizada com ConselhoHeader) ─────────── */}
      <div className="shrink-0 px-6 py-3 border-b border-border bg-card">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-semibold transition-colors hover:opacity-80 group"
            style={{ color: "var(--primary)" }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="group-hover:-translate-x-0.5 transition-transform"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Sair para Central de Conselhos
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={carregar}
              disabled={salvando || gerandoPdf}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border border-border text-foreground hover:bg-muted transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw size={14} />
              Atualizar
            </button>

            <button
              type="button"
              onClick={handleBaixarPdf}
              disabled={gerandoPdf}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all hover:bg-[#e8f0eb] active:scale-[0.98] disabled:opacity-50"
              style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
            >
              <FileDown size={14} />
              {gerandoPdf ? "Gerando PDF..." : "Emitir Relatório (PDF)"}
            </button>

            {podeGerenciar && !encerrado && (
              <button
                type="button"
                onClick={handleEncerrar}
                disabled={salvando}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                style={{ background: "var(--primary)" }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Encerrar Pré-Conselho
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Header Bar (Fundo verde institucional + Abas numeradas) ───── */}
      <div
        className="shrink-0 px-6 pt-5 pb-0 text-white"
        style={{
          background: "var(--primary)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
        }}
      >
        <div className="pb-4">
          <h1 className="text-xl font-bold text-white leading-snug mb-2">
            {conselho?.nome ?? "Pré-Conselho de Classe"}
          </h1>
          <div className="flex items-center gap-5 flex-wrap">
            <span className="flex items-center gap-1.5 text-xs text-white/90 font-medium">
              <ShieldCheck size={13} className="shrink-0 text-white/75" />
              Pré-Conselho · Respostas 100% Anônimas
            </span>
            <span className="flex items-center gap-1.5 text-xs text-white/85">
              <Users size={13} className="shrink-0 text-white/70" />
              {totalRespostas} resposta(s) recebida(s)
            </span>
            <span className="flex items-center gap-1.5 text-xs text-white/85">
              <GraduationCap size={13} className="shrink-0 text-white/70" />
              {totalTurmas} turma(s) vinculada(s)
            </span>
            {encerrado ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/20 text-white">
                <Lock size={11} /> Coleta Encerrada
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/20 text-white">
                {dados?.link.ativo ? "Formulário Aberto" : "Formulário Pausado"}
              </span>
            )}
          </div>
        </div>

        {/* Sub-header Tab Navigation */}
        <nav className="flex items-end gap-1 -mb-px overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold transition-all duration-150 rounded-t-lg border-t border-x border-b-0 mr-1 group shrink-0"
                style={{
                  background: active ? "var(--background)" : "transparent",
                  color: active ? "var(--primary)" : "rgba(255, 255, 255, 0.9)",
                  borderColor: "transparent",
                  fontWeight: active ? 700 : 500,
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.color = "#ffffff";
                    (e.currentTarget as HTMLElement).style.background =
                      "rgba(255, 255, 255, 0.15)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.color =
                      "rgba(255, 255, 255, 0.9)";
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                  }
                }}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors"
                  style={{
                    background: active ? "var(--primary)" : "rgba(255, 255, 255, 0.25)",
                    color: "white",
                  }}
                >
                  {tab.displayNum}
                </span>
                <Icon size={15} className="shrink-0" />
                <span className="whitespace-nowrap">{tab.label}</span>
                {tab.badge && (
                  <span
                    className="ml-1 text-xs font-semibold px-1.5 py-0.5 rounded-full"
                    style={{
                      background: active
                        ? "rgba(21, 98, 47, 0.12)"
                        : "rgba(255, 255, 255, 0.2)",
                      color: active ? "var(--primary)" : "white",
                    }}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {erro && <StatusBanner variant="error" message={erro} onClose={() => setErro("")} />}
      {aviso && <StatusBanner variant="success" message={aviso} onClose={() => setAviso("")} />}

      {/* ── Tab Content ─────────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* TAB 0: Resultados e Gráficos */}
          {activeTab === 0 && (
            <PreConselhoPainelAnalitico
              dados={dados}
              mensagemVazia="Acesse a aba Formulário Público para copiar o link e compartilhar com os estudantes. Conforme responderem, os indicadores, gráficos e relatos anônimos aparecerão automaticamente aqui."
            />
          )}

          {/* TAB 1: Formulário Público (Link Anônimo) */}
          {activeTab === 1 && (
            <div className="max-w-3xl space-y-5">
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link2 size={16} style={{ color: "var(--primary)" }} />
                      <h2 className="text-sm font-bold text-foreground">
                        Link Público do Formulário (Aba Externa para Estudantes)
                      </h2>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      Compartilhe este endereço com os estudantes das turmas vinculadas. Não exige login e nenhuma identificação pessoal, IP ou dispositivo é armazenado.
                    </p>
                  </div>
                  {podeGerenciar && !encerrado && dados && (
                    <button
                      type="button"
                      onClick={handleToggleAtivo}
                      disabled={salvando}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        dados.link.ativo
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                      }`}
                    >
                      {dados.link.ativo ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                      {dados.link.ativo ? "Aceitando respostas" : "Formulário pausado"}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    readOnly
                    value={urlPublica}
                    className="flex-1 min-w-60 px-3.5 py-2.5 text-xs font-mono rounded-xl border border-border bg-[#f7f8fa] text-foreground select-all"
                  />
                  <button
                    type="button"
                    onClick={copiarLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border-2 transition-colors hover:bg-[#e8f0eb]"
                    style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                  >
                    {copiado ? <Check size={14} /> : <Copy size={14} />}
                    {copiado ? "Copiado!" : "Copiar link"}
                  </button>
                  <a
                    href={urlPublica}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ background: "var(--primary)" }}
                  >
                    <ExternalLink size={14} />
                    Abrir formulário
                  </a>
                </div>

                {encerrado && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                    Este Pré-Conselho foi encerrado. O link público não aceita mais novas respostas, mas todos os resultados coletados continuam disponíveis para consulta, emissão em PDF e transferência.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Transferir para Conselho Intermediário ou Final */}
          {activeTab === 2 && podeGerenciar && (
            <div className="max-w-3xl space-y-5">
              <div className="bg-card rounded-2xl border border-border p-6 space-y-5 shadow-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <ArrowRightCircle size={16} style={{ color: "var(--primary)" }} />
                    <h2 className="text-sm font-bold text-foreground">
                      Transferir para Conselho Intermediário ou Final
                    </h2>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Todos os dados consolidados por turma (síntese completa com percentuais, pontos positivos, dificuldades, resolução de dúvidas, demandas de infraestrutura/atendimento e relatos anônimos) serão enviados automaticamente para as Demandas da Turma, além de disponibilizar a aba <strong>Pré-Conselho</strong> com gráficos dentro do conselho de destino.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCriarDestinoTipo(1)}
                    disabled={salvando || totalRespostas === 0}
                    className="px-4 py-3 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                    style={{ background: "var(--primary)" }}
                  >
                    + Criar Conselho Intermediário com estes dados
                  </button>
                  <button
                    type="button"
                    onClick={() => setCriarDestinoTipo(2)}
                    disabled={salvando || totalRespostas === 0}
                    className="px-4 py-3 rounded-xl text-xs font-semibold border-2 transition-colors hover:bg-[#e8f0eb] disabled:opacity-40"
                    style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                  >
                    + Criar Conselho Final com estes dados
                  </button>
                </div>

                {outrosConselhos.length > 0 && (
                  <div className="pt-4 border-t border-border space-y-2.5">
                    <p className="text-xs font-semibold text-foreground">
                      Ou transferir para um conselho aberto existente:
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <CustomSelect
                        value={destinoTransferencia}
                        onChange={setDestinoTransferencia}
                        placeholder="Selecione o Conselho Intermediário ou Final..."
                        className="flex-1 min-w-60"
                        triggerClassName="px-3 py-2 text-xs rounded-xl"
                        options={[
                          { value: "", label: "Selecione o Conselho de destino..." },
                          ...outrosConselhos.map((c) => ({
                            value: String(c.id),
                            label: `${c.nome} (${c.tipo === 1 ? "Intermediário" : "Final"})`,
                          })),
                        ]}
                      />
                      <button
                        type="button"
                        onClick={handleTransferirExistente}
                        disabled={!destinoTransferencia || salvando || totalRespostas === 0}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-40"
                        style={{ background: "var(--primary)" }}
                      >
                        Transferir dados
                      </button>
                    </div>
                  </div>
                )}

                {totalRespostas === 0 && (
                  <p className="text-xs text-muted-foreground italic">
                    Aguarde ao menos uma resposta anônima para habilitar a transferência para o Conselho Intermediário ou Final.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal completo de criação de Conselho Intermediário/Final com dados pré-preenchidos */}
      <CriarConselho
        isOpen={criarDestinoTipo !== null}
        refs={refs}
        cursosCoordenadosIds={cursosCoordenadosIds}
        initialValues={criarInitialValues}
        onClose={() => setCriarDestinoTipo(null)}
        onConfirm={handleConfirmarCriacaoConselho}
      />
    </div>
  );
}
