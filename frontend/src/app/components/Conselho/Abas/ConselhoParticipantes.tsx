import { useState } from "react";
import { UserPlus } from "lucide-react";
import type { Professor } from "../../../types/conselho";
import type { ServidorRef } from "../../../services/conselhoService";
import { ParticipantesBarra } from "./Participantes/ParticipantesBarra";
import { ParticipantesLista } from "./Participantes/ParticipantesLista";
import { ParticipantesFooter } from "./Participantes/ParticipantesFooter";

import { useCombobox } from "../../../hooks/useCombobox";
interface ConselhoParticipantesProps {
  professores: Professor[];
  onTogglePresenca: (index: number) => void;
  servidoresDisponiveis?: ServidorRef[];
  onAdicionarParticipante?: (usuarioId: number) => void;
  onRemoverParticipante?: (usuarioId: number) => void;
  salvando?: boolean;
}

export default function ConselhoParticipantes({
  professores,
  onTogglePresenca,
  servidoresDisponiveis = [],
  onAdicionarParticipante,
  onRemoverParticipante,
  salvando = false,
}: ConselhoParticipantesProps) {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);

  const presentCount = professores.filter((p) => p.presente).length;
  const idsPresentesNaLista = new Set(professores.map((p) => p.usuarioId));
  const sugeridos = servidoresDisponiveis.filter(
    (s) =>
      !idsPresentesNaLista.has(s.id) &&
      s.nome.toLowerCase().includes(busca.trim().toLowerCase())
  );
  const visiveis = sugeridos.slice(0, 6);
  const adicionar = (id: number) => {
    onAdicionarParticipante?.(id);
    setBusca("");
    setAberto(false);
  };
  const cbServidor = useCombobox().configurar({
    itens: visiveis,
    aberto,
    setAberto,
    escolher: (s) => adicionar(s.id),
  });

  return (
    <div className="h-full overflow-y-auto px-6 py-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <ParticipantesBarra
          presentCount={presentCount}
          totalCount={professores.length}
        />

        {onAdicionarParticipante && (
          <div className="bg-card rounded-xl border border-border p-4 space-y-2">
            <label htmlFor="conselho-participantes-adicionar-participante-ao-consel" className="block text-xs font-semibold text-foreground">
              Adicionar participante ao conselho
            </label>
            <div className="relative">
              <UserPlus
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input id="conselho-participantes-adicionar-participante-ao-consel"
                {...cbServidor.inputProps}
                type="text"
                value={busca}
                disabled={salvando}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setAberto(true);
                }}
                onFocus={() => setAberto(true)}
                onBlur={() => setTimeout(() => setAberto(false), 150)}
                placeholder="Buscar servidor por nome para adicionar..."
                className="w-full text-sm pl-9 pr-3 py-2 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all"
              />
              {aberto && sugeridos.length > 0 && (
                <div
                  {...cbServidor.listaProps}
                  className="absolute top-full left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 z-20 max-h-56 overflow-y-auto"
                  style={{
                    boxShadow:
                      "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)",
                  }}
                >
                  {visiveis.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      {...cbServidor.opcaoProps(i)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        adicionar(s.id);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm text-foreground hover:bg-[#f0fdf4] hover:text-[#0f4a23] flex items-center gap-2 transition-colors ${
                        cbServidor.ativo === i ? "bg-[#f0fdf4] text-[#0f4a23]" : ""
                      }`}
                    >
                      <UserPlus size={12} className="text-muted-foreground shrink-0" />
                      {s.nome}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <ParticipantesLista
          professores={professores}
          onTogglePresenca={onTogglePresenca}
          onRemoverParticipante={onRemoverParticipante}
        />

        <ParticipantesFooter />
      </div>
    </div>
  );
}
