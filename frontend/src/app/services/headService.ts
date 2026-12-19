import type { Periodo } from "../types/header";
import { backend } from "./apiClient";

export async function fetchPeriodos(): Promise<Periodo[]> {
  try {
    return await backend<Periodo[]>("/periodos");
  } catch (error) {
    console.error("Erro na requisição de períodos:", error);
    return [];
  }
}

