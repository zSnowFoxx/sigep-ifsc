import { MapPin, Video } from "lucide-react";
import type { ModalidadeConselho } from "../../types/conselho";

interface LocalReuniaoInfoProps {
  modalidade?: ModalidadeConselho | null;
  local?: string | null;
  linkReuniao?: string | null;
  // "claro" para fundos brancos (cartões); "escuro" para o cabeçalho verde do conselho.
  tema?: "claro" | "escuro";
}

// Local da reunião (sala e/ou link da sala virtual). Sem nenhum dos dois, não mostra nada.
export function LocalReuniaoInfo({ modalidade, local, linkReuniao, tema = "claro" }: LocalReuniaoInfoProps) {
  const sala = modalidade === "remoto" ? null : local;
  const link = modalidade === "presencial" ? null : linkReuniao;
  if (!sala && !link) return null;

  const escuro = tema === "escuro";
  const texto = escuro ? "text-xs text-white/85" : "text-xs text-muted-foreground";
  const icone = escuro ? "shrink-0 text-white/70" : "shrink-0";

  return (
    <>
      {sala && (
        <span className={`flex items-center gap-1.5 ${texto}`} title="Local da reunião">
          <MapPin size={escuro ? 13 : 11} className={icone} />
          {sala}
        </span>
      )}
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={link}
          className={
            escuro
              ? "flex items-center gap-1.5 text-xs font-semibold text-white px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
              : "flex items-center gap-1.5 text-xs font-semibold text-primary px-2 py-0.5 rounded-md bg-[#f0f9f4] hover:bg-[#e2f1e7] transition-colors"
          }
        >
          <Video size={escuro ? 13 : 11} className="shrink-0" />
          Entrar na sala virtual
        </a>
      )}
    </>
  );
}
