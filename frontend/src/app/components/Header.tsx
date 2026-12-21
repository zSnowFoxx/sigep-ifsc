import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { getCommandPalette } from "../data/headData";
import { fetchPeriodos } from "../services/headService";
import {
  fetchNotificacoes,
  marcarNotificacaoLida,
  marcarTodasNotificacoesLidas,
  type NotificacaoItem,
  type NotificacaoTipo,
} from "../services/notificacoesService";
import type { CommandItem, Periodo } from "../types/header";

import {
  Search,
  X,
  Bell,
  AlertTriangle,
  Clock,
  CheckCircle,
  Command,
  FileSignature,
  Send,
  CheckCheck,
  LogOut,
  Menu,
} from "lucide-react";
import { CustomSelect } from "./ui/CustomSelect";
import { Button } from "./ui/Button";
import { useNavigate } from "react-router";
import { ROTA } from "../data/rotas";

interface HeaderProps {
  notifOpen: boolean;
  setNotifOpen: (open: boolean) => void;
  onOpenMobileMenu?: () => void;
  selectedPeriod: string;
  setSelectedPeriod: (period: string) => void;
  setImportarOpen: (open: boolean) => void;
  onLogout?: () => void;
  permissoes: string[];
  showPeriodSelector?: boolean;
  hidden?: boolean;
}

const NOTIF_ICONS: Record<NotificacaoTipo, { icon: React.ElementType; color: string }> = {
  risco: { icon: AlertTriangle, color: "text-red-500" },
  conselho: { icon: Clock, color: "text-amber-500" },
  assinatura: { icon: FileSignature, color: "text-emerald-600" },
  encaminhamento: { icon: Send, color: "text-blue-600" },
  importacao: { icon: CheckCircle, color: "text-green-600" },
};

