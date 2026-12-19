import { Users, UserCheck } from "lucide-react";
import type { TurmaData } from "../../../../types/conselho";
import { CustomSelect } from "../../../ui/CustomSelect";

interface DemandasTurmaProps {
  turmasData: TurmaData[];
  activeTurmaIdx: number;
  setActiveTurmaIdx: (idx: number) => void;
  currentTurmaD: TurmaData;
}

export function DemandasTurma({
  turmasData,
  activeTurmaIdx,
  setActiveTurmaIdx,
  currentTurmaD,
}: DemandasTurmaProps) {
  return (
    <div className="bg-card rounded-xl border border-border px-5 py-3.5 flex items-center gap-4 flex-wrap">
      {turmasData.length > 1 ? (
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Turma:</span>
          <CustomSelect
            value={String(activeTurmaIdx)}
            onChange={(v) => setActiveTurmaIdx(Number(v))}
            searchable={false}
            className="min-w-56"
            triggerClassName="px-3 py-1.5 text-sm font-semibold rounded-lg bg-[#f7f8fa]"
            triggerStyle={{ color: "var(--primary)" }}
            options={turmasData.map((t, i) => ({ value: String(i), label: t.nome }))}
          />
        </div>
      ) : (
        <span className="text-sm font-semibold" style={{ color: "var(--primary)" }}>{currentTurmaD.nome}</span>
      )}
      <div className="h-4 w-px bg-border shrink-0" />
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Users size={12} className="shrink-0" />
        {currentTurmaD.alunosList.length} alunos
      </span>
      <div className="h-4 w-px bg-border shrink-0" />
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <UserCheck size={12} className="shrink-0" />
        Coord.: <span className="font-semibold text-foreground ml-0.5">{currentTurmaD.coord}</span>
      </span>
      <span className="ml-auto text-xs text-muted-foreground">{currentTurmaD.semestre}</span>
    </div>
  );
}
