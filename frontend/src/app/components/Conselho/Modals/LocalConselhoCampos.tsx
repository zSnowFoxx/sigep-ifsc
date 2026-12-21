import { Building2, Link2, MapPin, MonitorSmartphone, Video } from "lucide-react";
import type { ModalidadeConselho } from "../../../types/conselho";
import { linkValido, usaLink, usaSala, type LocalConselho } from "../../../utils/localConselho";

import { navegarRadios } from "../../../utils/teclado";
const MODALIDADES: { valor: ModalidadeConselho; rotulo: string; descricao: string; Icone: typeof MapPin }[] = [
  { valor: "presencial", rotulo: "Presencial", descricao: "Em uma sala do câmpus", Icone: Building2 },
  { valor: "remoto", rotulo: "Remoto", descricao: "Por sala virtual", Icone: Video },
  { valor: "hibrido", rotulo: "Híbrido", descricao: "Sala e sala virtual", Icone: MonitorSmartphone },
];

interface LocalConselhoCamposProps {
  valor: LocalConselho;
  onChange: (valor: LocalConselho) => void;
}

const inputClass =
  "w-full text-sm pl-9 pr-3 py-2.5 rounded-lg border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 text-foreground placeholder:text-muted-foreground transition-all";

export function LocalConselhoCampos({ valor, onChange }: LocalConselhoCamposProps) {
  const set = (parcial: Partial<LocalConselho>) => onChange({ ...valor, ...parcial });
  const linkInvalido = usaLink(valor.modalidade) && valor.linkReuniao.trim() !== "" && !linkValido(valor.linkReuniao);

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center gap-2" style={{ background: "#f7f8fa" }}>
        <div className="w-1 h-4 rounded-full shrink-0" style={{ background: "var(--primary)" }} />
        <span className="text-xs font-bold text-foreground">Local da Reunião</span>
      </div>

      <div className="px-4 py-3 space-y-3 bg-card">
        <div role="radiogroup" onKeyDown={navegarRadios} aria-label="Modalidade da reunião" className="grid grid-cols-3 gap-2">
          {MODALIDADES.map(({ valor: m, rotulo, descricao, Icone }) => {
            const ativo = valor.modalidade === m;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={ativo}
                onClick={() => set({ modalidade: m })}
                className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border-2 text-center transition-all ${
                  ativo ? "border-primary bg-[#f0f9f4]" : "border-border hover:border-primary/40 bg-card"
                }`}
              >
                <Icone size={16} className={ativo ? "text-primary" : "text-muted-foreground"} />
                <span className={`text-xs font-bold ${ativo ? "text-primary" : "text-foreground"}`}>{rotulo}</span>
                <span className="text-[10px] text-muted-foreground leading-tight">{descricao}</span>
              </button>
            );
          })}
        </div>

        {usaSala(valor.modalidade) && (
          <div>
            <label htmlFor="local-conselho-campos-local" className="block text-xs font-semibold text-foreground mb-1.5">
              Local <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <MapPin size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input id="local-conselho-campos-local"
                type="text"
                value={valor.local}
                maxLength={255}
                onChange={(e) => set({ local: e.target.value })}
                placeholder="Ex.: Sala 203 – Bloco B"
                className={`${inputClass} border-border`}
              />
            </div>
          </div>
        )}

        {usaLink(valor.modalidade) && (
          <div>
            <label htmlFor="local-conselho-campos-link-da-sala-virtual" className="block text-xs font-semibold text-foreground mb-1.5">
              Link da sala virtual <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Link2 size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input id="local-conselho-campos-link-da-sala-virtual"
                type="url"
                inputMode="url"
                value={valor.linkReuniao}
                maxLength={500}
                onChange={(e) => set({ linkReuniao: e.target.value })}
                placeholder="https://meet.google.com/... ou link do Teams/Zoom/RNP"
                className={`${inputClass} ${linkInvalido ? "border-red-400" : "border-border"}`}
              />
            </div>
            <p className={`mt-1 text-[11px] ${linkInvalido ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
              {linkInvalido
                ? "Informe um endereço completo, começando com https://"
                : "O link vai no e-mail de convocação e no convite da agenda."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
