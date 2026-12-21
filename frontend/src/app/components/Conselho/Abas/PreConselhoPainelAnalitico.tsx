import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  HeartHandshake,
  MessageSquareText,
  PieChart,
  Table2,
  Users,
  type LucideIcon,
} from "lucide-react";
import type {
  ContagemOpcao,
  DadosPreConselho,
  ResumoAgregadoPreConselho,
} from "../../../services/preConselhoService";
import { CustomSelect } from "../../ui/CustomSelect";
import { TableContainer, Td, Th, TRow } from "../../ui/TablePrimitives";

const PALETA_DONUT = ["#15622f", "#257de0", "#f59e0b", "#ef4444", "#8b5cf6", "#0d9488", "#64748b"];

function pctPrefixos(itens: ContagemOpcao[], prefixos: string[]): number {
  return Math.min(
    100,
    itens
      .filter((i) => prefixos.some((p) => i.opcao.toLowerCase().startsWith(p.toLowerCase())))
      .reduce((acc, i) => acc + i.percentual, 0)
  );
}

function rotuloCurto(opcao: string): string {
  const idx = opcao.search(/ [–-] /);
  return idx > 0 ? opcao.slice(0, idx) : opcao;
}

interface PreConselhoPainelAnaliticoProps {
  dados: DadosPreConselho | null;
  titulo?: string;
  mensagemVazia?: string;
}

