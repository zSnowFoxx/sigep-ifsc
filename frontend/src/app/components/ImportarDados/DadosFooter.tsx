import { ShieldCheck } from "lucide-react";
import type { ImportState, SyncState } from "../../types/importarDados";

interface DadosFooterProps {
  showProgress: boolean;
  overallProgress: number;
  syncState: SyncState;
  importState: ImportState;
  onClose: () => void;
}

export default function DadosFooter({
  showProgress,
  overallProgress,
  syncState,
  importState,
  onClose,
}: DadosFooterProps) {
  const statusLabel =
    syncState === "syncing"
      ? "Sincronizando com o servidor"
      : importState === "importing"
      ? "Importando planilha"
      : syncState === "success"
      ? "Sincronização concluída"
      : importState === "success"
      ? "Importação concluída"
      : "";

  return (
    <div className="px-6 py-4 border-t border-border bg-[#f7f8fa] shrink-0">
      <div className="flex items-center gap-4">
        <div className="flex-1 space-y-1">
          {showProgress ? (
            <>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-foreground">
                  {statusLabel}
                </span>
                <span
                  className="text-xs font-bold"
                  style={{
                    color:
                      overallProgress === 100 ? "#22c55e" : "var(--primary)",
                  }}
                >
                  {overallProgress}%
                </span>
              </div>
              <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-1.5 rounded-full transition-all duration-500"
                  style={{
                    width: `${overallProgress}%`,
                    background:
                      overallProgress === 100 ? "#22c55e" : "var(--primary)",
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck size={12} style={{ color: "var(--primary)" }} />
              Todos os dados são processados com criptografia e registrados no
              log de auditoria do sistema.
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          className="px-5 py-2 text-sm font-semibold rounded-lg border border-border text-foreground hover:bg-muted transition-colors shrink-0"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}