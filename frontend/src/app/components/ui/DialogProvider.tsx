import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useDialogo } from "../../hooks/useDialogo";

export type DialogVariant = "info" | "success" | "warning" | "error" | "danger";

export interface AlertOptions {
  title?: string;
  message: string;
  variant?: Exclude<DialogVariant, "danger">;
  buttonLabel?: string;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  variant?: DialogVariant;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface ActiveDialog {
  kind: "alert" | "confirm";
  title: string;
  message: string;
  variant: DialogVariant;
  confirmLabel: string;
  cancelLabel: string;
  resolve: (value: boolean) => void;
  // Atribuído pelo provider: cada caixa da fila monta um painel novo (foco e Esc corretos).
  id?: number;
}

let sequencia = 0;

type EnqueueFn = (dialog: ActiveDialog) => void;

let enqueueDialog: EnqueueFn | null = null;

export function showAlert(input: string | AlertOptions): Promise<void> {
  const opts: AlertOptions = typeof input === "string" ? { message: input } : input;
  const variant = opts.variant ?? "error";
  const defaultTitle =
    variant === "error"
      ? "Não foi possível concluir"
      : variant === "warning"
        ? "Atenção"
        : variant === "success"
          ? "Concluído"
          : "Aviso";

  return new Promise((resolve) => {
    if (!enqueueDialog) {
      resolve();
      return;
    }
    enqueueDialog({
      kind: "alert",
      title: opts.title ?? defaultTitle,
      message: opts.message,
      variant,
      confirmLabel: opts.buttonLabel ?? "Entendi",
      cancelLabel: "",
      resolve: () => resolve(),
    });
  });
}

export function showConfirm(input: string | ConfirmOptions): Promise<boolean> {
  const opts: ConfirmOptions = typeof input === "string" ? { message: input } : input;
  const variant = opts.variant ?? "warning";
  const defaultTitle = variant === "danger" ? "Confirmar exclusão" : "Confirmar ação";

  return new Promise((resolve) => {
    if (!enqueueDialog) {
      resolve(false);
      return;
    }
    enqueueDialog({
      kind: "confirm",
      title: opts.title ?? defaultTitle,
      message: opts.message,
      variant,
      confirmLabel: opts.confirmLabel ?? (variant === "danger" ? "Excluir" : "Confirmar"),
      cancelLabel: opts.cancelLabel ?? "Cancelar",
      resolve,
    });
  });
}

const VARIANT_CONFIG: Record<
  DialogVariant,
  {
    icon: React.ElementType;
    iconBg: string;
    iconColor: string;
    stripColor: string;
    confirmBg: string;
  }
> = {
  info: {
    icon: Info,
    iconBg: "bg-emerald-50 border-emerald-200",
    iconColor: "text-emerald-700",
    stripColor: "#15622f",
    confirmBg: "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)",
  },
  success: {
    icon: CheckCircle2,
    iconBg: "bg-emerald-50 border-emerald-200",
    iconColor: "text-emerald-700",
    stripColor: "#16a34a",
    confirmBg: "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)",
  },
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-amber-50 border-amber-200",
    iconColor: "text-amber-600",
    stripColor: "#d97706",
    confirmBg: "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)",
  },
  error: {
    icon: AlertCircle,
    iconBg: "bg-red-50 border-red-200",
    iconColor: "text-red-600",
    stripColor: "#dc2626",
    confirmBg: "linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)",
  },
  danger: {
    icon: AlertTriangle,
    iconBg: "bg-red-50 border-red-200",
    iconColor: "text-red-600",
    stripColor: "#dc2626",
    confirmBg: "linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)",
  },
};

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<ActiveDialog[]>([]);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const current = queue[0] ?? null;

  useEffect(() => {
    enqueueDialog = (dialog) => setQueue((prev) => [...prev, { ...dialog, id: ++sequencia }]);
    return () => {
      enqueueDialog = null;
    };
  }, []);

  const closeCurrent = (result: boolean) => {
    setQueue((prev) => {
      const [head, ...rest] = prev;
      if (head) head.resolve(result);
      return rest;
    });
  };

  // Foco no botão principal, Tab preso na caixa e Esc fechando só a janela do topo.
  const dialogoRef = useDialogo(() => closeCurrent(false));

  const cfg = current ? VARIANT_CONFIG[current.variant] : null;
  const Icon = cfg?.icon ?? Info;

  return (
    <>
      {children}
      {current &&
        cfg &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
            onClick={() => closeCurrent(false)}
          >
            <div
              key={current.id}
              ref={dialogoRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="sigep-dialog-title"
              aria-describedby="sigep-dialog-message"
              className="relative w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1.5 w-full" style={{ background: cfg.stripColor }} />

              <div className="px-6 pt-5 pb-5">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${cfg.iconBg}`}
                  >
                    <Icon size={20} className={cfg.iconColor} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2
                      id="sigep-dialog-title"
                      className="text-base font-bold text-foreground leading-snug"
                    >
                      {current.title}
                    </h2>
                    <p id="sigep-dialog-message" className="text-sm text-muted-foreground mt-1.5 leading-relaxed whitespace-pre-line">
                      {current.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => closeCurrent(false)}
                    aria-label="Fechar"
                    className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="px-6 py-3.5 border-t border-border bg-[#fafbfc] flex items-center justify-end gap-2.5">
                {current.kind === "confirm" && (
                  <button
                    type="button"
                    onClick={() => closeCurrent(false)}
                    className="px-4 py-2 text-sm font-semibold rounded-xl border border-border text-foreground hover:bg-muted transition-colors"
                  >
                    {current.cancelLabel}
                  </button>
                )}
                <button
                  ref={confirmBtnRef}
                  data-autofocus
                  type="button"
                  onClick={() => closeCurrent(true)}
                  className="px-5 py-2 text-sm font-bold rounded-xl text-white transition-all hover:opacity-90 active:scale-[0.98]"
                  style={{ background: cfg.confirmBg }}
                >
                  {current.confirmLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
