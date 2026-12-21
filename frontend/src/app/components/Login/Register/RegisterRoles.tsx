import { AlertTriangle, ArrowLeft } from "lucide-react";
import type { Role } from "../../../types/auth";
import { DisciplineTagInput } from "../../ui/DisciplineTagInput";
import { CreatableTagInput } from "../../ui/FormPrimitives";
import { CustomSelect } from "../../ui/CustomSelect";
import { GreenBtn } from "../../ui/GreenBtn";
import { OutlineBtn } from "../../ui/OutlineBtn";

interface RegisterRolesProps {
  role: Role | "";
  disciplines: string[];
  setDisciplines: (v: string[]) => void;
  course: string;
  setCourse: (v: string) => void;
  courseOptions: string[];
  funcaoOptions: string[];
  funcoes: string[];
  setFuncoes: (v: string[]) => void;
  loadingOptions: boolean;
  onNext: () => void;
  onBack: () => void;
}

// Cargos que não são Professor nem Coordenador informam funções/áreas de atuação.
export const usesFuncoes = (role: string) => !!role && role !== "Professor" && role !== "Coordenador de Curso";

export function RegisterRoles({
  role,
  disciplines,
  setDisciplines,
  course,
  setCourse,
  courseOptions,
  funcaoOptions,
  funcoes,
  setFuncoes,
  loadingOptions,
  onNext,
  onBack,
}: RegisterRolesProps) {
  const step3Valid = () => {
    if (role === "Professor") return disciplines.length > 0;
    if (role === "Coordenador de Curso") return !!course;
    if (usesFuncoes(role)) return funcoes.length > 0;
    return true;
  };

  return (
    <>
      <div>
        <p className="text-sm font-semibold text-gray-800 mb-1">
          Atribuição Acadêmica / Profissional
        </p>
        <p className="text-xs text-gray-500">
          {role === "Professor"
            ? "Selecione as disciplinas que você leciona no câmpus."
            : role === "Coordenador de Curso"
            ? "Indique o curso que você coordena."
            : "Informe as funções ou áreas de atuação no câmpus."}
        </p>
      </div>

      {role === "Professor" && (
        <div>
          <label htmlFor="register-roles-disciplinas-lecionadas" className="block text-xs font-semibold text-gray-700 mb-2">
            Disciplinas Lecionadas
          </label>
          <DisciplineTagInput id="register-roles-disciplinas-lecionadas" value={disciplines} onChange={setDisciplines} />
          {disciplines.length === 0 && (
            <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
              <AlertTriangle size={11} /> Adicione pelo menos uma disciplina para continuar.
            </p>
          )}
        </div>
      )}

      {role === "Coordenador de Curso" && (
        <div>
          <label htmlFor="register-roles-curso-coordenado" className="block text-xs font-semibold text-gray-700 mb-1.5">
            Curso Coordenado
          </label>
          <CustomSelect id="register-roles-curso-coordenado"
            value={course}
            onChange={setCourse}
            disabled={loadingOptions}
            placeholder={loadingOptions ? "Carregando cursos..." : "Selecione o curso..."}
            className="w-full"
            triggerClassName="px-3 py-2.5 text-sm rounded-xl bg-gray-50"
            triggerStyle={{ borderColor: "#e5e7eb", color: course ? "#111827" : "#9ca3af" }}
            options={[
              {
                value: "",
                label: loadingOptions ? "Carregando cursos..." : "Selecione o curso...",
              },
              ...courseOptions.map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>
      )}

      {usesFuncoes(role) && (
        <div>
          <label htmlFor="register-roles-funcao-area-de-atuacao" className="block text-xs font-semibold text-gray-700 mb-1.5">
            Função / Área de Atuação
          </label>
          <CreatableTagInput id="register-roles-funcao-area-de-atuacao"
            value={funcoes}
            onChange={setFuncoes}
            allTags={funcaoOptions}
            placeholder="Digite a função/área e pressione Enter..."
          />
          {funcoes.length === 0 && (
            <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
              <AlertTriangle size={11} /> Adicione pelo menos uma função ou área para continuar.
            </p>
          )}
        </div>
      )}

      <div className="flex gap-3">
        <OutlineBtn onClick={onBack}>
          <ArrowLeft size={14} /> Voltar
        </OutlineBtn>
        <GreenBtn type="button" onClick={onNext} disabled={!step3Valid()}>
          Continuar
        </GreenBtn>
      </div>
    </>
  );
}