function tempoRelativo(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (diffMin < 1) return "Agora";
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHoras = Math.floor(diffMin / 60);
  if (diffHoras < 24) return `há ${diffHoras}h`;
  const diffDias = Math.floor(diffHoras / 24);
  if (diffDias < 7) return `há ${diffDias}d`;
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Header({
  notifOpen,
  setNotifOpen,
  onOpenMobileMenu,
  selectedPeriod,
  setSelectedPeriod,
  setImportarOpen,
  onLogout,
  permissoes,
  showPeriodSelector = true,
  hidden = false,
}: HeaderProps) {
  const navigate = useNavigate();
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdSelected, setCmdSelected] = useState(-1);
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [notificacoes, setNotificacoes] = useState<NotificacaoItem[]>([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const [carregandoNotif, setCarregandoNotif] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const carregarNotificacoes = useCallback(async () => {
    try {
      const dados = await fetchNotificacoes();
      setNotificacoes(dados.itens);
      setNaoLidas(dados.naoLidas);
    } catch {
      // Falha momentânea de rede: tenta novamente no próximo ciclo.
    }
  }, []);

  // Carrega os períodos da API. Ignora a resposta de um efeito descartado (StrictMode executa
  // o efeito duas vezes): ela chegaria depois e trocaria o período que o usuário já escolheu.
  useEffect(() => {
    let ativo = true;
    fetchPeriodos().then((data) => {
      if (!ativo) return;
      setPeriodos(data);

      // Sem período ativo, usa o primeiro da lista (o backend ordena do mais recente).
      const periodoAtivo = data.find((p) => p.ativo) ?? data[0];
      if (periodoAtivo && !selectedPeriod) {
        setSelectedPeriod(`${periodoAtivo.ano}.${periodoAtivo.semestre}`);
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  // Carrega notificações reais na montagem e atualiza a cada 2 minutos (só com a aba visível).
  useEffect(() => {
    let ativo = true;
    fetchNotificacoes()
      .then((dados) => {
        if (!ativo) return;
        setNotificacoes(dados.itens);
        setNaoLidas(dados.naoLidas);
      })
      .catch(() => {});

    const intervalo = setInterval(() => {
      if (!document.hidden) carregarNotificacoes();
    }, 120_000);
    return () => {
      ativo = false;
      clearInterval(intervalo);
    };
  }, [carregarNotificacoes]);

  const handleToggleNotif = () => {
    const abrir = !notifOpen;
    setNotifOpen(abrir);
    if (abrir) {
      setCarregandoNotif(true);
      carregarNotificacoes().finally(() => setCarregandoNotif(false));
    }
  };

  const handleClickNotificacao = async (item: NotificacaoItem) => {
    if (!item.lida) {
      setNotificacoes((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, lida: true } : n))
      );
      setNaoLidas((prev) => Math.max(0, prev - 1));
      marcarNotificacaoLida(item.id).catch(() => {});
    }

    setNotifOpen(false);
    if (item.referenciaModulo === "dashboard" && permissoes.includes("dashboard.ver")) {
      navigate(ROTA.dashboard);
    } else if (item.referenciaModulo === "conselhos" && permissoes.includes("conselhos.ver")) {
      navigate(ROTA.conselhos);
    } else if (item.referenciaModulo === "encaminhamentos" && permissoes.includes("encaminhamentos.ver")) {
      navigate(ROTA.encaminhamentos);
    } else if (item.referenciaModulo === "importacao" && permissoes.includes("importacao.executar")) {
      setImportarOpen(true);
    }
  };

  const handleMarcarTodasLidas = async () => {
    setNotificacoes((prev) => prev.map((n) => ({ ...n, lida: true })));
    setNaoLidas(0);
    await marcarTodasNotificacoesLidas().catch(() => {});
  };

  // Reconhece que, ao apertar K, seleciona o Search e abre o dropdown de sugestões
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setCmdOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Chamada limpa delegando a lista para a função externa
  const cmdPalette = useMemo(
    () => getCommandPalette({ navegar: navigate, setImportarOpen, permissoes }),
    [navigate, setImportarOpen, permissoes]
  );

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return [];
    return cmdPalette.filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.keywords.some((kw) => kw.includes(q) || q.includes(kw))
    );
  }, [cmdQuery, cmdPalette]);

  const handleCmdSelect = (entry: CommandItem) => {
    entry.action();
    setCmdQuery("");
    setCmdOpen(false);
    setCmdSelected(-1);
  };

  const handleCmdKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!cmdOpen || cmdResults.length === 0) {
      if (e.key === "Escape") {
        setCmdOpen(false);
        setCmdSelected(-1);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCmdSelected((s) => Math.min(s + 1, cmdResults.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCmdSelected((s) => Math.max(s - 1, 0));
    } else if (e.key === "Enter") {
      if (cmdSelected >= 0 && cmdResults[cmdSelected]) {
        e.preventDefault();
        handleCmdSelect(cmdResults[cmdSelected]);
      }
    } else if (e.key === "Escape") {
      setCmdOpen(false);
      setCmdSelected(-1);
    }
  };

  if (hidden) return null;

  return (
    <header className="h-14 bg-card border-b border-border flex items-center px-3 sm:px-5 gap-2 sm:gap-4 shrink-0 z-10">
      {onOpenMobileMenu && (
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
          title="Abrir menu"
          className="lg:hidden w-9 h-9 rounded-lg border border-border flex items-center justify-center text-foreground hover:bg-muted transition-colors shrink-0"
        >
          <Menu size={16} />
        </button>
      )}
      {/* Input com Menu suspenso de busca */}
      <div className="flex-1 relative min-w-0 max-w-md">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: cmdOpen ? "#15622f" : "#9ca3af" }}
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Buscar módulos, ações e páginas do SIGEP (atalho Ctrl+K)"
          aria-autocomplete="list"
          aria-expanded={cmdOpen && cmdQuery.trim().length > 0 && cmdResults.length > 0}
          aria-controls="busca-global-resultados"
          aria-activedescendant={cmdOpen && cmdSelected >= 0 ? `busca-global-${cmdSelected}` : undefined}
          placeholder="Buscar módulos, ações e páginas do SIGEP..."
          value={cmdQuery}
          onChange={(e) => {
            setCmdQuery(e.target.value);
            setCmdOpen(true);
            setCmdSelected(-1);
          }}
          onFocus={() => {
            if (cmdQuery.trim()) setCmdOpen(true);
          }}
          onBlur={() =>
            setTimeout(() => {
              setCmdOpen(false);
              setCmdSelected(-1);
            }, 160)
          }
          onKeyDown={handleCmdKeyDown}
          className="w-full pl-9 pr-8 py-1.5 text-sm rounded-lg border bg-[#f7f8fa] outline-none placeholder:text-gray-400 transition-all"
          style={{
            borderColor: cmdOpen && cmdQuery ? "#15622f" : "#e5e7eb",
            boxShadow: cmdOpen && cmdQuery ? "0 0 0 3px rgba(21,98,47,0.07)" : undefined,
            color: "#111827",
          }}
        />

        {cmdQuery ? (
          <button
            type="button"
            aria-label="Limpar busca"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors"
            onClick={() => {
              setCmdQuery("");
              setCmdOpen(false);
              setCmdSelected(-1);
              inputRef.current?.focus();
            }}
          >
            <X size={13} />
          </button>
        ) : (
          <span aria-hidden="true" className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 items-center gap-0.5 pointer-events-none">
            <Command size={10} className="text-gray-300" />
            <span className="text-[10px] font-semibold text-gray-300">K</span>
          </span>
        )}

        {/* Dropdown de Sugestões */}
        {cmdOpen && cmdQuery.trim().length > 0 && (
          <div
            className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-gray-100 shadow-2xl overflow-hidden z-50"
            style={{ maxHeight: "340px", overflowY: "auto" }}
          >
            {cmdResults.length === 0 ? (
              <div role="status" className="px-5 py-6 text-center space-y-1">
                <Search size={20} className="mx-auto text-gray-200 mb-2" />
                <p className="text-sm font-medium text-gray-500">
                  Nenhuma função ou página encontrada para &ldquo;{cmdQuery}&rdquo;.
                </p>
                <p className="text-xs text-gray-400">
                  Tente palavras-chave como &ldquo;aluno&rdquo;, &ldquo;conselho&rdquo; ou &ldquo;importar&rdquo;.
                </p>
              </div>
            ) : (
              <>
                <div aria-hidden="true" className="px-4 pt-3 pb-1.5 flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Módulos e Ações
                  </span>
                  <span className="flex-1 h-px bg-gray-100" />
                  <span className="text-[10px] text-gray-300 font-medium">↑ ↓ navegar · Enter abrir</span>
                </div>
                <div id="busca-global-resultados" role="listbox" aria-label="Resultados da busca">
                {cmdResults.map((entry, i) => {
                  const Icon = entry.icon;
                  const isActive = i === cmdSelected;
                  return (
                    <button
                      key={entry.id}
                      id={`busca-global-${i}`}
                      role="option"
                      aria-selected={isActive}
                      tabIndex={-1}
                      type="button"
                      onMouseDown={() => handleCmdSelect(entry)}
                      onMouseEnter={() => setCmdSelected(i)}
                      className="w-full flex items-center gap-3 px-4 py-3 transition-colors text-left"
                      style={{
                        background: isActive ? "#f0fdf4" : "white",
                        borderBottom: i < cmdResults.length - 1 ? "1px solid #f9fafb" : undefined,
                      }}
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                        style={{ background: isActive ? "#dcfce7" : "#f0f2f5" }}
                      >
                        <Icon size={17} style={{ color: isActive ? "#15622f" : "#6b7280" }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-semibold leading-tight truncate"
                          style={{ color: isActive ? "#0f4a23" : "#111827" }}
                        >
                          {entry.title}
                        </p>
                        <p
                          className="text-xs leading-snug mt-0.5 truncate"
                          style={{ color: isActive ? "#15622f" : "#6b7280" }}
                        >
                          {entry.subtitle}
                        </p>
                      </div>
                      <span
                        className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap transition-colors"
                        style={{
                          background: isActive ? "#bbf7d0" : "#f0f2f5",
                          color: isActive ? "#14532d" : "#6b7280",
                        }}
                      >
                        {entry.badge}
                      </span>
                    </button>
                  );
                })}
                </div>
                <div className="px-4 py-2 border-t border-gray-50" style={{ background: "#fafbfc" }}>
                  <p className="text-[10px] text-gray-400">
                    Pressione{" "}
                    <kbd className="px-1 py-0.5 bg-gray-100 rounded text-gray-500 font-mono text-[9px]">
                      Esc
                    </kbd>{" "}
                    para fechar
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Lado Direito do Header (Notificações reais e Período) */}
      <div className="flex items-center gap-3 ml-auto">
        <div className="relative">
          <button
            type="button"
            onClick={handleToggleNotif}
            title="Notificações"
            className="relative w-8 h-8 flex items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors"
          >
            <Bell size={16} className="text-muted-foreground" />
            {naoLidas > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border border-white">
                {naoLidas > 9 ? "9+" : naoLidas}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-10 w-80 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Notificações</span>
                  {naoLidas > 0 && (
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                      {naoLidas} {naoLidas === 1 ? "nova" : "novas"}
                    </span>
                  )}
                </div>
                {naoLidas > 0 && (
                  <button
                    type="button"
                    onClick={handleMarcarTodasLidas}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    style={{ color: "var(--primary)" }}
                  >
                    <CheckCheck size={12} />
                    Marcar lidas
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto">
                {carregandoNotif && notificacoes.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-muted-foreground text-center">
                    Carregando notificações...
                  </p>
                ) : notificacoes.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-muted-foreground text-center">
                    Nenhuma notificação no momento.
                  </p>
                ) : (
                  notificacoes.map((n) => {
                    const cfg = NOTIF_ICONS[n.tipo] ?? NOTIF_ICONS.conselho;
                    const Icon = cfg.icon;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleClickNotificacao(n)}
                        className={`w-full text-left px-4 py-3 hover:bg-muted/60 border-b border-border last:border-0 transition-colors ${
                          n.lida ? "opacity-70" : "bg-[#f0fdf4]/60"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <Icon size={15} className={`${cfg.color} shrink-0 mt-0.5`} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className={`text-xs leading-snug text-foreground truncate ${n.lida ? "font-medium" : "font-bold"}`}>
                                {n.titulo}
                              </p>
                              {!n.lida && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-snug mt-0.5 line-clamp-2">
                              {n.mensagem}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 mt-1">
                              {tempoRelativo(n.criadaEm)}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {showPeriodSelector && (
          <CustomSelect
            value={selectedPeriod}
            onChange={setSelectedPeriod}
            placeholder="Período..."
            disabled={periodos.length === 0}
            align="right"
            searchable={false}
            className="w-28 sm:w-auto sm:min-w-36 shrink-0"
            triggerClassName="px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-card"
            triggerStyle={{ color: "var(--primary)" }}
            options={periodos.map((p) => {
              const valor = `${p.ano}.${p.semestre}`;
              return { value: valor, label: `Período: ${valor}` };
            })}
          />
        )}

        {onLogout && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onLogout}
            title="Sair da conta"
            className="hover:text-red-600 hover:border-red-200 hover:bg-red-50/70 shrink-0"
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Sair</span>
          </Button>
        )}
      </div>
    </header>
  );
}
