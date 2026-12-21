import { Calendar, HandHeart, Lock, Pencil, Plus, Trash2, User, X } from "lucide-react";
import { Button } from "../ui/Button";
import { BotaoRelatorioPdf } from "../ui/BotaoRelatorioPdf";
import {
  cursoSemestre,
  dataBr,
  rotuloModalidade,
  type AlunoSocial,
  type AtendimentoSocial,
} from "../../services/atendimentoSocialService";

import { useDialogo } from "../../hooks/useDialogo";
interface ModalHistoricoSocialProps {
  aluno: AlunoSocial | { id: number; nome: string; matricula: string };
  // Todos os atendimentos do aluno, do mais recente ao mais antigo.
  atendimentos: AtendimentoSocial[];
  // Atendimento a destacar (o clicado na lista).
  destaqueId?: number | null;
  onClose: () => void;
  onNovo: () => void;
  onEditar: (atendimento: AtendimentoSocial) => void;
  onExcluir: (atendimento: AtendimentoSocial) => void;
}

// Histórico de acompanhamento do aluno: todos os atendimentos sociais, com o conteúdo completo.
export default function ModalHistoricoSocial({
  aluno,
  atendimentos,
  destaqueId,
  onClose,
  onNovo,
  onEditar,
  onExcluir,
}: ModalHistoricoSocialProps) {
  const dialogoRef = useDialogo(onClose);
  const curso = atendimentos[0] ? cursoSemestre(atendimentos[0]) : "curso_nome" in aluno ? cursoSemestre(aluno) : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-historico-social"
        className="relative z-10 w-full flex flex-col bg-card rounded-2xl shadow-2xl"
        style={{ maxWidth: "720px", maxHeight: "92vh" }}
        ref={dialogoRef} onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 rounded-t-2xl flex items-center justify-between gap-3 shrink-0"
          style={{ background: "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)" }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <User size={17} color="white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/60 flex items-center gap-1">
                <Lock size={9} /> Histórico de acompanhamento social
              </p>
              <h2 id="titulo-historico-social" className="text-sm font-bold text-white truncate">
                {aluno.nome}
              </h2>
              <p className="text-xs text-white/70 truncate">
                <span className="font-mono">{aluno.matricula}</span>
                {curso && ` · ${curso}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-all shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 min-h-0">
          <div className="flex items-center justify-between gap-3 mb-4">
            <p className="text-xs text-muted-foreground">
              {atendimentos.length} atendimento{atendimentos.length !== 1 ? "s" : ""} registrado
              {atendimentos.length !== 1 ? "s" : ""}
            </p>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {atendimentos.length > 0 && (
                <BotaoRelatorioPdf
                  caminho="atendimentos-sociais"
                  params={{ alunoId: aluno.id }}
                  nomeArquivo={`historico-atendimento-social-${aluno.matricula || aluno.id}.pdf`}
                  rotulo="Histórico em PDF"
                  titulo="Emitir o histórico completo deste aluno em PDF (sigiloso)"
                  size="sm"
                />
              )}
              <Button size="sm" variant="outline" onClick={onNovo}>
                <Plus size={12} /> Novo atendimento para este aluno
              </Button>
            </div>
          </div>

          {atendimentos.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">Nenhum atendimento registrado.</p>
          ) : (
            <ol className="relative border-l-2 border-[#d6e4da] ml-2 space-y-4">
              {atendimentos.map((a) => (
                <li key={a.id} className="ml-5">
                  <span className="absolute -left-[7px] mt-4 w-3 h-3 rounded-full border-2 border-white bg-[#15622f]" />
                  <div
                    className={`rounded-xl border p-4 ${
                      a.id === destaqueId ? "border-[#15622f] ring-2 ring-[#15622f]/10" : "border-border"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                          <Calendar size={12} className="text-muted-foreground" />
                          {dataBr(a.data_atendimento)}
                        </span>
                        <span className="text-xs bg-[#f0f2f5] text-foreground px-2 py-0.5 rounded-md font-medium">
                          {rotuloModalidade(a.modalidade)}
                        </span>
                        <span className="text-xs bg-[#e8f0eb] text-[#0f4a23] px-2 py-0.5 rounded-full font-semibold">
                          {a.motivo === "Outros" && a.motivo_outro ? `Outros: ${a.motivo_outro}` : a.motivo}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Editar"
                          aria-label="Editar atendimento"
                          onClick={() => onEditar(a)}
                          className="p-1.5 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          title="Excluir"
                          aria-label="Excluir atendimento"
                          onClick={() => onExcluir(a)}
                          className="p-1.5 text-gray-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Descrição da demanda
                    </p>
                    <p className="mt-1 text-sm text-foreground whitespace-pre-wrap leading-relaxed">{a.descricao}</p>

                    {a.duvidas && (
                      <>
                        <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Dúvidas</p>
                        <p className="mt-1 text-sm text-foreground whitespace-pre-wrap leading-relaxed">{a.duvidas}</p>
                      </>
                    )}

                    <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
                      <HandHeart size={11} />
                      {a.servidor_nome ?? "Servidor removido"}
                      {a.turma_id !== null && ` · ${cursoSemestre(a)}`}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
