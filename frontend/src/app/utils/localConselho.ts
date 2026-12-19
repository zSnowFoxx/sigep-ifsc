import type { ModalidadeConselho } from "../types/conselho";

// Local da reunião do conselho: presencial (sala), remoto (link da sala virtual) ou híbrido.
export interface LocalConselho {
  modalidade: ModalidadeConselho;
  local: string;
  linkReuniao: string;
}

export const localVazio = (): LocalConselho => ({ modalidade: "presencial", local: "", linkReuniao: "" });


export const usaSala = (m: ModalidadeConselho) => m !== "remoto";
export const usaLink = (m: ModalidadeConselho) => m !== "presencial";

export const linkValido = (valor: string) => {
  try {
    const url = new URL(valor.trim());
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

// Mensagem do primeiro problema do local, ou null se está pronto para enviar (mesmas regras da API).
export function erroDoLocal({ modalidade, local, linkReuniao }: LocalConselho): string | null {
  if (usaSala(modalidade) && !local.trim()) return "Informe o local da reunião.";
  if (usaLink(modalidade) && !linkReuniao.trim()) return "Informe o link da sala virtual.";
  if (usaLink(modalidade) && !linkValido(linkReuniao)) return "O link da sala virtual deve começar com https://";
  return null;
}

// Campos para a API: só o que vale para a modalidade escolhida.
export const localParaPayload = ({ modalidade, local, linkReuniao }: LocalConselho) => ({
  modalidade,
  local: usaSala(modalidade) ? local.trim() : null,
  linkReuniao: usaLink(modalidade) ? linkReuniao.trim() : null,
});
