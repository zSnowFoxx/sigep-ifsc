import { ShieldCheck, Database, Clock } from "lucide-react";
import type { ModeloImportacaoConfig } from "../types/importarDados";

export const SYNC_STEPS: readonly string[] = [
  "Autenticando com a API...",
  "Buscando registros de alunos...",
  "Importando turmas e matrículas...",
  "Sincronizando notas parciais...",
  "Atualizando frequências...",
  "Validando integridade dos dados...",
  "Concluindo sincronização...",
];

export const SYNC_META_INFO = [
  { icon: ShieldCheck, text: "Autenticação segura via OAuth 2.0 institucional" },
  { icon: Database, text: "Dados: alunos, turmas, notas, frequências, diários" },
  { icon: Clock, text: "Duração estimada: 10–30 segundos" },
] as const;

// Modelos aceitos pelo backend (backend/src/utils/planilhaConselho.js)
export const MODELOS_IMPORTACAO: Record<string, ModeloImportacaoConfig> = {
  conselho: { label: "Mapa de Conselho" },
};