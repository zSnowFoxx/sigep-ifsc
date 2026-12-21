import React, { useState } from "react";
import type { Curso, PeriodoOption } from "../../../types/cadastros";
import {
  FLabel,
  FInput,
  FNumber,
  FSelect,
  FRow,
  MultiSelectPills,
} from "../../ui/FormPrimitives";

interface FormProps {
  formData: Partial<Curso>;
  onChange: (data: Partial<Curso>) => void;
  servidoresOptions: string[];
  pedagogicosOptions?: string[];
  periodosList?: PeriodoOption[];
  initialPeriodoId?: number | null;
}

export const CursoForm: React.FC<FormProps> = ({
  formData,
  onChange,
  servidoresOptions,
  pedagogicosOptions = [],
  periodosList = [],
  initialPeriodoId = null,
}) => {
  const defaultPeriodoId =
    initialPeriodoId ?? periodosList.find((p) => p.ativo)?.id ?? periodosList[0]?.id ?? 0;
  const [selectedPeriodoId, setSelectedPeriodoId] = useState<number>(defaultPeriodoId);

  const activePeriodoId =
    periodosList.some((p) => p.id === selectedPeriodoId) ? selectedPeriodoId : defaultPeriodoId;

  const porPeriodo = formData.pedagogicoPorPeriodo ?? {};
  const selecionadosNoPeriodo = activePeriodoId ? (porPeriodo[activePeriodoId] ?? []) : [];

  const handleChangePedagogicos = (nomes: string[]) => {
    if (!activePeriodoId) return;
    onChange({
      ...formData,
      pedagogicoPorPeriodo: {
        ...porPeriodo,
        [activePeriodoId]: nomes,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <FLabel htmlFor="curso-form-nome-do-curso">Nome do Curso</FLabel>
        <FInput id="curso-form-nome-do-curso"
          value={formData.nome || ""}
          onChange={(v) => onChange({ ...formData, nome: v })}
          placeholder="Ex: Técnico em Desenvolvimento de Sistemas"
        />
      </div>

      <FRow>
        <div>
          <FLabel htmlFor="curso-form-tipo">Tipo</FLabel>
          <FSelect id="curso-form-tipo"
            value={formData.tipo || ""}
            onChange={(v) => onChange({ ...formData, tipo: v })}
            placeholder="Selecionar tipo..."
            options={["Técnico", "Superior", "Pós-Graduação"]}
          />
        </div>
        <div>
          <FLabel htmlFor="curso-form-grau">Grau</FLabel>
          <FSelect id="curso-form-grau"
            value={formData.grau || ""}
            onChange={(v) => onChange({ ...formData, grau: v })}
            placeholder="Selecionar grau..."
            options={[
              "Integrado ao EM",
              "Concomitante",
              "Subsequente",
              "Bacharelado",
              "Licenciatura",
              "Tecnólogo",
            ]}
          />
        </div>
      </FRow>

      <FRow>
        <div>
          <FLabel htmlFor="curso-form-modalidade">Modalidade</FLabel>
          <FSelect id="curso-form-modalidade"
            value={formData.modalidade || ""}
            onChange={(v) => onChange({ ...formData, modalidade: v })}
            placeholder="Selecionar modalidade..."
            options={["Presencial", "EAD", "Semipresencial"]}
          />
        </div>
        <div>
          <FLabel htmlFor="curso-form-codigo-ppc">Código PPC</FLabel>
          <FInput id="curso-form-codigo-ppc"
            value={formData.ppc || ""}
            onChange={(v) => onChange({ ...formData, ppc: v })}
            placeholder="Ex: 2023"
            mono
          />
        </div>
      </FRow>

      <FRow>
        <div>
          <FLabel htmlFor="curso-form-quantidade-de-fases">Quantidade de Fases</FLabel>
          <FNumber id="curso-form-quantidade-de-fases"
            value={formData.fases !== undefined ? String(formData.fases) : ""}
            onChange={(v) => onChange({ ...formData, fases: v ? Number(v) : 0 })}
            placeholder="4"
          />
        </div>
        <div>
          <FLabel htmlFor="curso-form-codigo-do-curso">Código do Curso</FLabel>
          <FInput id="curso-form-codigo-do-curso"
            value={formData.codigo || ""}
            onChange={(v) => onChange({ ...formData, codigo: v.toUpperCase() })}
            placeholder="Ex: BSI"
            mono
          />
        </div>
      </FRow>

      <div>
        <FLabel htmlFor="curso-form-coordenador-responsavel">Coordenador Responsável</FLabel>
        <FSelect id="curso-form-coordenador-responsavel"
          value={formData.coordenador || ""}
          onChange={(v) => onChange({ ...formData, coordenador: v })}
          placeholder="Selecionar coordenador..."
          options={servidoresOptions}
        />
      </div>

      {periodosList.length > 0 && (
        <div className="rounded-xl border border-border bg-[#fafbfc] p-4 space-y-3">
          <div>
            <p className="text-xs font-bold text-foreground uppercase tracking-wide">
              Equipe Pedagógica por Semestre
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Servidores da Equipe Pedagógica/NAE vinculados a este curso serão convocados automaticamente nos conselhos de classe do semestre selecionado.
            </p>
          </div>
          <FRow>
            <div>
              <FLabel htmlFor="curso-form-semestre-periodo-letivo">Semestre / Período Letivo</FLabel>
              <FSelect id="curso-form-semestre-periodo-letivo"
                value={activePeriodoId ? String(activePeriodoId) : ""}
                onChange={(v) => setSelectedPeriodoId(Number(v))}
                placeholder="Selecionar semestre..."
                options={periodosList.map((p) => ({
                  value: String(p.id),
                  label: p.ativo ? `${p.label} (Ativo)` : p.label,
                }))}
              />
            </div>
            <div>
              <FLabel htmlFor="curso-form-membros-da-equipe-pedagogica">Membros da Equipe Pedagógica</FLabel>
              <MultiSelectPills id="curso-form-membros-da-equipe-pedagogica"
                value={selecionadosNoPeriodo}
                onChange={handleChangePedagogicos}
                options={pedagogicosOptions}
                placeholder="Selecionar membros..."
                selectedLabel={(n) => `${n} servidor(es) vinculado(s)`}
              />
            </div>
          </FRow>
        </div>
      )}
    </div>
  );
};