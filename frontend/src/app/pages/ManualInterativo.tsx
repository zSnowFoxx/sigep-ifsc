import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { UserSession } from "../types/auth";
import { pode } from "../utils/permissoes";
import {
  MANUAIS_POR_PERFIL,
  resolverPerfilManual,
  type PerfilManualKey,
} from "../data/manualData";
import { showConfirm } from "../components/ui/DialogProvider";

interface ManualInterativoProps {
  userProfile: UserSession | null;
  onNavigate: (destino: number | "perfil") => void;
}

type FiltroStatus = "todos" | "pendentes" | "concluidos";

function storageKey(siape: string | undefined, perfil: PerfilManualKey): string {
  return `sigep_manual_checklist_${siape || "anon"}_${perfil}`;
}

function carregarMarcados(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === "string")) : new Set();
  } catch {
    return new Set();
  }
}

export default function ManualInterativo({
  userProfile,
  onNavigate,
}: ManualInterativoProps) {
  const meuPerfil = resolverPerfilManual(userProfile?.role);
  const [perfilSelecionado, setPerfilSelecionado] = useState<PerfilManualKey>(meuPerfil);
  const [filtro, setFiltro] = useState<FiltroStatus>("todos");

  const chaveStorage = storageKey(userProfile?.siape, perfilSelecionado);
  const [marcados, setMarcados] = useState<Set<string>>(() => carregarMarcados(chaveStorage));

  const selecionarPerfil = (perfil: PerfilManualKey) => {
    setPerfilSelecionado(perfil);
    setFiltro("todos");
    setMarcados(carregarMarcados(storageKey(userProfile?.siape, perfil)));
  };

  const manualAtual = useMemo(
    () => MANUAIS_POR_PERFIL.find((m) => m.key === perfilSelecionado) ?? MANUAIS_POR_PERFIL[0],
    [perfilSelecionado]
  );

  const todosPassos = useMemo(
    () => manualAtual.fases.flatMap((f) => f.passos),
    [manualAtual]
  );

  const totalPassos = todosPassos.length;
  const totalConcluidos = todosPassos.filter((p) => marcados.has(p.id)).length;
  const percentual = totalPassos > 0 ? Math.round((totalConcluidos / totalPassos) * 100) : 0;

  const persistir = (proximo: Set<string>) => {
    setMarcados(proximo);
    try {
      localStorage.setItem(chaveStorage, JSON.stringify([...proximo]));
    } catch {
      // Ignora erro de quota do localStorage
    }
  };

  const togglePasso = (id: string) => {
    const proximo = new Set(marcados);
    if (proximo.has(id)) proximo.delete(id);
    else proximo.add(id);
    persistir(proximo);
  };

  const handleReiniciar = async () => {
    if (totalConcluidos === 0) return;
    const ok = await showConfirm({
      title: "Reiniciar checklist do manual",
      message: `Deseja desmarcar todos os ${totalConcluidos} passo(s) concluídos do roteiro "${manualAtual.titulo}"?`,
      variant: "warning",
      confirmLabel: "Reiniciar checklist",
      cancelLabel: "Cancelar",
    });
    if (!ok) return;
    persistir(new Set());
  };

  const fasesFiltradas = useMemo(() => {
    return manualAtual.fases
      .map((fase) => ({
        ...fase,
        passosVisiveis: fase.passos.filter((p) => {
          const done = marcados.has(p.id);
          if (filtro === "pendentes") return !done;
          if (filtro === "concluidos") return done;
          return true;
        }),
      }))
      .filter((f) => f.passosVisiveis.length > 0);
  }, [manualAtual, marcados, filtro]);

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      {/* Cabeçalho padronizado */}
      <div className="bg-card border-b border-border px-6 py-4 shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookOpenCheck size={16} style={{ color: "var(--primary)" }} />
              <h1 className="text-base font-bold text-foreground">
                Manual Interativo de Uso
              </h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Checklist passo a passo por perfil para orientar o uso diário do SIGEP — seu progresso fica salvo automaticamente
            </p>
          </div>
          {totalConcluidos > 0 && (
            <button
              type="button"
              onClick={handleReiniciar}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border text-foreground hover:bg-muted transition-colors shrink-0"
            >
              <RotateCcw size={13} />
              Reiniciar checklist
            </button>
          )}
        </div>
      </div>

      {/* Conteúdo rolável */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Seletor de Perfis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {MANUAIS_POR_PERFIL.map((perfil) => {
              const isSelected = perfil.key === perfilSelecionado;
              const isMeu = perfil.key === meuPerfil;
              const keyP = storageKey(userProfile?.siape, perfil.key);
              const qtdTotal = perfil.fases.reduce((acc, f) => acc + f.passos.length, 0);
              const marcadosPerfil = isSelected ? marcados : carregarMarcados(keyP);
              const qtdFeitos = perfil.fases
                .flatMap((f) => f.passos)
                .filter((p) => marcadosPerfil.has(p.id)).length;

              return (
                <button
                  key={perfil.key}
                  type="button"
                  onClick={() => selecionarPerfil(perfil.key)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-card border-primary ring-2 ring-primary/15 shadow-sm"
                      : "bg-card border-border hover:border-primary/40 hover:bg-[#fafbfc]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: perfil.corBadgeBg, color: perfil.corBadgeText }}
                    >
                      {isMeu && <UserCheck size={10} />}
                      {isMeu ? "Seu perfil" : "Perfil"}
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {qtdFeitos}/{qtdTotal}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-foreground leading-snug">
                    {perfil.titulo}
                  </p>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${qtdTotal > 0 ? Math.round((qtdFeitos / qtdTotal) * 100) : 0}%`,
                        background: "var(--primary)",
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Card de Resumo e Barra de Progresso */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-bold text-foreground">
                    Roteiro: {manualAtual.titulo}
                  </h2>
                  {perfilSelecionado === meuPerfil && (
                    <span
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ background: "var(--secondary)", color: "var(--primary)" }}
                    >
                      Perfil da sua conta
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {manualAtual.resumo}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xl font-bold text-primary tabular-nums leading-none">
                  {percentual}%
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {totalConcluidos} de {totalPassos} concluído{totalConcluidos !== 1 ? "s" : ""}
                </p>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${percentual}%`,
                  background: "linear-gradient(90deg, #0f4a23 0%, #15622f 100%)",
                }}
              />
            </div>

            {percentual === 100 && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <Sparkles size={15} className="text-emerald-600 shrink-0" />
                Parabéns! Você concluiu todos os passos do roteiro de {manualAtual.titulo}.
              </div>
            )}

            {/* Filtros de visualização */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              {(
                [
                  { id: "todos", label: `Todos (${totalPassos})` },
                  { id: "pendentes", label: `Pendentes (${totalPassos - totalConcluidos})` },
                  { id: "concluidos", label: `Concluídos (${totalConcluidos})` },
                ] as { id: FiltroStatus; label: string }[]
              ).map((tab) => {
                const active = filtro === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltro(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "text-white"
                        : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                    style={active ? { background: "var(--primary)" } : undefined}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fases e Checkboxes */}
          {fasesFiltradas.length === 0 ? (
            <div className="bg-card rounded-2xl border border-border p-10 text-center space-y-2">
              <CheckCircle2 size={28} className="mx-auto text-emerald-600" />
              <p className="text-sm font-semibold text-foreground">
                {filtro === "pendentes"
                  ? "Nenhum passo pendente neste roteiro!"
                  : "Nenhum passo marcado como concluído ainda."}
              </p>
              <p className="text-xs text-muted-foreground">
                Altere o filtro acima para visualizar todos os passos.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {fasesFiltradas.map((fase) => {
                const faseTotal = fase.passos.length;
                const faseFeitos = fase.passos.filter((p) => marcados.has(p.id)).length;
                return (
                  <section
                    key={fase.id}
                    className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm"
                  >
                    <div className="px-5 py-3.5 bg-[#f7f8fa] border-b border-border flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-bold text-foreground">
                          {fase.titulo}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {fase.subtitulo}
                        </p>
                      </div>
                      <span
                        className="text-xs font-bold px-2.5 py-1 rounded-full shrink-0 tabular-nums"
                        style={
                          faseFeitos === faseTotal
                            ? { background: "#dcfce7", color: "#166534" }
                            : { background: "var(--secondary)", color: "var(--primary)" }
                        }
                      >
                        {faseFeitos}/{faseTotal}
                      </span>
                    </div>

                    <div className="divide-y divide-border">
                      {fase.passosVisiveis.map((passo) => {
                        const checked = marcados.has(passo.id);
                        const podeAbrirDestino =
                          passo.destinoNav !== undefined &&
                          (!passo.permissaoNecessaria ||
                            pode(userProfile, passo.permissaoNecessaria));

                        return (
                          <div
                            key={passo.id}
                            className={`px-5 py-4 flex items-start gap-3.5 transition-colors ${
                              checked ? "bg-emerald-50/35" : "hover:bg-[#fafbfc]"
                            }`}
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={checked}
                              aria-label={`Marcar passo "${passo.titulo}" como concluído`}
                              onClick={() => togglePasso(passo.id)}
                              className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                checked
                                  ? "border-primary bg-primary text-white"
                                  : "border-gray-300 bg-white hover:border-primary"
                              }`}
                            >
                              {checked && <Check size={13} strokeWidth={3} />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => togglePasso(passo.id)}
                                className="text-left w-full cursor-pointer"
                              >
                                <p
                                  className={`text-sm font-semibold leading-snug ${
                                    checked
                                      ? "line-through text-muted-foreground"
                                      : "text-foreground"
                                  }`}
                                >
                                  {passo.titulo}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                                  {passo.descricao}
                                </p>
                              </button>

                              {passo.dica && (
                                <div className="mt-2 inline-flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                                  <Lightbulb size={12} className="shrink-0 mt-0.5 text-amber-600" />
                                  <span>{passo.dica}</span>
                                </div>
                              )}
                            </div>

                            {podeAbrirDestino && passo.destinoNav !== undefined && (
                              <button
                                type="button"
                                onClick={() => onNavigate(passo.destinoNav!)}
                                className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-card text-primary hover:bg-[#f0fdf4] hover:border-primary/40 transition-colors cursor-pointer"
                              >
                                {passo.destinoLabel ?? "Abrir"}
                                <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
