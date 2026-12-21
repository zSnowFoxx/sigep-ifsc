import { Users, CheckCircle, Circle, X } from "lucide-react";
import type { Professor } from "../../../../types/conselho";

interface ParticipantesListaProps {
  professores: Professor[];
  onTogglePresenca: (index: number) => void;
  onRemoverParticipante?: (usuarioId: number) => void;
}

export function ParticipantesLista({
  professores,
  onTogglePresenca,
  onRemoverParticipante,
}: ParticipantesListaProps) {
  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="px-5 py-3 border-b border-border flex items-center gap-2">
        <Users size={14} style={{ color: "var(--primary)" }} />
        <h2 className="text-sm font-semibold text-foreground">Lista de Participantes</h2>
        <p className="text-xs text-muted-foreground ml-auto">Marque quem está presente</p>
      </div>
      {professores.length === 0 ? (
        <p className="px-5 py-8 text-xs text-muted-foreground text-center">
          Nenhum participante convocado para este conselho.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {professores.map((p, i) => {
            const isPresent = p.presente;
            const initials = p.nome
              .split(" ")
              .filter((n) => n.length > 2)
              .slice(0, 2)
              .map((n) => n[0])
              .join("");

            return (
              <div
                key={p.usuarioId}
                className="flex items-center gap-2 pr-5 hover:bg-[#f7f8fa] transition-colors"
              >
                {/* Caixa de seleção acessível: Tab chega a ela e Espaço alterna a presença. */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isPresent}
                  onClick={() => onTogglePresenca(i)}
                  className="flex-1 min-w-0 flex items-center gap-4 pl-5 py-3.5 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                >
                <div className="shrink-0">
                  {isPresent ? (
                    <CheckCircle size={18} style={{ color: "var(--primary)" }} />
                  ) : (
                    <Circle size={18} className="text-muted-foreground/30" />
                  )}
                </div>
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                  style={{
                    background: isPresent ? "var(--secondary)" : "var(--muted)",
                    color: isPresent ? "var(--primary)" : "var(--muted-foreground)",
                  }}
                >
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <span className={`block text-sm font-semibold ${isPresent ? "text-foreground" : "text-muted-foreground"}`}>
                    {p.nome}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {[p.cargo, p.disciplina !== "—" ? p.disciplina : ""].filter(Boolean).join(" · ")}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0 ${
                    isPresent
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-[#f7f8fa] text-muted-foreground border-border"
                  }`}
                >
                  {isPresent ? "Presente" : "Ausente"}
                </span>
                </button>
                {onRemoverParticipante && (
                  <button
                    type="button"
                    title="Remover participante da lista"
                    aria-label={`Remover ${p.nome} da lista de participantes`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoverParticipante(p.usuarioId);
                    }}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
