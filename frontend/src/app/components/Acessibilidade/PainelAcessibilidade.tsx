import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Accessibility, HandsLibras, Square, Volume2, X } from "lucide-react";

import {
  assinarLeitor,
  atualizarFonte,
  definirVelocidade,
  descreverElemento,
  estadoLeitor,
  falar,
  falarAoNavegar,
  parar,
} from "../../utils/leitorVoz";
import { ativarVLibras } from "../../utils/vlibras";
import { CustomSelect } from "../ui/CustomSelect";

// Seção de acessibilidade, disponível em todas as telas (inclusive login e pré-conselho):
// leitor de tela com voz (ElevenLabs, com a voz do navegador como alternativa) e o
// tradutor de Libras VLibras. As preferências ficam salvas no navegador.

const CHAVE = "sigep.acessibilidade";
const VELOCIDADES = [
  { valor: 0.75, rotulo: "Lenta" },
  { valor: 1, rotulo: "Normal" },
  { valor: 1.25, rotulo: "Rápida" },
  { valor: 1.5, rotulo: "Muito rápida" },
];

interface Preferencias {
  leitor: boolean;
  velocidade: number;
  libras: boolean;
}

function lerPreferencias(): Preferencias {
  const padrao: Preferencias = { leitor: false, velocidade: 1, libras: false };
  try {
    return { ...padrao, ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") };
  } catch {
    return padrao;
  }
}

// Conteúdo principal a ser lido: a janela aberta, se houver; senão a área de conteúdo.
function textoDaPagina(): string {
  const dialogos = document.querySelectorAll<HTMLElement>("[role='dialog'][aria-modal='true'], [role='alertdialog']");
  const raiz =
    dialogos[dialogos.length - 1] ??
    document.getElementById("conteudo") ??
    document.querySelector("main") ??
    document.getElementById("root");
  return raiz?.innerText ?? "";
}

const BLOCOS_DE_TEXTO = "p,li,td,th,h1,h2,h3,h4,h5,h6,label,dt,dd,figcaption,legend,blockquote";
const INTERATIVOS = "a[href],button,input,select,textarea,summary,[role='button'],[role='link'],[role='tab'],[role='option'],[role='checkbox'],[role='radio'],[role='switch'],[role='menuitem'],[tabindex]";

function Interruptor({ ligado, onClick, rotuloId, descricaoId }: { ligado: boolean; onClick: () => void; rotuloId: string; descricaoId?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-labelledby={rotuloId}
      aria-describedby={descricaoId}
      onClick={onClick}
      className="relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0"
      style={{ background: ligado ? "#15622f" : "#9ca3af" }}
    >
      <span
        aria-hidden="true"
        className="absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200"
        style={{ transform: ligado ? "translateX(20px)" : "translateX(0)" }}
      />
    </button>
  );
}

export default function PainelAcessibilidade() {
  const [aberto, setAberto] = useState(false);
  const [prefs, setPrefs] = useState<Preferencias>(lerPreferencias);
  const [erroLibras, setErroLibras] = useState<string | null>(null);
  const { falando, fonte } = useSyncExternalStore(assinarLeitor, estadoLeitor);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const alterar = (parcial: Partial<Preferencias>) => setPrefs((p) => ({ ...p, ...parcial }));

  useEffect(() => {
    localStorage.setItem(CHAVE, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    definirVelocidade(prefs.velocidade);
  }, [prefs.velocidade]);

  useEffect(() => {
    let cancelado = false;
    ativarVLibras(prefs.libras)
      .then(() => !cancelado && setErroLibras(null))
      .catch(() => !cancelado && setErroLibras("Não foi possível carregar o VLibras. Verifique a conexão e tente de novo."));
    return () => {
      cancelado = true;
    };
  }, [prefs.libras]);

  // Leitor ativo: lê o item que recebe foco (Tab), o texto clicado e o trecho selecionado.
  useEffect(() => {
    if (!prefs.leitor) return;
    void atualizarFonte();

    const aoFocar = (e: FocusEvent) => {
      const alvo = e.target;
      if (alvo instanceof HTMLElement && alvo !== document.body) {
        const descricao = descreverElemento(alvo);
        if (descricao) falarAoNavegar(descricao);
      }
    };
    const aoClicar = (e: MouseEvent) => {
      const selecao = window.getSelection()?.toString().trim();
      if (selecao) {
        void falar(selecao);
        return;
      }
      const alvo = e.target;
      if (!(alvo instanceof HTMLElement) || alvo.closest(INTERATIVOS)) return; // o foco já leu
      const bloco = alvo.closest<HTMLElement>(BLOCOS_DE_TEXTO) ?? alvo;
      const texto = bloco.innerText?.trim();
      if (texto && texto.length <= 2000) void falar(texto);
    };
    const aoTeclar = (e: KeyboardEvent) => {
      // Ctrl sozinho interrompe a leitura, como nos leitores de tela.
      if (e.key === "Control" && !e.repeat) parar();
    };

    document.addEventListener("focusin", aoFocar);
    document.addEventListener("click", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("focusin", aoFocar);
      document.removeEventListener("click", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
      parar();
    };
  }, [prefs.leitor]);

  // Atalho Alt+Shift+A abre e fecha o painel.
  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.code === "KeyA") {
        e.preventDefault();
        setAberto((a) => !a);
      }
    };
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  // Painel não modal: Esc ou clique fora fecham e o foco volta ao botão.
  useEffect(() => {
    if (!aberto) return;
    painelRef.current?.querySelector<HTMLElement>("button, select")?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      const listaAberta = painelRef.current?.querySelector("[aria-expanded='true']");
      if (e.key === "Escape" && !listaAberta && painelRef.current?.contains(document.activeElement)) {
        e.stopPropagation();
        setAberto(false);
        botaoRef.current?.focus();
      }
    };
    const aoClicarFora = (e: MouseEvent) => {
      const alvo = e.target as Node;
      // A lista do seletor de velocidade abre num portal fora do painel.
      if (alvo instanceof Element && alvo.closest("[role='listbox']")) return;
      if (!painelRef.current?.contains(alvo) && !botaoRef.current?.contains(alvo)) setAberto(false);
    };
    document.addEventListener("keydown", aoTeclar, true);
    document.addEventListener("mousedown", aoClicarFora);
    return () => {
      document.removeEventListener("keydown", aoTeclar, true);
      document.removeEventListener("mousedown", aoClicarFora);
    };
  }, [aberto]);

  const lerPagina = () => {
    const texto = textoDaPagina();
    void falar(texto || "Não há texto para ler nesta tela.");
  };

  return createPortal(
    <>
      <button
        ref={botaoRef}
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls={`${id}-painel`}
        aria-label="Acessibilidade: leitor de tela com voz e Libras (Alt+Shift+A)"
        title="Acessibilidade (Alt+Shift+A)"
        className="fixed bottom-4 right-4 z-[9000] w-12 h-12 rounded-full bg-[#15622f] text-white shadow-lg flex items-center justify-center hover:bg-[#0f4a23] transition-colors"
      >
        <Accessibility className="w-6 h-6" />
        {falando && (
          <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-400 ring-2 ring-white animate-pulse" />
        )}
      </button>

      {aberto && (
        <div
          ref={painelRef}
          id={`${id}-painel`}
          role="dialog"
          aria-labelledby={`${id}-titulo`}
          className="fixed bottom-20 right-4 z-[9000] w-[min(22rem,calc(100vw-2rem))] max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl bg-white border border-gray-200 shadow-2xl text-gray-800"
        >
          <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100">
            <h2 id={`${id}-titulo`} className="text-base font-bold text-[#15622f] flex items-center gap-2">
              <Accessibility className="w-5 h-5" />
              Acessibilidade
            </h2>
            <button
              type="button"
              onClick={() => {
                setAberto(false);
                botaoRef.current?.focus();
              }}
              aria-label="Fechar painel de acessibilidade"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <section aria-labelledby={`${id}-leitor`} className="px-5 py-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id={`${id}-leitor`} className="text-sm font-semibold flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-[#15622f]" />
                  Leitor de tela com voz
                </h3>
                <p id={`${id}-leitor-ajuda`} className="text-xs text-gray-600 mt-1 leading-relaxed">
                  Lê em voz alta o item em foco ao navegar com Tab, o texto em que você clicar e o trecho selecionado.
                  Aperte Ctrl para interromper.
                </p>
              </div>
              <Interruptor
                ligado={prefs.leitor}
                onClick={() => alterar({ leitor: !prefs.leitor })}
                rotuloId={`${id}-leitor`}
                descricaoId={`${id}-leitor-ajuda`}
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor={`${id}-velocidade`} className="text-xs font-medium text-gray-700">
                Velocidade
              </label>
              <CustomSelect
                id={`${id}-velocidade`}
                value={String(prefs.velocidade)}
                onChange={(valor) => alterar({ velocidade: Number(valor) })}
                options={VELOCIDADES.map((v) => ({ value: String(v.valor), label: v.rotulo }))}
                className="flex-1"
                triggerClassName="px-3 py-2 text-sm rounded-lg bg-[#f7f8fa]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={lerPagina}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#15622f] text-white text-sm font-semibold px-3 py-2 hover:bg-[#0f4a23]"
              >
                <Volume2 className="w-4 h-4" />
                Ler esta tela
              </button>
              <button
                type="button"
                onClick={parar}
                disabled={!falando}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 text-sm font-semibold px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
              >
                <Square className="w-3.5 h-3.5" />
                Parar
              </button>
            </div>

            <p className="text-[11px] text-gray-500" role="status">
              {falando ? "Lendo… " : ""}
              {fonte === "neural" ? "Voz natural (ElevenLabs)." : "Voz do navegador. A voz natural fica disponível após o login."}
            </p>
          </section>

          <section aria-labelledby={`${id}-libras`} className="px-5 py-4 border-t border-gray-100 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id={`${id}-libras`} className="text-sm font-semibold flex items-center gap-2">
                  <HandsLibras className="w-4 h-4 text-[#15622f]" />
                  Tradutor de Libras (VLibras)
                </h3>
                <p id={`${id}-libras-ajuda`} className="text-xs text-gray-600 mt-1 leading-relaxed">
                  Mostra o botão do VLibras no canto direito da tela. Abra o avatar e clique em um texto para vê-lo
                  traduzido para Libras.
                </p>
              </div>
              <Interruptor
                ligado={prefs.libras}
                onClick={() => alterar({ libras: !prefs.libras })}
                rotuloId={`${id}-libras`}
                descricaoId={`${id}-libras-ajuda`}
              />
            </div>
            {erroLibras && (
              <p role="alert" className="text-xs text-red-700">
                {erroLibras}
              </p>
            )}
          </section>

          <p className="px-5 pb-4 text-[11px] text-gray-500">Atalho para abrir este painel: Alt+Shift+A.</p>
        </div>
      )}
    </>,
    document.body
  );
}
