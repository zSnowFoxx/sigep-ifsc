import { useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileWarning, Info, RefreshCw, XCircle } from "lucide-react";
import type {
  CampoResumo,
  NivelOcorrencia,
  Ocorrencia,
  RelatorioImportacao as Relatorio,
} from "../services/importacaoService";

export interface RecusaImportacao {
  arquivo?: string;
  motivo: string;
  detalhes: string[];
}

// Independente da tela: recebe o que o hook useImportacaoPlanilha expõe. Na prévia, com `onConfirmar`,
// mostra os botões Cancelar / Confirmar Importação.
interface Props {
  relatorio?: Relatorio | null;
  recusa?: RecusaImportacao | null;
  onConfirmar?: () => void;
  onCancelar?: () => void;
  confirmando?: boolean;
}

// Rótulos do resumo, na ordem em que aparecem no relatório (na tela e no .txt).
const ROTULOS_RESUMO: [CampoResumo, string][] = [
  ["periodos", "Período letivo"],
  ["cursos", "Curso"],
  ["alunos", "Alunos"],
  ["turmas", "Turmas"],
  ["matriculas", "Matrículas"],
  ["disciplinas", "Disciplinas"],
  ["diarios", "Diários"],
  ["notas", "Notas e frequências"],
];

const NIVEIS: { nivel: NivelOcorrencia; titulo: string; icone: typeof XCircle; cor: string; fundo: string; borda: string }[] = [
  { nivel: "erro", titulo: "Não importado", icone: XCircle, cor: "#b91c1c", fundo: "#fef2f2", borda: "#fecaca" },
  { nivel: "conflito", titulo: "Conflitos", icone: AlertTriangle, cor: "#b45309", fundo: "#fffbeb", borda: "#fde68a" },
  { nivel: "aviso", titulo: "Avisos", icone: Info, cor: "#1d4ed8", fundo: "#eff6ff", borda: "#bfdbfe" },
];

const prefixoLinha = (o: Ocorrencia) => (o.linha ? `L${o.linha}: ` : "");

function textoDoRelatorio(r: Relatorio): string {
  return [
    `RELATÓRIO DE IMPORTAÇÃO - ${r.simulacao ? "PRÉVIA (nada foi gravado)" : "CONCLUÍDA"}`,
    `Data: ${new Date().toLocaleString("pt-BR")}`,
    `Arquivo: ${r.arquivo}`,
    `Curso: ${r.contexto.curso} | Período letivo: ${r.contexto.ano}.${r.contexto.semestre}`,
    `Linhas: ${r.linhas.importadas} de ${r.linhas.total} importadas, ${r.linhas.ignoradas} não importadas`,
    "",
    "RESUMO",
    ...ROTULOS_RESUMO.map(([campo, rotulo]) => {
      const { novos, atualizados, inalterados } = r.resumo[campo];
      return `  ${rotulo}: ${novos} novos, ${atualizados} alterados, ${inalterados} sem alteração`;
    }),
    ...NIVEIS.flatMap(({ nivel, titulo }) => {
      const lista = r.ocorrencias.filter((o) => o.nivel === nivel);
      return ["", `${titulo.toUpperCase()} (${lista.length})`, ...lista.map((o) => `  ${prefixoLinha(o)}${o.mensagem}`)];
    }),
  ].join("\n");
}

