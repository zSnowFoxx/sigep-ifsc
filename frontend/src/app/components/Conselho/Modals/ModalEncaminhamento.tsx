import { X, Send } from "lucide-react";
import { CATEGORIAS_REGISTRO } from "../../../data/conselhoData";
import type { Aluno } from "../../../types/conselho";
import type { ServidorRef } from "../../../services/conselhoService";
import { CustomSelect } from "../../ui/CustomSelect";
import { Button } from "../../ui/Button";


import { useDialogo } from "../../../hooks/useDialogo";
interface ModalEncaminhamentoProps {
  setNovoEncOpen: (open: boolean) => void;
  alunos: Aluno[];
  servidores: ServidorRef[];
  neMatricula: string;
  setNeMatricula: (matricula: string) => void;
  neTitulo: string;
  setNeTitulo: (titulo: string) => void;
  neCategoria: string;
  setNeCategoria: (categoria: string) => void;
  neServidorId: string;
  setNeServidorId: (id: string) => void;
  neDescricao: string;
  setNeDescricao: (descricao: string) => void;
  salvando: boolean;
  submitNovoEnc: () => void;
  erro?: string;
}

export default function ModalEncaminhamento({
  setNovoEncOpen,
  alunos,
  servidores,
  neMatricula,
  setNeMatricula,
  neTitulo,
  setNeTitulo,
  neCategoria,
  setNeCategoria,
  neServidorId,
  setNeServidorId,
  neDescricao,
  setNeDescricao,
  salvando,
  submitNovoEnc,
  erro,
}: ModalEncaminhamentoProps) {
  const dialogoRef = useDialogo(() => setNovoEncOpen(false));
  const neTurma = alunos.find((a) => a.matricula === neMatricula)?.turma ?? "";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNovoEncOpen(false)}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-lg" ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby="modal-novo-encaminhamento-titulo" onClick={(e) => e.stopPropagation()}>

        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Encaminhamentos · Novo</p>
            <h2 id="modal-novo-encaminhamento-titulo" className="text-base font-bold text-foreground mt-0.5">Novo Encaminhamento</h2>
          </div>
          <button aria-label="Fechar" onClick={() => setNovoEncOpen(false)} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-encaminhamento-estudante" className="block text-xs font-semibold text-foreground mb-1.5">Estudante <span className="text-red-500">*</span></label>
              <CustomSelect id="modal-encaminhamento-estudante"
                value={neMatricula}
                onChange={setNeMatricula}
                placeholder="— Selecione —"
                className="w-full"
                triggerClassName="px-3 py-2.5 text-sm rounded-lg bg-[#f7f8fa]"
                options={[
                  { value: "", label: "— Selecione —" },
                  ...alunos.map((a) => ({ value: a.matricula, label: a.nome })),
                ]}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">Turma</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-border bg-muted text-sm text-muted-foreground">
                {neTurma || <span className="italic">Automática</span>}
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="modal-encaminhamento-titulo" className="block text-xs font-semibold text-foreground mb-1.5">Título <span className="text-red-500">*</span></label>
            <input id="modal-encaminhamento-titulo" type="text" value={neTitulo} onChange={(e) => setNeTitulo(e.target.value)} placeholder="Título do encaminhamento..." className="w-full text-sm px-3 py-2.5 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary placeholder:text-muted-foreground transition-all" />
          </div>
          <div>
            <label htmlFor="modal-encaminhamento-categoria" className="block text-xs font-semibold text-foreground mb-1.5">Categoria <span className="text-red-500">*</span></label>
            <CustomSelect id="modal-encaminhamento-categoria"
              value={neCategoria}
              onChange={setNeCategoria}
              placeholder="— Selecione —"
              className="w-full"
              triggerClassName="px-3 py-2.5 text-sm rounded-lg bg-[#f7f8fa]"
              options={[
                { value: "", label: "— Selecione —" },
                ...CATEGORIAS_REGISTRO.map((c) => ({ value: c, label: c })),
              ]}
            />
          </div>
          <div>
            <label htmlFor="modal-encaminhamento-servidor-responsavel" className="block text-xs font-semibold text-foreground mb-1.5">Servidor responsável</label>
            <CustomSelect id="modal-encaminhamento-servidor-responsavel"
              value={neServidorId}
              onChange={setNeServidorId}
              placeholder="— Selecione —"
              className="w-full"
              triggerClassName="px-3 py-2.5 text-sm rounded-lg bg-[#f7f8fa]"
              options={[
                { value: "", label: "— Selecione —" },
                ...servidores.map((s) => ({ value: String(s.id), label: s.nome })),
              ]}
            />
          </div>
          <div>
            <label htmlFor="modal-encaminhamento-descricao" className="block text-xs font-semibold text-foreground mb-1.5">Descrição</label>
            <textarea id="modal-encaminhamento-descricao" rows={3} value={neDescricao} onChange={(e) => setNeDescricao(e.target.value)} placeholder="Descreva o contexto e o objetivo do encaminhamento..." className="w-full text-sm px-3 py-2.5 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-none placeholder:text-muted-foreground transition-all" />
          </div>
        </div>

        {erro && <p role="alert" className="px-6 pb-3 text-xs font-semibold text-red-600">{erro}</p>}

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          <Button variant="secondary" onClick={() => setNovoEncOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={submitNovoEnc}
            loading={salvando}
            disabled={!neMatricula || !neTitulo.trim() || !neCategoria}
          >
            <Send size={13} />
            {salvando ? "Salvando..." : "Criar Encaminhamento"}
          </Button>
        </div>
      </div>
    </div>
  );
}