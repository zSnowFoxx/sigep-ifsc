import React from "react";
import { Database, Plus } from "lucide-react";

interface CadastrosHeaderProps {
  entityName: string;
  // Ausente para quem não pode alterar cadastros: no lugar do botão aparece o aviso de leitura.
  onOpenCreate?: () => void;
}

export const CadastrosHeader: React.FC<CadastrosHeaderProps> = ({ entityName, onOpenCreate }) => (
  <div className="bg-card border-b border-border px-6 py-4 shrink-0">
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Database size={16} style={{ color: "var(--primary)" }} />
          <h1 className="text-base font-bold text-foreground">Cadastros Institucionais</h1>
        </div>
        <p className="text-xs text-muted-foreground">
          Gerenciamento de dados de alunos, servidores, turmas, cursos, disciplinas e diários registrados no sistema
        </p>
      </div>
      {onOpenCreate ? (
        <button
          type="button"
          onClick={onOpenCreate}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm shrink-0 transition-all hover:opacity-90 active:scale-95"
          style={{ background: "var(--primary)" }}
        >
          <Plus size={15} /> Cadastrar Novo {entityName}
        </button>
      ) : (
        <span className="text-xs font-semibold text-muted-foreground bg-muted/60 border border-border px-3 py-2 rounded-xl shrink-0">
          Somente leitura · alterações feitas pela coordenação
        </span>
      )}
    </div>
  </div>
);