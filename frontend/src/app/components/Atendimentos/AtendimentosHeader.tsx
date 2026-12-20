import { HeartHandshake, Plus } from "lucide-react";
import { Button } from "../ui/Button";

interface AtendimentosHeaderProps {
  // Ausente sem atendimentos.registrar: o botão some.
  onNovoAtendimento?: () => void;
}

export default function AtendimentosHeader({
  onNovoAtendimento,
}: AtendimentosHeaderProps) {
  return (
    <div className="bg-card border-b border-border px-6 py-4 shrink-0">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <HeartHandshake size={16} style={{ color: "var(--primary)" }} />
            <h1 className="text-base font-bold text-foreground">
              Atendimentos e Acompanhamento Individual (NAE)
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Registro de intervenções pedagógicas, psicológicas e sociais
          </p>
        </div>
        {onNovoAtendimento && (
          <Button variant="primary" onClick={onNovoAtendimento} className="shrink-0">
            <Plus size={15} />
            Registrar Novo Atendimento
          </Button>
        )}
      </div>
    </div>
  );
}