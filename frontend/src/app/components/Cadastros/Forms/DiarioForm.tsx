import React from "react";
import type { Diario } from "../../../types/cadastros";
import {
  FLabel,
  FInput,
  FNumber,
  FSelect,
  FRow,
} from "../../ui/FormPrimitives";

interface FormProps {
  formData: Partial<Diario>;
  onChange: (data: Partial<Diario>) => void;
  disciplinasOptions: string[];
  turmasOptions: string[];
  professoresOptions: string[];
}

export const DiarioForm: React.FC<FormProps> = ({
  formData,
  onChange,
  disciplinasOptions,
  turmasOptions,
  professoresOptions,
}) => {
  return (
    <div className="space-y-4">
      <FRow>
        <div>
          <FLabel htmlFor="diario-form-codigo-do-diario">Código do Diário</FLabel>
          <FInput id="diario-form-codigo-do-diario"
            value={formData.codigo || ""}
            onChange={(v) => onChange({ ...formData, codigo: v })}
            placeholder="DIR-2026-99"
            mono
          />
        </div>
        <div>
          <FLabel htmlFor="diario-form-disciplina">Disciplina</FLabel>
          <FSelect id="diario-form-disciplina"
            value={formData.disciplina || ""}
            onChange={(v) => onChange({ ...formData, disciplina: v })}
            placeholder="Selecionar disciplina..."
            options={disciplinasOptions}
          />
        </div>
      </FRow>

      <FRow>
        <div>
          <FLabel htmlFor="diario-form-turma">Turma</FLabel>
          <FSelect id="diario-form-turma"
            value={formData.turma || ""}
            onChange={(v) => onChange({ ...formData, turma: v })}
            placeholder="Selecionar turma..."
            options={turmasOptions}
          />
        </div>
        <div>
          <FLabel htmlFor="diario-form-professor-responsavel">Professor Responsável</FLabel>
          <FSelect id="diario-form-professor-responsavel"
            value={formData.professor || ""}
            onChange={(v) => onChange({ ...formData, professor: v })}
            placeholder="Selecionar professor..."
            options={professoresOptions}
          />
        </div>
      </FRow>

      <FRow>
        <div>
          <FLabel htmlFor="diario-form-carga-horaria">Carga Horária</FLabel>
          <FInput id="diario-form-carga-horaria"
            value={formData.cargaHoraria || ""}
            onChange={(v) => onChange({ ...formData, cargaHoraria: v })}
            placeholder="Ex: 60h"
          />
        </div>
        <div>
          <FLabel htmlFor="diario-form-aulas-previstas">Aulas Previstas</FLabel>
          <FNumber id="diario-form-aulas-previstas"
            value={
              formData.aulasPrevistas !== undefined
                ? String(formData.aulasPrevistas)
                : ""
            }
            onChange={(v) => onChange({ ...formData, aulasPrevistas: v ? Number(v) : 0 })}
            placeholder="72"
          />
        </div>
      </FRow>
    </div>
  );
};