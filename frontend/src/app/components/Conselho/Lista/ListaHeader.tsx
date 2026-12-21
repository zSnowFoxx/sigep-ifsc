import { BookOpen, Plus } from "lucide-react";
import { Button } from "../../ui/Button";
import { BotaoRelatorioPdf } from "../../ui/BotaoRelatorioPdf";

interface ListaHeaderProps {
  // Ausente para quem não pode gerenciar conselhos: o botão de criar some.
  onOpenCriarConselho?: () => void;
  // Período letivo selecionado (ano.semestre), usado como filtro do relatório em PDF.
  periodo?: string;
}

export function ListaHeader({ onOpenCriarConselho, periodo }: ListaHeaderProps) {
  return (
    <div className="bg-card border-b border-border px-6 py-4 shrink-0">
      <div className="flex items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookOpen size={16} style={{ color: "var(--primary)" }} />
            <h1 className="text-base font-bold text-foreground">
              Gestão de Conselhos de Classe
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Agende, retome ou consulte as atas das reuniões colegiadas
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <BotaoRelatorioPdf
            caminho="conselhos"
            params={{ periodo }}
            nomeArquivo={`relatorio-conselhos-${periodo || "geral"}.pdf`}
            titulo="Emitir a lista de conselhos em PDF"
          />
          {onOpenCriarConselho && (
            <Button variant="primary" onClick={onOpenCriarConselho} className="shrink-0">
              <Plus size={15} />
              Criar novo Conselho
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}