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
import { Button } from "../../ui/Button";
import { PaginationBar, usePagination } from "../../ui/Pagination";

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
  const pag = usePagination(filteredHistorico, 10);

  return (
    <div className="space-y-3">
      {pag.pageItems.map((r) => {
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
                  <BarChart3 size={16} style={{ color: "var(--primary)" }} />
                ) : (
                  <CheckCircle2 size={16} style={{ color: "var(--primary)" }} />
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
                      <Button variant="primary" size="sm" onClick={() => onAbrirPreConselho(r.id)}>
                        <BarChart3 size={13} />
                        Ver Resultados e Gráficos
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        baixarRelatorioPreConselhoPdf(r.id).catch((err) =>
                          showAlert({
                            title: "Não foi possível gerar o relatório",
                            message: err.message,
                            variant: "error",
                          })
                        )
                      }
                    >
                      <Download size={12} />
                      Relatório (PDF)
                    </Button>
                  </>
                ) : (
                  <>
                    {onAbrirAssinaturas && (
                      <Button
                        variant={pendenteUsuario ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => onAbrirAssinaturas(r)}
                      >
                        <FileSignature size={12} />
                        {pendenteUsuario
                          ? "Assinar Ata"
                          : r.usuarioJaAssinou
                            ? "Ver Assinaturas"
                            : "Assinaturas"}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        baixarAta(r.id).catch((err) =>
                          showAlert({ title: "Não foi possível emitir a ata", message: err.message, variant: "error" })
                        )
                      }
                    >
                      <Download size={12} />
                      Baixar Ata (PDF)
                    </Button>
                  </>
                )}
                {r.etapa !== "Final" && !ehPreConselho && onAgendarFinal && !origemIdsComFinal?.has(r.id) && (
                  <Button variant="primary" size="sm" onClick={() => onAgendarFinal(r.id)}>
                    <SkipForward size={12} />
                    Agendar Conselho Final
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}
      {pag.totalItems > 0 && (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <PaginationBar
            page={pag.page}
            totalPages={pag.totalPages}
            totalItems={pag.totalItems}
            startIndex={pag.startIndex}
            endIndex={pag.endIndex}
            pageSize={pag.pageSize}
            onPageChange={pag.setPage}
            onPageSizeChange={pag.setPageSize}
            itemLabel="conselhos no histórico"
          />
        </div>
      )}
    </div>
  );
}
