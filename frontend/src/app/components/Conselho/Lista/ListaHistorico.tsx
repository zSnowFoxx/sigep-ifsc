import {
  CheckCircle2,
  Calendar,
  Users,
  FileText,
  Download,
  SkipForward,
  FileSignature,
  ShieldCheck,
  BarChart3,
} from "lucide-react";
import type { ReuniaoRealizada } from "../../../types/conselho";
import { etapaColors } from "../../../data/conselhoData";
import { baixarAta } from "../../../services/conselhoService";
import { baixarRelatorioPreConselhoPdf } from "../../../services/preConselhoService";
import { showAlert } from "../../ui/DialogProvider";

interface ListaHistoricoProps {
  filteredHistorico: ReuniaoRealizada[];
  origemIdsComFinal?: Set<number>;
  onAgendarFinal?: (conselhoId: number) => void;
  onAbrirAssinaturas?: (reuniao: ReuniaoRealizada) => void;
  onAbrirPreConselho?: (conselhoId: number) => void;
}

export function ListaHistorico({
  filteredHistorico,
  origemIdsComFinal,
  onAgendarFinal,
  onAbrirAssinaturas,
  onAbrirPreConselho,
}: ListaHistoricoProps) {
  return (
    <div className="space-y-3">
      {filteredHistorico.map((r) => {
        const ehPreConselho = r.etapa === "Pré-Conselho";
        const etapaCfg =
          etapaColors[r.etapa] ?? etapaColors["Intermediário"];
        const todasAssinadas =
          r.presentesCount > 0 && r.assinaturasCount >= r.presentesCount;
        const pendenteUsuario = r.usuarioPodeAssinar && !r.usuarioJaAssinou;

        return (
          <div
            key={r.id}
            className="bg-card rounded-xl border border-border overflow-hidden hover:shadow-sm transition-shadow"
            style={{ borderLeft: ehPreConselho ? "4px solid #0d9488" : "4px solid #22c55e" }}
          >
            <div className="p-4 flex items-center gap-4 flex-wrap md:flex-nowrap">
              <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                {ehPreConselho ? (
                  <BarChart3 size={16} className="text-teal-700" />
                ) : (
                  <CheckCircle2 size={16} className="text-emerald-600" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full border"
                    style={{
                      background: etapaCfg.bg,
                      color: etapaCfg.text,
                      borderColor: etapaCfg.border,
                    }}
                  >
                    {r.etapa}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    {ehPreConselho ? "Coleta Encerrada" : "Concluído"}
                  </span>
                  {!ehPreConselho && r.presentesCount > 0 && (
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                        todasAssinadas
                          ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                          : "text-amber-700 bg-amber-50 border-amber-200"
                      }`}
                    >
                      Assinaturas: {r.assinaturasCount}/{r.presentesCount}
                    </span>
                  )}
                  {!ehPreConselho && r.usuarioJaAssinou && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <ShieldCheck size={11} />
                      Assinada por você
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-foreground truncate">
                  {r.titulo}
                </p>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar size={10} /> {r.data}
                  </span>
                  {!ehPreConselho && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Users size={10} /> {r.presentesCount} presente(s) de {r.docentes} convocado(s)
                    </span>
                  )}
                  {!ehPreConselho && r.ata && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <FileText size={10} /> {r.ata}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {ehPreConselho ? (
                  <>
                    {onAbrirPreConselho && (
                      <button
                        type="button"
                        onClick={() => onAbrirPreConselho(r.id)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90"
                        style={{ background: "var(--primary)" }}
                      >
                        <BarChart3 size={13} />
                        Ver Resultados e Gráficos
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        baixarRelatorioPreConselhoPdf(r.id).catch((err) =>
                          showAlert({
                            title: "Não foi possível gerar o relatório",
                            message: err.message,
                            variant: "error",
                          })
                        )
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                    >
                      <Download size={12} />
                      Relatório (PDF)
                    </button>
                  </>
                ) : (
                  <>
                    {onAbrirAssinaturas && (
                      <button
                        onClick={() => onAbrirAssinaturas(r)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          pendenteUsuario
                            ? "text-white shadow-sm hover:opacity-90"
                            : "border border-border text-foreground hover:bg-muted"
                        }`}
                        style={pendenteUsuario ? { background: "var(--primary)" } : undefined}
                      >
                        <FileSignature size={12} />
                        {pendenteUsuario
                          ? "Assinar Ata"
                          : r.usuarioJaAssinou
                            ? "Ver Assinaturas"
                            : "Assinaturas"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        baixarAta(r.id).catch((err) =>
                          showAlert({ title: "Não foi possível emitir a ata", message: err.message, variant: "error" })
                        )
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                    >
                      <Download size={12} />
                      Baixar Ata (PDF)
                    </button>
                  </>
                )}
                {r.etapa !== "Final" && !ehPreConselho && onAgendarFinal && !origemIdsComFinal?.has(r.id) && (
                  <button
                    type="button"
                    onClick={() => onAgendarFinal(r.id)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90"
                    style={{ background: "var(--primary)" }}
                  >
                    <SkipForward size={12} />
                    Agendar Conselho Final
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
