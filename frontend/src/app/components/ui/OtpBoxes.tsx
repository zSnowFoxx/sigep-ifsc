// rotuloId: id do rótulo visível que nomeia o grupo de caixas.
export function OtpBoxes({
  value,
  onChange,
  rotuloId,
}: {
  value: string;
  onChange: (v: string) => void;
  rotuloId?: string;
}) {
  const slots = 6;
  const digits = value.padEnd(slots, " ").split("").slice(0, slots);

  const focar = (container: HTMLElement | null, indice: number) => {
    const alvo = Math.max(0, Math.min(slots - 1, indice));
    container?.querySelector<HTMLInputElement>(`[data-index="${alvo}"]`)?.focus();
  };

  const aplicarDigitos = (
    digitosColados: string,
    indiceInicial: number,
    container: HTMLElement | null
  ) => {
    const limpos = digitosColados.replace(/\D/g, "").slice(0, slots);
    if (!limpos) return;

    // Se colou o código completo (6 dígitos) em qualquer caixinha, preenche desde a primeira.
    const inicio = limpos.length >= slots ? 0 : indiceInicial;
    const arr = value.padEnd(slots, " ").split("").slice(0, slots);
    for (let k = 0; k < limpos.length && inicio + k < slots; k++) {
      arr[inicio + k] = limpos[k];
    }
    onChange(arr.join("").trimEnd());
    focar(container, Math.min(slots - 1, inicio + limpos.length));
  };

  return (
    <div className="flex gap-2 justify-center" role="group" aria-labelledby={rotuloId}>
      {digits.map((d, i) => (
        <input
          key={i}
          type="text"
          inputMode="numeric"
          aria-label={`Dígito ${i + 1} de ${slots}`}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={slots}
          value={d.trim()}
          data-index={i}
          onPaste={(e) => {
            e.preventDefault();
            const texto = e.clipboardData.getData("text");
            aplicarDigitos(texto, i, e.currentTarget.parentElement);
          }}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, "");
            if (raw.length > 1) {
              aplicarDigitos(raw, i, e.currentTarget.parentElement);
              return;
            }
            const ch = raw.slice(-1);
            const arr = value.padEnd(slots, " ").split("").slice(0, slots);
            arr[i] = ch || " ";
            onChange(arr.join("").trimEnd());
            if (ch && i < slots - 1) {
              focar(e.currentTarget.parentElement, i + 1);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              const arr = value.padEnd(slots, " ").split("").slice(0, slots);
              if (arr[i].trim()) {
                arr[i] = " ";
                onChange(arr.join("").trimEnd());
              } else if (i > 0) {
                focar(e.currentTarget.parentElement, i - 1);
              }
            } else if (e.key === "ArrowLeft" && i > 0) {
              e.preventDefault();
              focar(e.currentTarget.parentElement, i - 1);
            } else if (e.key === "ArrowRight" && i < slots - 1) {
              e.preventDefault();
              focar(e.currentTarget.parentElement, i + 1);
            }
          }}
          className="w-11 h-12 text-center text-lg font-bold border-2 rounded-xl outline-none transition-all focus:ring-2 focus:ring-primary/20"
          style={{
            borderColor: d.trim() ? "#15622f" : "#e5e7eb",
            color: "#0f4a23",
            background: d.trim() ? "#f0faf4" : "#f9fafb",
            fontFamily: "'JetBrains Mono', monospace",
          }}
        />
      ))}
    </div>
  );
}