function baixar(r: Relatorio) {
  const url = URL.createObjectURL(new Blob([textoDoRelatorio(r)], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `relatorio-${r.arquivo.replace(/\.csv$/i, "")}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function RelatorioImportacao({ relatorio, recusa, onConfirmar, onCancelar, confirmando = false }: Props) {
  const [filtro, setFiltro] = useState<NivelOcorrencia | "todos">("todos");

  if (recusa) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-2">
        <div className="flex items-start gap-2">
          <FileWarning size={16} className="text-red-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-red-800">Importação recusada (nada foi gravado)</p>
            {recusa.arquivo && <p className="text-xs text-red-700 mt-0.5 break-all">Arquivo: {recusa.arquivo}</p>}
          </div>
        </div>
        <p className="text-sm text-red-800 font-semibold">{recusa.motivo}</p>
        {recusa.detalhes.length > 0 && (
          <ul className="list-disc pl-5 space-y-0.5">
            {recusa.detalhes.map((d, i) => (
              <li key={i} className="text-xs text-red-700 wrap-break-word">{d}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (!relatorio) return null;

  const { linhas, contexto, ocorrencias } = relatorio;
  const contagem = (nivel: NivelOcorrencia) => ocorrencias.filter((o) => o.nivel === nivel).length;
  const visiveis = filtro === "todos" ? ocorrencias : ocorrencias.filter((o) => o.nivel === filtro);
  const semProblemas = ocorrencias.length === 0;

  return (
    <div className="rounded-xl border border-border bg-white overflow-hidden">
      {/* Cabeçalho */}
      <div
        className="px-4 py-3 border-b border-border flex items-start justify-between gap-3"
        style={{ background: relatorio.simulacao ? "#f7f8fa" : "#f0fdf4" }}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
            {relatorio.simulacao ? (
              <><Info size={14} style={{ color: "var(--primary)" }} /> Prévia da importação — nada foi gravado</>
            ) : (
              <><CheckCircle2 size={14} className="text-emerald-600" /> Relatório da importação</>
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 break-all">
            {relatorio.arquivo} · {contexto.curso} · {contexto.ano}.{contexto.semestre}
          </p>
          <p className="text-xs mt-1">
            <strong className="text-emerald-700">{linhas.importadas}</strong>
            <span className="text-muted-foreground"> de {linhas.total} linhas {relatorio.simulacao ? "serão importadas" : "importadas"}</span>
            {linhas.ignoradas > 0 && (
              <>
                <span className="text-muted-foreground"> · </span>
                <strong className="text-red-700">{linhas.ignoradas}</strong>
                <span className="text-muted-foreground"> não {relatorio.simulacao ? "serão importadas" : "importadas"}</span>
              </>
            )}
          </p>
        </div>
        <button
          onClick={() => baixar(relatorio)}
          className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-border bg-white hover:bg-muted transition-colors shrink-0"
        >
          <Download size={12} /> Baixar .txt
        </button>
      </div>

      <div className="p-4 grid gap-4" style={{ gridTemplateColumns: "minmax(0, 220px) minmax(0, 1fr)" }}>
        {/* Resumo */}
        <div>
          <p className="text-xs font-bold text-foreground mb-1.5">Resumo</p>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-left font-medium pb-1"></th>
                <th className="text-right font-medium pb-1" title="Novos">Novos</th>
                <th className="text-right font-medium pb-1" title="Alterados">Alt.</th>
                <th className="text-right font-medium pb-1" title="Sem alteração">Iguais</th>
              </tr>
            </thead>
            <tbody>
              {ROTULOS_RESUMO.map(([campo, rotulo]) => {
                const { novos, atualizados, inalterados } = relatorio.resumo[campo];
                return (
                  <tr key={campo} className="border-t border-border">
                    <td className="py-1 pr-2 text-foreground">{rotulo}</td>
                    <td className="py-1 text-right font-semibold" style={{ color: novos ? "#15803d" : undefined }}>{novos}</td>
                    <td className="py-1 text-right font-semibold" style={{ color: atualizados ? "#b45309" : undefined }}>{atualizados}</td>
                    <td className="py-1 text-right text-muted-foreground">{inalterados}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Ocorrências */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-2">
            <p className="text-xs font-bold text-foreground mr-1">Ocorrências</p>
            <button
              onClick={() => setFiltro("todos")}
              className="text-xs px-2 py-0.5 rounded-full border transition-colors"
              style={{
                borderColor: filtro === "todos" ? "var(--primary)" : "var(--border)",
                background: filtro === "todos" ? "var(--secondary)" : "white",
                color: filtro === "todos" ? "var(--primary)" : undefined,
              }}
            >
              Todas ({ocorrencias.length})
            </button>
            {NIVEIS.map(({ nivel, titulo, cor, fundo, borda }) => {
              const n = contagem(nivel);
              const ativo = filtro === nivel;
              return (
                <button
                  key={nivel}
                  onClick={() => setFiltro(nivel)}
                  disabled={n === 0}
                  className="text-xs px-2 py-0.5 rounded-full border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ borderColor: ativo ? cor : borda, background: ativo ? fundo : "white", color: cor }}
                >
                  {titulo} ({n})
                </button>
              );
            })}
          </div>

          {semProblemas ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
              <p className="text-xs text-emerald-800">Nenhum erro, conflito ou aviso encontrado.</p>
            </div>
          ) : (
            <ul className="rounded-lg border border-border divide-y divide-border overflow-y-auto" style={{ maxHeight: "240px" }}>
              {visiveis.map((o, i) => {
                const estilo = NIVEIS.find((n) => n.nivel === o.nivel) ?? NIVEIS[2];
                const Icone = estilo.icone;
                return (
                  <li key={i} className="px-3 py-1.5 flex items-start gap-2 text-xs" style={{ background: estilo.fundo }}>
                    <Icone size={12} className="shrink-0 mt-0.5" style={{ color: estilo.cor }} />
                    <span className="min-w-0 wrap-break-word" style={{ color: estilo.cor }}>
                      {o.linha ? <strong className="font-mono">L{o.linha}: </strong> : null}
                      {o.mensagem}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Ações da prévia */}
      {relatorio.simulacao && onConfirmar && (
        <div className="px-4 py-3 border-t border-border bg-[#f7f8fa] flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {linhas.importadas === 0
              ? "Nenhuma linha seria importada."
              : contagem("erro") > 0
              ? "As linhas com erro serão ignoradas; as demais serão gravadas."
              : "Confira o relatório antes de gravar."}
          </p>
          <div className="flex gap-2 shrink-0">
            {onCancelar && (
              <button
                onClick={onCancelar}
                disabled={confirmando}
                className="px-4 py-2 rounded-lg text-sm font-semibold border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
            )}
            <button
              onClick={onConfirmar}
              disabled={confirmando || linhas.importadas === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: "var(--primary)" }}
            >
              {confirmando ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              {confirmando ? "Gravando..." : "Confirmar Importação"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
