import { Clock, CircleDot, CheckCircle2 } from "lucide-react";
import type { Status } from "../types/encaminhamentos";

export const colConfig: Record<
  Status,
  { label: string; icon: React.ElementType; color: string; bg: string; headerBg: string }
> = {
  pendente: {
    label: "Pendentes / Triagem",
    icon: Clock,
    color: "#b45309",
    bg: "#fffbeb",
    headerBg: "#fef3c7",
  },
  andamento: {
    label: "Em Acompanhamento",
    icon: CircleDot,
    color: "#1d4ed8",
    bg: "#eff6ff",
    headerBg: "#dbeafe",
  },
  concluido: {
    label: "Concluídos",
    icon: CheckCircle2,
    color: "#15803d",
    bg: "#f0fdf4",
    headerBg: "#dcfce7",
  },
};

export const tipoConfig = {
  criacao: { color: "var(--primary)", label: "Criação", dot: "bg-green-600" },
  triagem: { color: "#7c3aed", label: "Triagem", dot: "bg-purple-500" },
  relato: { color: "#2563eb", label: "Relato", dot: "bg-blue-500" },
  conclusao: { color: "#15803d", label: "Conclusão", dot: "bg-emerald-500" },
};

export const categoriaColors: Record<string, { bg: string; text: string }> = {
  "Apoio Pedagógico": { bg: "#eff6ff", text: "#1d4ed8" },
  "Assistência Estudantil": { bg: "#f0fdf4", text: "#15803d" },
  "Monitoria / Nivelamento": { bg: "#fdf4ff", text: "#7e22ce" },
  "Acompanhamento Psicológico": { bg: "#fff7ed", text: "#c2410c" },
  "Dificuldade de aprendizagem": { bg: "#fdf4ff", text: "#7e22ce" },
};
