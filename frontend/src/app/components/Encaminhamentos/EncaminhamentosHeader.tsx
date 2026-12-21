import { Layers, Plus } from "lucide-react";
import type { Status, Encaminhamento } from "../../types/encaminhamentos";
import { colConfig } from "../../data/encaminhamentosData";
import { Button } from "../ui/Button";
import { BotaoRelatorioPdf } from "../ui/BotaoRelatorioPdf";
import type { ParametrosRelatorio } from "../../services/relatoriosService";

interface EncaminhamentosHeaderProps {
  cards: Encaminhamento[];
  onNovoEncaminhamento?: () => void;
  // Filtros aplicados na tela, repassados ao relatório em PDF.
  filtrosRelatorio?: ParametrosRelatorio;
}

export default function EncaminhamentosHeader({
  cards,
  onNovoEncaminhamento,
  filtrosRelatorio,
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
          <BotaoRelatorioPdf
            caminho="encaminhamentos"
            params={filtrosRelatorio}
            nomeArquivo="relatorio-encaminhamentos.pdf"
            titulo="Emitir a lista de encaminhamentos em PDF com os filtros aplicados"
          />
          {onNovoEncaminhamento && (
            <Button variant="primary" onClick={onNovoEncaminhamento}>
              <Plus size={15} />
              Novo Encaminhamento
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}