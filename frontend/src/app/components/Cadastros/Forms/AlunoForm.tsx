import React from "react";
import type { Aluno } from "../../../types/cadastros";
import {
  FLabel,
  FInput,
  FRow,
  ToggleStatus,
  MultiSelectPills,
} from "../../ui/FormPrimitives";

interface FormProps {
  formData: Partial<Aluno>;
  onChange: (data: Partial<Aluno>) => void;
  turmasOptions: string[];
}

export const AlunoForm: React.FC<FormProps> = ({
  formData,
  onChange,
  turmasOptions,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <FLabel htmlFor="aluno-form-nome-completo-do-aluno">Nome Completo do Aluno</FLabel>
        <FInput id="aluno-form-nome-completo-do-aluno"
          value={formData.nome || ""}
          onChange={(v) => onChange({ ...formData, nome: v })}
          placeholder="Nome completo"
        />
      </div>

      <FRow>
        <div>
          <FLabel htmlFor="aluno-form-matricula">Matrícula</FLabel>
          <FInput id="aluno-form-matricula"
            value={formData.matricula || ""}
            onChange={(v) => onChange({ ...formData, matricula: v })}
            placeholder="202110806528"
            mono
          />
        </div>
        <div>
          <FLabel id="aluno-form-status-rotulo">Status</FLabel>
          <ToggleStatus rotuloId="aluno-form-status-rotulo"
            value={formData.status || "Ativo"}
            onChange={(v) => onChange({ ...formData, status: v })}
          />
        </div>
      </FRow>

      <div>
        <FLabel htmlFor="aluno-form-e-mail-institucional">E-mail Institucional</FLabel>
        <FInput id="aluno-form-e-mail-institucional"
          type="email"
          value={formData.email || ""}
          onChange={(v) => onChange({ ...formData, email: v })}
          placeholder="nome@aluno.ifsc.edu.br"
        />
      </div>

      <div>
        <FLabel htmlFor="aluno-form-turmas-vinculadas">Turmas Vinculadas</FLabel>
        <MultiSelectPills id="aluno-form-turmas-vinculadas"
          value={formData.turmas || []}
          onChange={(v) => onChange({ ...formData, turmas: v })}
          options={turmasOptions}
          placeholder="Selecionar turmas..."
        />
      </div>
    </div>
  );
};