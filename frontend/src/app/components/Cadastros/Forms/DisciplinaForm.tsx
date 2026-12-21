import React from "react";
import type { Disciplina } from "../../../types/cadastros";
import { FLabel, FInput, FSelect, FRow } from "../../ui/FormPrimitives";
import { FASES } from "../../../data/cadastrosData";

interface FormProps {
  formData: Partial<Disciplina>;
  onChange: (data: Partial<Disciplina>) => void;
  cursosOptions: string[];
}

export const DisciplinaForm: React.FC<FormProps> = ({
  formData,
  onChange,
  cursosOptions,
}) => {
  return (
    <div className="space-y-4">
      <FRow>
        <div>
          <FLabel htmlFor="disciplina-form-sigla">Sigla</FLabel>
          <FInput id="disciplina-form-sigla"
            value={formData.sigla || ""}
            onChange={(v) => onChange({ ...formData, sigla: v.toUpperCase() })}
            placeholder="ALG"
            mono
          />
        </div>
        <div>
          <FLabel htmlFor="disciplina-form-fase-de-oferta">Fase de Oferta</FLabel>
          <FSelect id="disciplina-form-fase-de-oferta"
            value={formData.faseOferta || ""}
            onChange={(v) => onChange({ ...formData, faseOferta: v })}
            placeholder="Selecionar fase..."
            options={FASES}
          />
        </div>
      </FRow>

      <div>
        <FLabel htmlFor="disciplina-form-codigo">Código</FLabel>
        <FInput id="disciplina-form-codigo"
          value={formData.codigo || ""}
          onChange={(v) => onChange({ ...formData, codigo: v.toUpperCase() })}
          placeholder="Ex: BSI1001"
          mono
        />
      </div>

      <div>
        <FLabel htmlFor="disciplina-form-nome-da-disciplina">Nome da Disciplina</FLabel>
        <FInput id="disciplina-form-nome-da-disciplina"
          value={formData.nome || ""}
          onChange={(v) => onChange({ ...formData, nome: v })}
          placeholder="Ex: Algoritmos e Programação"
        />
      </div>

      <FRow>
        <div>
          <FLabel htmlFor="disciplina-form-carga-horaria">Carga Horária</FLabel>
          <FInput id="disciplina-form-carga-horaria"
            value={formData.cargaHoraria || ""}
            onChange={(v) => onChange({ ...formData, cargaHoraria: v })}
            placeholder="Ex: 60h"
          />
        </div>
        <div>
          <FLabel htmlFor="disciplina-form-curso-vinculado">Curso Vinculado</FLabel>
          <FSelect id="disciplina-form-curso-vinculado"
            value={formData.curso || ""}
            onChange={(v) => onChange({ ...formData, curso: v })}
            placeholder="Selecionar curso..."
            options={cursosOptions}
          />
        </div>
      </FRow>
    </div>
  );
};