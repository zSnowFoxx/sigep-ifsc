import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarRange,
  Clock,
  GraduationCap,
  Loader2,
  PieChart,
  Table2,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { fetchEstatisticas, type FiltrosRisco } from "../../services/dashService";
import type { EstatisticasAlunos } from "../../types/dashboard";

// Estatísticas dos alunos no dashboard. Gráficos em HTML/CSS (o projeto não usa biblioteca de
// gráficos): série única em azul; níveis de risco na paleta de status, sempre com rótulo escrito.
const COR_SERIE = "#257de0";
const COR_GRADE = "#eef0f3";

const NIVEIS: Record<string, { label: string; cor: string }> = {
  baixo: { label: "Baixo", cor: "#0aac23" },
  medio: { label: "Médio", cor: "#fbb315" },
  alto: { label: "Alto", cor: "#f18a59" },
  critico: { label: "Crítico", cor: "#dc3c3d" },
  sem_dados: { label: "Sem notas", cor: "#c9ccd1" },
};

const num = (v: number | null | undefined, casas = 1) =>
  v === null || v === undefined ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${num(v)}%`);

interface EstatisticasProps {
  filtros: FiltrosRisco;
}

export default function Estatisticas({ filtros }: EstatisticasProps) {
  const [dados, setDados] = useState<EstatisticasAlunos | null>(null);
  const [erro, setErro] = useState("");
  const chave = JSON.stringify(filtros);

  // Recarrega a cada troca de filtro; ignora respostas de um filtro já trocado.
  useEffect(() => {
    let ativo = true;
    fetchEstatisticas(JSON.parse(chave) as FiltrosRisco)
      .then((d) => {
        if (!ativo) return;
        setDados(d);
        setErro("");
      })
      .catch((e) => ativo && setErro(e instanceof Error ? e.message : "Erro ao carregar as estatísticas."));
    return () => {
      ativo = false;
    };
  }, [chave]);

  if (erro) {
    return <p role="alert" className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{erro}</p>;
  }
  if (!dados) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="animate-spin text-gray-500" size={22} />
      </div>
    );
  }

  const { resumo } = dados;
  if (resumo.matriculas === 0) {
    return (
      <div className="bg-card rounded-xl border border-border px-5 py-8 text-center text-xs text-muted-foreground">
        Nenhum aluno matriculado com os filtros selecionados.
      </div>
    );
  }

  return (
    <section className="space-y-4" aria-label="Estatísticas dos alunos">
      <div className="flex items-center gap-2">
        <BarChart3 size={15} style={{ color: "var(--primary)" }} />
        <h2 className="text-sm font-semibold text-foreground">Estatísticas dos alunos</h2>
        <span className="text-xs text-muted-foreground">
          · {resumo.alunos} aluno{resumo.alunos !== 1 ? "s" : ""} em {resumo.matriculas} matrícula
          {resumo.matriculas !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Indicador
          icon={GraduationCap}
          label="Média geral"
          valor={num(resumo.mediaGeral)}
          detalhe="média das notas parciais lançadas"
        />
        <Indicador
          icon={TrendingUp}
          label="Aprovação parcial"
          valor={pct(resumo.aprovacaoParcial)}
          detalhe="matrículas com média igual ou acima de 6"
        />
        <Indicador
          icon={Clock}
          label="Infrequência média"
          valor={pct(resumo.infrequenciaMedia)}
          detalhe={`${pct(resumo.acimaLimiteFaltas)} acima do limite de 15%`}
        />
        <Indicador
          icon={Users}
          label="Sem notas lançadas"
          valor={String(resumo.semNotas)}
          detalhe="matrículas ainda sem média registrada"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <CartaoGrafico
          icon={PieChart}
          titulo="Distribuição por nível de risco"
          subtitulo="Matrículas classificadas pela média e pela infrequência"
          tabela={
            <Tabela
              cabecalho={["Nível", "Matrículas", "%"]}
              linhas={dados.risco.map((r) => [
                NIVEIS[r.nivel].label,
                String(r.alunos),
                pct((r.alunos * 100) / resumo.matriculas),
              ])}
            />
          }
        >
          <DistribuicaoRisco risco={dados.risco} total={resumo.matriculas} />
        </CartaoGrafico>

        <CartaoGrafico
          icon={CalendarRange}
          titulo="Evolução por período"
          subtitulo="Percentual de matrículas em risco a cada semestre (mesmo curso e fase)"
          tabela={
            <Tabela
              cabecalho={["Período", "Matrículas", "Em risco", "Média", "Infrequência"]}
              linhas={dados.periodos.map((p) => [
                p.periodo,
                String(p.alunos),
                `${p.emRisco} (${pct(p.percentualRisco)})`,
                num(p.media),
                pct(p.infrequencia),
              ])}
            />
          }
        >
          <Colunas
            itens={dados.periodos.map((p) => ({
              rotulo: p.periodo,
              valor: p.percentualRisco,
              texto: pct(p.percentualRisco),
              dica: `${p.periodo}: ${p.emRisco} de ${p.alunos} em risco · média ${num(p.media)} · infrequência ${pct(p.infrequencia)}`,
            }))}
            maximo={Math.max(25, ...dados.periodos.map((p) => p.percentualRisco))}
            vazio="Sem períodos com matrículas."
          />
        </CartaoGrafico>

        <CartaoGrafico
          icon={GraduationCap}
          titulo="Distribuição das médias"
          subtitulo="Matrículas por faixa de média parcial (abaixo de 6 é alerta)"
          tabela={
            <Tabela cabecalho={["Faixa", "Matrículas"]} linhas={dados.faixasMedia.map((f) => [f.faixa, String(f.alunos)])} />
          }
        >
          <Colunas
            itens={dados.faixasMedia.map((f) => ({
              rotulo: f.faixa,
              valor: f.alunos,
              texto: String(f.alunos),
              dica: `Média ${f.faixa}: ${f.alunos} matrícula${f.alunos !== 1 ? "s" : ""}`,
            }))}
            vazio="Nenhuma média lançada."
          />
        </CartaoGrafico>

        <CartaoGrafico
          icon={Clock}
          titulo="Distribuição da infrequência"
          subtitulo="Matrículas por faixa de faltas, já descontados os abonos (acima de 15% é alerta)"
          tabela={
            <Tabela
              cabecalho={["Faixa", "Matrículas"]}
              linhas={dados.faixasInfrequencia.map((f) => [f.faixa, String(f.alunos)])}
            />
          }
        >
          <Colunas
            itens={dados.faixasInfrequencia.map((f) => ({
              rotulo: f.faixa,
              valor: f.alunos,
              texto: String(f.alunos),
              dica: `Infrequência ${f.faixa}: ${f.alunos} matrícula${f.alunos !== 1 ? "s" : ""}`,
            }))}
            vazio="Nenhuma frequência lançada."
          />
        </CartaoGrafico>

        <CartaoGrafico
          icon={Users}
          titulo="Turmas com mais alunos em risco"
          subtitulo="Percentual de matrículas com risco médio, alto ou crítico"
          tabela={
            <Tabela
              cabecalho={["Turma", "Período", "Matrículas", "Em risco", "Média", "Infrequência"]}
              linhas={dados.turmas.map((t) => [
                t.turma,
                t.periodo,
                String(t.alunos),
                `${t.emRisco} (${pct(t.percentualRisco)})`,
                num(t.media),
                pct(t.infrequencia),
              ])}
            />
          }
        >
          <Barras
            itens={dados.turmas.slice(0, 8).map((t) => ({
              rotulo: t.turma,
              valor: t.percentualRisco,
              texto: `${pct(t.percentualRisco)} · ${t.emRisco}/${t.alunos}`,
              dica: `${t.turma} (${t.periodo}): média ${num(t.media)} · infrequência ${pct(t.infrequencia)}`,
            }))}
            maximo={100}
            vazio="Nenhuma turma com os filtros selecionados."
          />
        </CartaoGrafico>

        <CartaoGrafico
          icon={BookOpen}
          titulo="Disciplinas com mais médias abaixo de 6"
          subtitulo="Percentual de matrículas com média parcial abaixo de 6 na disciplina"
          tabela={
            <Tabela
              cabecalho={["Disciplina", "Com nota", "Abaixo de 6", "Média"]}
              linhas={dados.disciplinas.map((d) => [
                d.disciplina,
                String(d.alunos),
                `${d.abaixoDeSeis} (${pct(d.percentualAbaixo)})`,
                num(d.media),
              ])}
            />
          }
        >
          <Barras
            itens={dados.disciplinas.slice(0, 8).map((d) => ({
              rotulo: d.disciplina,
              valor: d.percentualAbaixo,
              texto: `${pct(d.percentualAbaixo)} · ${d.abaixoDeSeis}/${d.alunos}`,
              dica: `${d.disciplina}: média ${num(d.media)}`,
            }))}
            maximo={100}
            vazio="Nenhuma nota lançada."
          />
        </CartaoGrafico>
      </div>
    </section>
  );
}

function Indicador({ icon: Icon, label, valor, detalhe }: { icon: LucideIcon; label: string; valor: string; detalhe: string }) {
  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon size={14} />
        <p className="text-xs font-medium">{label}</p>
      </div>
      <p className="text-2xl font-bold text-foreground mt-2" style={{ fontVariantNumeric: "tabular-nums" }}>
        {valor}
      </p>
      <p className="text-xs text-muted-foreground mt-0.5">{detalhe}</p>
    </div>
  );
}

// Cartão de um gráfico, com a alternância para a tabela com os mesmos números.
function CartaoGrafico({
  icon: Icon,
  titulo,
  subtitulo,
  tabela,
  children,
}: {
  icon: LucideIcon;
  titulo: string;
  subtitulo: string;
  tabela: ReactNode;
  children: ReactNode;
}) {
  const [verTabela, setVerTabela] = useState(false);
  return (
    <div className="bg-card rounded-xl border border-border shadow-sm flex flex-col">
      <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Icon size={14} style={{ color: "var(--primary)" }} />
            <h3 className="text-sm font-semibold text-foreground">{titulo}</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitulo}</p>
        </div>
        <button
          type="button"
          onClick={() => setVerTabela((v) => !v)}
          aria-pressed={verTabela}
          className="shrink-0 inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors"
        >
          {verTabela ? <BarChart3 size={12} /> : <Table2 size={12} />}
          {verTabela ? "Gráfico" : "Tabela"}
        </button>
      </div>
      <div className="px-5 pb-5 flex-1">{verTabela ? tabela : children}</div>
    </div>
  );
}

function Tabela({ cabecalho, linhas }: { cabecalho: string[]; linhas: string[][] }) {
  return (
    <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
      <table className="w-full text-xs">
        {/* Cabeçalho fixo ao rolar: fundo opaco e acima das linhas, para não sobrepor o texto. */}
        <thead className="sticky top-0 z-10 bg-[#f7f8fa] shadow-[inset_0_-1px_0_var(--border)]">
          <tr>
            {cabecalho.map((c, i) => (
              <th key={c} className={`px-3 py-2 font-semibold text-muted-foreground bg-[#f7f8fa] ${i === 0 ? "text-left" : "text-right"}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={i} className="border-t border-border">
              {linha.map((celula, j) => (
                <td
                  key={j}
                  className={`px-3 py-1.5 text-foreground ${j === 0 ? "text-left" : "text-right"}`}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Dica flutuante de uma marca: aparece ao passar o mouse ou focar a área da marca.
function Dica({ texto }: { texto: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute z-20 left-1/2 -translate-x-1/2 bottom-full mb-1.5 hidden group-hover:block group-focus-within:block whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-[11px] text-white shadow-lg"
    >
      {texto}
    </span>
  );
}

// Uma barra empilhada de 100%, com legenda que traz rótulo, quantidade e percentual.
function DistribuicaoRisco({ risco, total }: { risco: EstatisticasAlunos["risco"]; total: number }) {
  const presentes = risco.filter((r) => r.alunos > 0);
  const emRisco = risco.filter((r) => r.nivel !== "baixo" && r.nivel !== "sem_dados").reduce((s, r) => s + r.alunos, 0);
  return (
    <div className="space-y-4 pt-1">
      <div>
        <p className="text-3xl font-bold text-foreground" style={{ fontVariantNumeric: "tabular-nums" }}>
          {emRisco} <span className="text-base font-semibold text-muted-foreground">({pct((emRisco * 100) / total)})</span>
        </p>
        <p className="text-xs text-muted-foreground">matrículas com risco médio, alto ou crítico</p>
      </div>
      <div className="flex h-7 w-full gap-[2px]" role="img" aria-label="Distribuição das matrículas por nível de risco">
        {presentes.map((r, i) => {
          const nivel = NIVEIS[r.nivel];
          const parte = (r.alunos * 100) / total;
          return (
            <div key={r.nivel} className="group relative h-full" style={{ width: `${parte}%`, minWidth: 6 }} tabIndex={0}>
              <div
                className="h-full"
                style={{
                  background: nivel.cor,
                  borderTopLeftRadius: i === 0 ? 4 : 0,
                  borderBottomLeftRadius: i === 0 ? 4 : 0,
                  borderTopRightRadius: i === presentes.length - 1 ? 4 : 0,
                  borderBottomRightRadius: i === presentes.length - 1 ? 4 : 0,
                }}
              />
              <Dica texto={`${nivel.label}: ${r.alunos} (${pct(parte)})`} />
            </div>
          );
        })}
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
        {risco.map((r) => {
          const nivel = NIVEIS[r.nivel];
          return (
            <li key={r.nivel} className="flex items-center gap-2 text-xs">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: nivel.cor }} />
              <span className="text-foreground font-medium">{nivel.label}</span>
              <span className="text-muted-foreground ml-auto" style={{ fontVariantNumeric: "tabular-nums" }}>
                {r.alunos} · {pct((r.alunos * 100) / total)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-muted-foreground leading-relaxed border-t border-border pt-3">
        Médio: média abaixo de 6 ou infrequência acima de 15%. Alto: média abaixo de 5 ou infrequência a partir de
        20%. Crítico: média até 4, ou média abaixo de 5 com infrequência a partir de 20%. Faltas abonadas em conselho
        não contam.
      </p>
    </div>
  );
}

interface ItemGrafico {
  rotulo: string;
  valor: number;
  texto: string;
  dica: string;
}

// Colunas verticais (faixas e períodos), com o valor acima de cada coluna.
function Colunas({ itens, maximo, vazio }: { itens: ItemGrafico[]; maximo?: number; vazio: string }) {
  const teto = maximo ?? Math.max(1, ...itens.map((i) => i.valor));
  if (itens.length === 0 || itens.every((i) => i.valor === 0)) {
    return <p className="text-xs text-muted-foreground text-center py-10">{vazio}</p>;
  }
  return (
    <div className="pt-2">
      <div className="relative h-40 flex items-end gap-3 border-b border-gray-300" style={{ backgroundImage: `linear-gradient(${COR_GRADE} 1px, transparent 1px)`, backgroundSize: "100% 25%" }}>
        {itens.map((item) => (
          <div key={item.rotulo} className="group relative flex-1 h-full flex flex-col justify-end items-center" tabIndex={0}>
            <span className="text-[11px] font-semibold text-foreground mb-1" style={{ fontVariantNumeric: "tabular-nums" }}>
              {item.texto}
            </span>
            <div
              className="w-full max-w-12"
              style={{
                height: `${(item.valor / teto) * 100}%`,
                minHeight: item.valor > 0 ? 2 : 0,
                background: COR_SERIE,
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
              }}
            />
            <Dica texto={item.dica} />
          </div>
        ))}
      </div>
      <div className="flex gap-3 mt-1.5">
        {itens.map((item) => (
          <span key={item.rotulo} className="flex-1 text-center text-[11px] text-muted-foreground leading-tight">
            {item.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}

// Barras horizontais (rankings), com o rótulo à esquerda e o valor ao fim da barra.
function Barras({ itens, maximo, vazio }: { itens: ItemGrafico[]; maximo: number; vazio: string }) {
  if (itens.length === 0) {
    return <p className="text-xs text-muted-foreground text-center py-10">{vazio}</p>;
  }
  return (
    <ul className="space-y-2.5 pt-1">
      {itens.map((item) => (
        <li key={item.rotulo} className="group relative" tabIndex={0}>
          <div className="flex items-baseline justify-between gap-3 mb-1">
            <span className="text-xs text-foreground truncate" title={item.rotulo}>
              {item.rotulo}
            </span>
            <span className="text-xs font-semibold text-foreground shrink-0" style={{ fontVariantNumeric: "tabular-nums" }}>
              {item.texto}
            </span>
          </div>
          <div className="h-2 w-full rounded" style={{ background: COR_GRADE }}>
            <div
              className="h-full"
              style={{
                width: `${Math.min(100, (item.valor / maximo) * 100)}%`,
                minWidth: item.valor > 0 ? 4 : 0,
                background: COR_SERIE,
                borderTopRightRadius: 4,
                borderBottomRightRadius: 4,
              }}
            />
          </div>
          <Dica texto={item.dica} />
        </li>
      ))}
    </ul>
  );
}