export default function PreConselhoPainelAnalitico({
  dados,
  titulo = "Painel Tabulado e Gráficos das Respostas",
  mensagemVazia = "Copie o link público acima e compartilhe com os estudantes. Conforme responderem, os KPIs, gráficos de rosca, gráficos de barras e a tabela consolidada aparecerão automaticamente aqui.",
}: PreConselhoPainelAnaliticoProps) {
  const [turmaFiltro, setTurmaFiltro] = useState("");

  const resumoAtual: ResumoAgregadoPreConselho | null = useMemo(() => {
    if (!dados) return null;
    if (!turmaFiltro) return dados.geral;
    return dados.porTurma.find((t) => String(t.turmaId) === turmaFiltro)?.resumo ?? dados.geral;
  }, [dados, turmaFiltro]);

  const pctDificAulas = resumoAtual ? pctPrefixos(resumoAtual.dificuldadeIrAulas, ["sim"]) : 0;
  const pctInfraPositiva = resumoAtual
    ? pctPrefixos(resumoAtual.infraestruturaNota, ["excelente", "boa"])
    : 0;
  const pctAtendPositivo = resumoAtual
    ? pctPrefixos(resumoAtual.atendimentoNota, ["excelente", "bom"])
    : 0;

  return (
    <div className="space-y-6">
      {/* Filtro por Turma */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <BarChart3 size={16} style={{ color: "var(--primary)" }} />
          <h2 className="text-sm font-bold text-foreground">{titulo}</h2>
          <span className="text-xs text-muted-foreground">
            · {turmaFiltro ? "Turma selecionada" : `${dados?.porTurma.length ?? 0} turma(s) vinculada(s)`}
          </span>
        </div>
        {dados && dados.porTurma.length > 1 && (
          <CustomSelect
            value={turmaFiltro}
            onChange={setTurmaFiltro}
            placeholder="Todas as turmas"
            className="min-w-60"
            triggerClassName="px-3 py-2 text-xs font-semibold rounded-xl bg-card"
            options={[
              { value: "", label: `Todas as turmas (${dados.geral.totalRespostas} respostas)` },
              ...dados.porTurma.map((t) => ({
                value: String(t.turmaId),
                label: `${t.turmaNome} (${t.resumo.totalRespostas})`,
              })),
            ]}
          />
        )}
      </div>

      {/* Sem respostas ainda */}
      {!resumoAtual || resumoAtual.totalRespostas === 0 ? (
        <div className="bg-card rounded-2xl border border-dashed border-border p-12 text-center space-y-2">
          <MessageSquareText size={28} className="mx-auto text-muted-foreground/40" />
          <p className="text-sm font-semibold text-foreground">Nenhuma resposta recebida ainda</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">{mensagemVazia}</p>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <KpiCard
              icon={Users}
              label="Respostas Anônimas"
              valor={String(resumoAtual.totalRespostas)}
              detalhe={turmaFiltro ? "nesta turma" : `em ${dados?.porTurma.length ?? 1} turma(s)`}
              cor="#15622f"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Dificuldade p/ ir às aulas"
              valor={`${pctDificAulas}%`}
              detalhe="responderam 'Sim' (maioria ou poucas vezes)"
              cor={pctDificAulas >= 40 ? "#dc2626" : "#d97706"}
            />
            <KpiCard
              icon={Building2}
              label="Infraestrutura positiva"
              valor={`${pctInfraPositiva}%`}
              detalhe="avaliaram como Excelente ou Boa"
              cor="#15622f"
            />
            <KpiCard
              icon={HeartHandshake}
              label="Atendimento positivo"
              valor={`${pctAtendPositivo}%`}
              detalhe="coordenação e pedagógico (Excelente/Bom)"
              cor="#15622f"
            />
          </div>

          {/* Tabela Consolidada por Turma */}
          {dados && dados.porTurma.length > 0 && (
            <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#f7f8fa] border-b border-border flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Table2 size={15} style={{ color: "var(--primary)" }} />
                  <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                    Tabulação Comparativa por Turma
                  </h3>
                </div>
                {turmaFiltro && (
                  <button
                    type="button"
                    onClick={() => setTurmaFiltro("")}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Mostrar todas as turmas
                  </button>
                )}
              </div>
              <TableContainer>
                <thead>
                  <tr>
                    <Th>Turma</Th>
                    <Th>Respostas</Th>
                    <Th>Dific. ir às aulas</Th>
                    <Th>Dedicados</Th>
                    <Th>Infra. Boa/Excel.</Th>
                    <Th>Atend. Bom/Excel.</Th>
                    <Th>Principal dificuldade</Th>
                  </tr>
                </thead>
                <tbody>
                  {dados.porTurma.map((t) => {
                    const r = t.resumo;
                    const selecionada = turmaFiltro === String(t.turmaId);
                    const principalDific =
                      r.dificuldadesSemestre.find(
                        (d) => !d.opcao.toLowerCase().includes("não tenho enfrentado")
                      )?.opcao ?? "—";
                    return (
                      <TRow
                        key={t.turmaId}
                        className={selecionada ? "bg-[#e8f0eb]/50" : "cursor-pointer"}
                      >
                        <Td>
                          <button
                            type="button"
                            onClick={() => setTurmaFiltro(selecionada ? "" : String(t.turmaId))}
                            className="text-left font-semibold text-foreground hover:text-primary transition-colors"
                          >
                            {t.turmaNome}
                            {t.fase && (
                              <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                                ({t.fase})
                              </span>
                            )}
                          </button>
                        </Td>
                        <Td className="font-bold text-primary tabular-nums">{r.totalRespostas}</Td>
                        <Td className="tabular-nums">
                          {r.totalRespostas > 0 ? `${pctPrefixos(r.dificuldadeIrAulas, ["sim"])}%` : "—"}
                        </Td>
                        <Td className="tabular-nums">
                          {r.totalRespostas > 0 ? `${pctPrefixos(r.dedicacao, ["dedicado"])}%` : "—"}
                        </Td>
                        <Td className="tabular-nums">
                          {r.totalRespostas > 0
                            ? `${pctPrefixos(r.infraestruturaNota, ["excelente", "boa"])}%`
                            : "—"}
                        </Td>
                        <Td className="tabular-nums">
                          {r.totalRespostas > 0
                            ? `${pctPrefixos(r.atendimentoNota, ["excelente", "bom"])}%`
                            : "—"}
                        </Td>
                        <Td className="text-xs text-muted-foreground max-w-xs">
                          <span className="block truncate" title={principalDific}>
                            {principalDific}
                          </span>
                        </Td>
                      </TRow>
                    );
                  })}
                </tbody>
              </TableContainer>
            </div>
          )}

          {/* Gráficos de Rosca (Perguntas de Escolha Única) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <PieChart size={15} style={{ color: "var(--primary)" }} />
              <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Distribuição das Respostas (Gráficos de Rosca)
              </h3>
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <DonutCard
                titulo="Dificuldades para vir às aulas"
                itens={resumoAtual.dificuldadeIrAulas}
                total={resumoAtual.totalRespostas}
                cores={["#15622f", "#f59e0b", "#dc2626"]}
              />
              <DonutCard
                titulo="Dedicação ao curso neste semestre"
                itens={resumoAtual.dedicacao}
                total={resumoAtual.totalRespostas}
              />
              <DonutCard
                titulo="Avaliações refletem o aprendizado?"
                itens={resumoAtual.avaliacoesRefletem}
                total={resumoAtual.totalRespostas}
              />
              <DonutCard
                titulo="Participação da turma nas aulas"
                itens={resumoAtual.participacaoTurma}
                total={resumoAtual.totalRespostas}
              />
              <DonutCard
                titulo="Avaliação da Infraestrutura"
                itens={resumoAtual.infraestruturaNota}
                total={resumoAtual.totalRespostas}
              />
              <DonutCard
                titulo="Atendimento da Coordenação e Equipe Pedagógica"
                itens={resumoAtual.atendimentoNota}
                total={resumoAtual.totalRespostas}
              />
            </div>
          </div>

          {/* Gráficos de Barras (Múltipla Escolha) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BarChart3 size={15} style={{ color: "var(--primary)" }} />
              <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Fatores e Dificuldades (Múltipla Escolha)
              </h3>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <BlocoBarras
                titulo="Dificuldades enfrentadas no semestre"
                itens={resumoAtual.dificuldadesSemestre}
                cor="#d97706"
              />
              <BlocoBarras
                titulo="Como costumam resolver dúvidas"
                itens={resumoAtual.resolucaoDuvidas}
                cor="#257de0"
              />
              <BlocoBarras
                titulo="Fatores positivos nas disciplinas"
                itens={resumoAtual.fatoresPositivos}
                cor="#15622f"
              />
            </div>
          </div>

          {/* Relatos Abertos Anônimos */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquareText size={15} style={{ color: "var(--primary)" }} />
              <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Relatos Abertos Anônimos dos Estudantes
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <BlocoRelatos
                titulo="Destaques positivos (aulas, projetos ou profissionais)"
                textos={resumoAtual.relatos.destaquesPositivos}
              />
              <BlocoRelatos
                titulo="Infraestrutura — problemas e sugestões"
                textos={resumoAtual.relatos.infraestruturaDetalhes}
              />
              <BlocoRelatos
                titulo="Atendimento — situações e sugestões"
                textos={resumoAtual.relatos.atendimentoDetalhes}
              />
              <BlocoRelatos
                titulo="Considerações finais dos estudantes"
                textos={resumoAtual.relatos.observacoesFinais}
              />
              {resumoAtual.relatos.dificuldadesOutros.length > 0 && (
                <BlocoRelatos
                  titulo="Outras dificuldades relatadas"
                  textos={resumoAtual.relatos.dificuldadesOutros}
                />
              )}
              {resumoAtual.relatos.duvidasOutros.length > 0 && (
                <BlocoRelatos
                  titulo="Outras formas de resolver dúvidas"
                  textos={resumoAtual.relatos.duvidasOutros}
                />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  valor,
  detalhe,
  cor,
}: {
  icon: LucideIcon;
  label: string;
  valor: string;
  detalhe: string;
  cor: string;
}) {
  return (
    <div className="bg-card rounded-2xl border border-border p-4 shadow-sm flex items-start gap-3">
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `${cor}14`, color: cor }}
      >
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide truncate">
          {label}
        </p>
        <p className="text-xl font-bold text-foreground tabular-nums mt-0.5 leading-tight">{valor}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{detalhe}</p>
      </div>
    </div>
  );
}

function DonutCard({
  titulo,
  itens,
  total,
  cores = PALETA_DONUT,
}: {
  titulo: string;
  itens: ContagemOpcao[];
  total: number;
  cores?: string[];
}) {
  const raio = 46;
  const circunferencia = 2 * Math.PI * raio;
  const segmentos = itens.reduce<
    { item: ContagemOpcao; cor: string; tamanho: number; deslocamento: number }[]
  >((acc, item, idx) => {
    const fracao = total > 0 ? item.quantidade / total : 0;
    const tamanho = fracao * circunferencia;
    const anterior = acc[acc.length - 1];
    const deslocamento = anterior ? anterior.deslocamento + anterior.tamanho : 0;
    acc.push({ item, cor: cores[idx % cores.length], tamanho, deslocamento });
    return acc;
  }, []);

  return (
    <div className="bg-card rounded-2xl border border-border p-5 shadow-sm space-y-4">
      <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">{titulo}</h4>
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-32 h-32 shrink-0">
          <svg aria-hidden="true" viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r={raio} fill="none" stroke="#eef0f3" strokeWidth="18" />
            {segmentos.map((s) => (
              <circle
                key={s.item.opcao}
                cx="60"
                cy="60"
                r={raio}
                fill="none"
                stroke={s.cor}
                strokeWidth="18"
                strokeDasharray={`${s.tamanho} ${circunferencia - s.tamanho}`}
                strokeDashoffset={-s.deslocamento}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-bold text-foreground tabular-nums leading-none">
              {total}
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              <span aria-hidden="true">resp.</span>
              <span className="sr-only">respostas</span>
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2 min-w-0">
          {segmentos.map(({ item, cor }) => (
            <div key={item.opcao} className="flex items-start justify-between gap-2 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                  style={{ background: cor }}
                />
                <span className="text-foreground leading-snug" title={item.opcao}>
                  <span aria-hidden="true">{rotuloCurto(item.opcao)}</span>
                  <span className="sr-only">{item.opcao}</span>
                </span>
              </div>
              <span className="font-bold text-foreground shrink-0 tabular-nums">
                {item.quantidade}{" "}
                <span className="text-muted-foreground font-medium">({item.percentual}%)</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BlocoBarras({
  titulo,
  itens,
  cor,
}: {
  titulo: string;
  itens: ContagemOpcao[];
  cor: string;
}) {
  return (
    <div className="bg-card rounded-2xl border border-border p-5 space-y-3 shadow-sm">
      <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">{titulo}</h4>
      <div className="space-y-2.5">
        {itens.map((item) => (
          <div key={item.opcao} className="space-y-1">
            <div className="flex items-start justify-between gap-2 text-xs">
              <span className="text-foreground leading-snug" title={item.opcao}>
                {rotuloCurto(item.opcao)}
              </span>
              <span className="font-bold shrink-0 tabular-nums" style={{ color: cor }}>
                {item.quantidade} ({item.percentual}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${item.percentual}%`, background: cor }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BlocoRelatos({ titulo, textos }: { titulo: string; textos: string[] }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-5 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">{titulo}</h4>
        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
          {textos.length}
        </span>
      </div>
      {textos.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">Nenhum relato registrado.</p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {textos.map((txt, idx) => (
            <p
              key={idx}
              className="text-xs text-foreground leading-relaxed bg-[#f7f8fa] border border-border rounded-xl px-3 py-2.5"
            >
              {txt}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
