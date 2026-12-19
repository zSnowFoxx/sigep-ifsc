import { Layers, Plus } from "lucide-react";
import type { Status, Encaminhamento } from "../../types/encaminhamentos";
import { colConfig } from "../../data/encaminhamentosData";

interface EncaminhamentosHeaderProps {
  cards: Encaminhamento[];
  onNovoEncaminhamento?: () => void;
}

export default function EncaminhamentosHeader({
  cards,
  onNovoEncaminhamento,
}: EncaminhamentosHeaderProps) {
  const byStatus = (s: Status) => cards.filter((c) => c.status === s);

  return (
    <div className="bg-card border-b border-border px-6 py-4 shrink-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers size={16} style={{ color: "var(--primary)" }} />
            <h1 className="text-base font-bold text-foreground">
              Monitoramento de Encaminhamentos Pedagógicos
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Ciclo de vida das ações pedagógicas — triagem, acompanhamento e desfecho
          </p>
        </div>

        {/* Status summary badges + CTA */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {(["pendente", "andamento", "concluido"] as Status[]).map((s) => {
            const cfg = colConfig[s];
            const Icon = cfg.icon;
            const count = byStatus(s).length;
            return (
              <div
                key={s}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold"
                style={{ background: cfg.bg, borderColor: cfg.headerBg, color: cfg.color }}
              >
                <Icon size={13} />
                {cfg.label.split(" /")[0].split(" ")[0]}:&nbsp;
                <span className="font-bold">{count}</span>
              </div>
            );
          })}
          {onNovoEncaminhamento && (
            <button
              type="button"
              onClick={onNovoEncaminhamento}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: "var(--primary)" }}
            >
              <Plus size={14} />
              Novo Encaminhamento
            </button>
          )}
        </div>
      </div>
    </div>
  );
}