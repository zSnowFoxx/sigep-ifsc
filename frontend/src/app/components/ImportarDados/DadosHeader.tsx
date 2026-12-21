import { X, Database } from "lucide-react";

interface DadosHeaderProps {
  onClose: () => void;
}

export default function DadosHeader({ onClose }: DadosHeaderProps) {
  return (
    <>
      <div
        className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0"
        style={{ background: "var(--primary)" }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
            <Database size={16} color="white" />
          </div>
          <div>
            <p className="text-xs text-white/60 font-medium">
              SIGEP · Gestão de Dados
            </p>
            <h2 id="modal-importar-titulo" className="text-sm font-bold text-white">
              Importação e Sincronização de Dados Acadêmicos
            </h2>
          </div>
        </div>
        <button aria-label="Fechar"
          onClick={onClose}
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <X size={16} color="white" />
        </button>
      </div>

      <div className="px-6 py-4 border-b border-border bg-[#f7f8fa] shrink-0">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Selecione o método de entrada para atualizar os registros de alunos,
          turmas, notas e frequências do{" "}
          <span className="font-semibold text-foreground">Câmpus Lages</span>.
          Os dados importados passarão por validação automática antes de serem
          persistidos no sistema.
        </p>
      </div>
    </>
  );
}