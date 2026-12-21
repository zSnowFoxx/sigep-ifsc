import { useState } from "react";
import { FileDown } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";
import { showAlert } from "./DialogProvider";
import { baixarRelatorio, type ParametrosRelatorio } from "../../services/relatoriosService";

interface BotaoRelatorioPdfProps {
  // Caminho depois de /relatorios/ (ex.: "encaminhamentos" ou "encaminhamentos/12").
  caminho: string;
  params?: ParametrosRelatorio;
  nomeArquivo: string;
  rotulo?: string;
  titulo?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

// Botão padrão para emitir relatórios em PDF do SIGEP.
export function BotaoRelatorioPdf({
  caminho,
  params,
  nomeArquivo,
  rotulo = "Relatório PDF",
  titulo = "Emitir relatório em PDF",
  variant = "secondary",
  size = "md",
  className,
}: BotaoRelatorioPdfProps) {
  const [emitindo, setEmitindo] = useState(false);

  const emitir = async () => {
    setEmitindo(true);
    try {
      await baixarRelatorio(caminho, params, nomeArquivo);
    } catch (err) {
      showAlert({
        title: "Não foi possível emitir o relatório",
        message: err instanceof Error ? err.message : "Tente novamente em instantes.",
        variant: "error",
      });
    } finally {
      setEmitindo(false);
    }
  };

  return (
    <Button variant={variant} size={size} loading={emitindo} onClick={emitir} title={titulo} className={className}>
      {!emitindo && <FileDown size={size === "sm" ? 12 : 14} />}
      {rotulo}
    </Button>
  );
}
