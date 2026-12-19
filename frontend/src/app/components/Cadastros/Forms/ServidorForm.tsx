import React from "react";
import type { Servidor } from "../../../types/cadastros";
import {
  FLabel,
  FInput,
  FSelect,
  FRow,
  CreatableTagInput,
  MultiSelectPills,
} from "../../ui/FormPrimitives";

export interface ServidorFormData extends Partial<Servidor> {
  disciplinas?: string[];
  cursoCoord?: string;
}

interface FormProps {
  formData: ServidorFormData;
  onChange: (data: ServidorFormData) => void;
  isEdit?: boolean;
  cargosOptions?: string[];
  disciplinasOptions?: string[];
  cursosOptions?: string[];
  allFuncoesOptions?: string[];
}

export const ServidorForm: React.FC<FormProps> = ({
  formData,
  onChange,
  isEdit = false,
  cargosOptions = [],
  disciplinasOptions = [],
  cursosOptions = [],
  allFuncoesOptions = [],
}) => {
  const handleCargoChange = (cargo: string) => {
    onChange({
      ...formData,
      cargo,
      disciplinas: [],
      cursoCoord: "",
      funcoes: [],
    });
  };

  return (
    <div className="space-y-4">
      <FRow>
        <div>
          <FLabel>SIAPE</FLabel>
          <FInput
            value={formData.siape || ""}
            onChange={(v) => onChange({ ...formData, siape: v })}
            placeholder="0000000"
            mono
            disabled={isEdit}
          />
        </div>
        <div>
          <FLabel>Cargo / Perfil</FLabel>
          <FSelect
            value={formData.cargo || ""}
            onChange={handleCargoChange}
            placeholder="Selecionar cargo..."
            options={cargosOptions}
          />
        </div>
      </FRow>

      <div>
        <FLabel>Nome Completo</FLabel>
        <FInput
          value={formData.nome || ""}
          onChange={(v) => onChange({ ...formData, nome: v })}
          placeholder="Nome completo do servidor"
        />
      </div>

      <div>
        <FLabel>E-mail Institucional</FLabel>
        <FInput
          type="email"
          value={formData.email || ""}
          onChange={(v) => onChange({ ...formData, email: v })}
          placeholder="nome@ifsc.edu.br"
        />
      </div>

      <div>
        <FLabel required={!isEdit}>{isEdit ? "Nova Senha" : "Senha Inicial"}</FLabel>
        <FInput
          type="password"
          value={formData.password || ""}
          onChange={(v) => onChange({ ...formData, password: v })}
          placeholder={isEdit ? "Deixe em branco para manter a senha atual" : "Mínimo de 6 caracteres"}
        />
      </div>

      {formData.cargo === "Professor" && (
        <div>
          <FLabel>Disciplinas Lecionadas</FLabel>
          <MultiSelectPills
            value={formData.disciplinas || []}
            onChange={(v) => onChange({ ...formData, disciplinas: v })}
            options={disciplinasOptions}
            placeholder="Selecionar disciplinas..."
            selectedLabel={(n) => `${n} disciplina(s) selecionada(s)`}
          />
        </div>
      )}

      {formData.cargo === "Coordenador de Curso" && (
        <div>
          <FLabel>Curso Coordenado</FLabel>
          <FSelect
            value={formData.cursoCoord || ""}
            onChange={(v) => onChange({ ...formData, cursoCoord: v })}
            placeholder="Selecionar curso..."
            options={cursosOptions}
          />
        </div>
      )}

      {(formData.cargo === "Equipe Pedagógica/NAE" ||
        formData.cargo === "Servidor Geral") && (
        <div>
          <FLabel>Função / Área</FLabel>
          <CreatableTagInput
            value={formData.funcoes || []}
            onChange={(v) => onChange({ ...formData, funcoes: v })}
            allTags={allFuncoesOptions}
            placeholder="Adicionar função ou área..."
          />
        </div>
      )}
    </div>
  );
};