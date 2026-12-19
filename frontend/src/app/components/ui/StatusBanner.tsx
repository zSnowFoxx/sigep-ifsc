import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type BannerVariant = "error" | "success" | "warning" | "info";

interface StatusBannerProps {
  variant?: BannerVariant;
  message: string;
  onClose?: () => void;
  layout?: "bar" | "card";
  className?: string;
}

const STYLES: Record<
  BannerVariant,
  { icon: React.ElementType; container: string; text: string; iconColor: string }
> = {
  error: {
    icon: AlertCircle,
    container: "bg-red-50 border-red-200",
    text: "text-red-700",
    iconColor: "text-red-600",
  },
  success: {
    icon: CheckCircle2,
    container: "bg-emerald-50 border-emerald-200",
    text: "text-emerald-800",
    iconColor: "text-emerald-600",
  },
  warning: {
    icon: AlertTriangle,
    container: "bg-amber-50 border-amber-200",
    text: "text-amber-800",
    iconColor: "text-amber-600",
  },
  info: {
    icon: Info,
    container: "bg-blue-50 border-blue-200",
    text: "text-blue-800",
    iconColor: "text-blue-600",
  },
};

export function StatusBanner({
  variant = "error",
  message,
  onClose,
  layout = "bar",
  className = "",
}: StatusBannerProps) {
  const cfg = STYLES[variant];
  const Icon = cfg.icon;
  const layoutClass =
    layout === "bar"
      ? "shrink-0 px-6 py-2.5 border-b"
      : "px-4 py-3 rounded-xl border";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-center justify-between gap-3 ${layoutClass} ${cfg.container} ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon size={15} className={`${cfg.iconColor} shrink-0`} />
        <p className={`text-xs font-semibold leading-snug ${cfg.text}`}>{message}</p>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar mensagem"
          className={`p-1 rounded-md hover:bg-black/5 transition-colors shrink-0 ${cfg.text}`}
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
