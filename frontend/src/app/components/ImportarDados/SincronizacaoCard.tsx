import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  WifiOff,
} from "lucide-react";
import { SYNC_META_INFO } from "../../data/importarDados";
import type {
  SyncState,
  UltimaSincronizacaoApi,
} from "../../types/importarDados";

interface SincronizacaoCardProps {
  syncState: SyncState;
  syncProgress: number;
  syncStep: string;
  syncErro: string;
  ultimaSync: UltimaSincronizacaoApi | null;
  onSync: () => void;
  apiDisponivel?: boolean;
}

export default function SincronizacaoCard({
  syncState,
  syncProgress,
  syncStep,
  syncErro,
  ultimaSync,
  onSync,
  apiDisponivel = false,
}: SincronizacaoCardProps) {
  return (
    <div
      className="flex flex-col rounded-xl border-2 overflow-hidden transition-all"
      style={{
        borderColor: !apiDisponivel
          ? "var(--border)"
          : syncState === "success"
            ? "#22c55e"
            : syncState === "error"
              ? "#ef4444"
              : "var(--primary)",
      }}
    >
      {/* Header do Card */}
      <div
        className="px-5 py-3.5 flex items-center gap-3"
        style={{ background: apiDisponivel ? "var(--secondary)" : "#f7f8fa" }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: apiDisponivel ? "var(--primary)" : "#9ca3af" }}
        >
          <WifiOff size={15} color="white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-foreground">
            Sincronização automática
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Integração direta com API do SIGAA.
          </p>
        </div>
        <span
          className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 border ${
            apiDisponivel
              ? "text-emerald-700 bg-emerald-50 border-emerald-200"
              : "text-amber-700 bg-amber-50 border-amber-200"
          }`}
        >
          {apiDisponivel ? "API Online" : "Não configurada"}
        </span>
      </div>

      {/* Corpo do Card */}
      <div className="flex-1 px-5 py-4 space-y-4">
        <p className="text-sm text-muted-foreground leading-relaxed">
          {apiDisponivel
            ? "Sincroniza os dados atualizados diretamente da API institucional do SIGAA."
            : "A sincronização automática via API do SIGAA ainda não está credenciada neste ambiente. Utilize a importação manual por planilha CSV ao lado para carregar turmas, alunos, notas e frequências."}
        </p>

        {syncState === "syncing" && (
          <div className="rounded-xl border border-border bg-[#f7f8fa] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <RefreshCw
                size={13}
                className="animate-spin"
                style={{ color: "var(--primary)" }}
              />
              <span
                className="text-xs font-semibold"
                style={{ color: "var(--primary)" }}
              >
                Sincronizando...
              </span>
            </div>
            <div className="w-full bg-border rounded-full h-2 overflow-hidden">
              <div
                className="h-2 rounded-full transition-all duration-500"
                style={{
                  width: `${syncProgress}%`,
                  background: "var(--primary)",
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{syncStep}</p>
          </div>
        )}

        {syncState === "success" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
            <CheckCircle2
              size={16}
              className="text-emerald-600 shrink-0 mt-0.5"
            />
            <div>
              <p className="text-sm font-semibold text-emerald-800">
                Sincronização concluída!
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Os registros foram atualizados.
              </p>
            </div>
          </div>
        )}

        {syncState === "error" && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3">
            <AlertTriangle
              size={16}
              className="text-red-600 shrink-0 mt-0.5"
            />
            <div>
              <p className="text-sm font-semibold text-red-800">
                Falha na conexão com a API
              </p>
              <p role="alert" className="text-xs text-red-700 mt-0.5">{syncErro}</p>
            </div>
          </div>
        )}

        {/* Lista de Informações Técnicas */}
        <div className="space-y-2">
          {SYNC_META_INFO.map((m, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-xs text-muted-foreground"
            >
              <m.icon
                size={12}
                className="shrink-0"
                style={{ color: apiDisponivel ? "var(--primary)" : "#9ca3af" }}
              />
              {m.text}
            </div>
          ))}
        </div>

        {/* Botão de Ação */}
        <button
          type="button"
          onClick={onSync}
          disabled={!apiDisponivel || syncState === "syncing" || syncState === "success"}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100"
          style={{
            background: !apiDisponivel
              ? "#6b7280"
              : syncState === "success"
                ? "#22c55e"
                : "var(--primary)",
          }}
        >
          {!apiDisponivel ? (
            <>Integração SIGAA pendente</>
          ) : syncState === "syncing" ? (
            <>
              <RefreshCw size={15} className="animate-spin" /> Sincronizando...
            </>
          ) : syncState === "success" ? (
            <>
              <CheckCircle2 size={15} /> Sincronizado com Sucesso
            </>
          ) : (
            <>
              <RefreshCw size={15} /> Sincronizar Agora
            </>
          )}
        </button>

        {/* Última Sincronização */}
        {ultimaSync && (
          <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
            <Clock size={11} />
            Última sincronização bem-sucedida:{" "}
            <strong>{ultimaSync.dataHora}</strong> por {ultimaSync.autor}
          </p>
        )}
      </div>
    </div>
  );
}
