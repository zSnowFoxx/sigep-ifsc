import { useState } from "react";
import { BookOpen, Plus, ExternalLink, X, Calendar, User, Link2 } from "lucide-react";
import type { EncItemData, RegistroDocente } from "../../../../types/conselho";
import { PaginationBar, usePagination } from "../../../ui/Pagination";

import { useDialogo } from "../../../../hooks/useDialogo";
interface RegistrosListaProps {
  registros: RegistroDocente[];
  encList?: EncItemData[];
  setNovoRegOpen: (open: boolean) => void;
  onOpenEncaminhamento?: (enc: EncItemData) => void;
}

export function RegistrosLista({
  registros,
  encList = [],
  setNovoRegOpen,
  onOpenEncaminhamento,
}: RegistrosListaProps) {
  const [detalhe, setDetalhe] = useState<RegistroDocente | null>(null);
  const dialogoRef = useDialogo(() => setDetalhe(null));
  const encVinculado = detalhe?.encId ? encList.find((e) => e.id === detalhe.encId) ?? null : null;
  const pag = usePagination(registros);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <BookOpen size={15} style={{ color: "var(--primary)" }} />
            Registros Docentes
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 ml-5">
            Ocorrências e situações relatadas pelos docentes sobre estudantes das turmas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNovoRegOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98]"
          style={{ background: "var(--primary)" }}
        >
          <Plus size={13} />Novo Registro
        </button>
      </div>

      {registros.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <BookOpen size={22} className="mx-auto mb-2 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">Nenhum registro docente criado.</p>
          <p className="text-xs text-muted-foreground mt-0.5">Clique em "Novo Registro" para criar o primeiro.</p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-border">
                  {["Título / Resumo", "Categoria", "Estudante", "Data", ""].map((col, i) => (
                    <th key={i} className={`px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap${i === 4 ? " w-32" : ""}`}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pag.pageItems.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0 hover:bg-[#f7f8fa] transition-colors">
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-foreground">{r.titulo}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ background: "var(--secondary)", color: "var(--primary)", borderColor: "var(--accent)" }}>
                        {r.categoria}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: "var(--secondary)", color: "var(--primary)" }}>
                          {r.aluno.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{r.aluno}</p>
                          <p className="text-xs text-muted-foreground" style={{ fontFamily: "monospace", fontSize: "11px" }}>{r.matricula}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-semibold text-foreground">{r.data}</span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setDetalhe(r)}
                        className="flex items-center gap-1.5 text-xs font-semibold transition-colors hover:underline whitespace-nowrap"
                        style={{ color: "var(--primary)" }}
                      >
                        Ver detalhes <ExternalLink size={11} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={pag.page}
            totalPages={pag.totalPages}
            totalItems={pag.totalItems}
            startIndex={pag.startIndex}
            endIndex={pag.endIndex}
            pageSize={pag.pageSize}
            onPageChange={pag.setPage}
            onPageSizeChange={pag.setPageSize}
            itemLabel="registros"
          />
        </div>
      )}

      {detalhe && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDetalhe(null)}
        >
          <div
            className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
            ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby="modal-registro-detalhe-titulo" onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-3">
              <div>
                <span
                  className="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border mb-1.5"
                  style={{ background: "var(--secondary)", color: "var(--primary)", borderColor: "var(--accent)" }}
                >
                  {detalhe.categoria}
                </span>
                <h3 id="modal-registro-detalhe-titulo" className="text-base font-bold text-foreground">{detalhe.titulo}</h3>
              </div>
              <button aria-label="Fechar"
                type="button"
                onClick={() => setDetalhe(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#f7f8fa] border border-border p-3">
                  <p className="text-muted-foreground mb-0.5">Estudante</p>
                  <p className="font-semibold text-foreground">{detalhe.aluno}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">{detalhe.matricula} · {detalhe.turma}</p>
                </div>
                <div className="rounded-lg bg-[#f7f8fa] border border-border p-3 space-y-1">
                  <p className="text-muted-foreground flex items-center gap-1"><User size={11} /> Docente</p>
                  <p className="font-semibold text-foreground">{detalhe.docente || "—"}</p>
                  <p className="text-muted-foreground flex items-center gap-1"><Calendar size={11} /> {detalhe.data}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                  Relato registrado
                </p>
                <div className="rounded-xl border border-border bg-[#f7f8fa] p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                  {detalhe.descricao}
                </div>
              </div>

              {encVinculado && onOpenEncaminhamento && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                      <Link2 size={11} /> Encaminhamento vinculado
                    </p>
                    <p className="text-xs font-bold text-foreground truncate">{encVinculado.titulo}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDetalhe(null);
                      onOpenEncaminhamento(encVinculado);
                    }}
                    className="text-xs font-semibold hover:underline shrink-0"
                    style={{ color: "var(--primary)" }}
                  >
                    Abrir
                  </button>
                </div>
              )}
            </div>
            <div className="px-6 py-3.5 border-t border-border bg-[#fafbfc] flex justify-end">
              <button
                type="button"
                onClick={() => setDetalhe(null)}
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
