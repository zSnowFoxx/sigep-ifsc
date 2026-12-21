import { sintetizarVoz, vozNeuralConfigurada } from "../services/vozService";
import { getToken } from "../services/session";

// Motor do leitor de tela com voz. Usa a voz neural da ElevenLabs (pelo backend) quando há
// sessão e a chave está configurada; nas telas públicas (login, pré-conselho) ou se o serviço
// falhar, usa a síntese de voz do próprio navegador (Web Speech API), em português.

export type FonteVoz = "neural" | "navegador";

interface EstadoLeitor {
  falando: boolean;
  fonte: FonteVoz;
}

const MAX_PARTE = 1200; // o backend aceita até 1.500 caracteres por pedido

let estado: EstadoLeitor = { falando: false, fonte: "navegador" };
const ouvintes = new Set<() => void>();

function definir(parcial: Partial<EstadoLeitor>) {
  estado = { ...estado, ...parcial };
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function assinarLeitor(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

export const estadoLeitor = () => estado;

// ── Velocidade ──

let velocidade = 1;
export function definirVelocidade(valor: number) {
  velocidade = valor;
  if (audio) audio.playbackRate = valor;
}

// ── Disponibilidade da voz neural (verificada uma vez por sessão) ──

let tokenVerificado: string | null | undefined;
let neuralDisponivel: Promise<boolean> = Promise.resolve(false);
let neuralSuspensaAte = 0;

function usarNeural(): Promise<boolean> {
  const token = getToken();
  if (!token || Date.now() < neuralSuspensaAte) return Promise.resolve(false);
  if (token !== tokenVerificado) {
    tokenVerificado = token;
    neuralDisponivel = vozNeuralConfigurada().catch(() => false);
  }
  return neuralDisponivel;
}

export async function atualizarFonte() {
  definir({ fonte: (await usarNeural()) ? "neural" : "navegador" });
}

// ── Reprodução ──

let audio: HTMLAudioElement | null = null;
let geracao = 0; // cada nova fala invalida a anterior
let controlador: AbortController | null = null;
let pendente: number | undefined;

export function parar() {
  geracao++;
  window.clearTimeout(pendente);
  controlador?.abort();
  controlador = null;
  if (audio) {
    audio.pause();
    URL.revokeObjectURL(audio.src);
    audio = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  definir({ falando: false });
}

// Divide textos longos em partes de até MAX_PARTE caracteres, sem cortar frases.
export function dividirTexto(texto: string): string[] {
  const limpo = texto.replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim();
  if (!limpo) return [];
  const frases = limpo.match(/[^.!?\n]+[.!?]*\n?|\n/g) ?? [limpo];
  const partes: string[] = [];
  let atual = "";
  for (const bruta of frases) {
    const frase = bruta.trim();
    if (!frase) continue;
    if (frase.length > MAX_PARTE) {
      if (atual) partes.push(atual);
      atual = "";
      for (let i = 0; i < frase.length; i += MAX_PARTE) partes.push(frase.slice(i, i + MAX_PARTE));
      continue;
    }
    const junto = atual ? `${atual} ${frase}` : frase;
    if (junto.length > MAX_PARTE) {
      partes.push(atual);
      atual = frase;
    } else {
      atual = junto;
    }
  }
  if (atual) partes.push(atual);
  return partes;
}

function falarNoNavegador(texto: string, minhaGeracao: number): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = "pt-BR";
    fala.rate = velocidade;
    const voz = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("pt-br"));
    if (voz) fala.voice = voz;
    fala.onend = fala.onerror = () => resolve();
    if (minhaGeracao !== geracao) return resolve();
    window.speechSynthesis.speak(fala);
  });
}

function tocar(blob: Blob, minhaGeracao: number): Promise<void> {
  return new Promise((resolve) => {
    if (minhaGeracao !== geracao) return resolve();
    const elemento = new Audio(URL.createObjectURL(blob));
    elemento.playbackRate = velocidade;
    audio = elemento;
    const fim = () => {
      URL.revokeObjectURL(elemento.src);
      if (audio === elemento) audio = null;
      resolve();
    };
    elemento.onended = fim;
    elemento.onerror = fim;
    elemento.onpause = () => {
      if (elemento.ended || minhaGeracao !== geracao) fim();
    };
    elemento.play().catch(fim);
  });
}

// Lê o texto, interrompendo o que estiver sendo lido.
export async function falar(texto: string) {
  parar();
  const partes = dividirTexto(texto);
  if (partes.length === 0) return;
  const minhaGeracao = geracao;
  definir({ falando: true });

  let neural = await usarNeural();
  definir({ fonte: neural ? "neural" : "navegador" });
  controlador = new AbortController();
  const { signal } = controlador;

  // Com a voz neural, a parte seguinte já é pedida enquanto a atual toca.
  let proxima: Promise<Blob> | null = neural ? sintetizarVoz(partes[0], signal) : null;
  for (let i = 0; i < partes.length; i++) {
    if (minhaGeracao !== geracao) return;
    if (neural && proxima) {
      try {
        const blob = await proxima;
        proxima = i + 1 < partes.length ? sintetizarVoz(partes[i + 1], signal) : null;
        proxima?.catch(() => undefined);
        await tocar(blob, minhaGeracao);
        continue;
      } catch {
        if (minhaGeracao !== geracao) return;
        // Falhou (limite, serviço fora): segue com a voz do navegador por 5 minutos.
        neural = false;
        neuralSuspensaAte = Date.now() + 5 * 60 * 1000;
        definir({ fonte: "navegador" });
      }
    }
    await falarNoNavegador(partes[i], minhaGeracao);
  }
  if (minhaGeracao === geracao) definir({ falando: false });
}

// Fala com um pequeno atraso: ao navegar rápido com Tab, só o último item é lido.
export function falarAoNavegar(texto: string) {
  window.clearTimeout(pendente);
  pendente = window.setTimeout(() => void falar(texto), 150);
}

// ── O que dizer de cada elemento ──

const PAPEIS: Record<string, string> = {
  button: "botão",
  link: "link",
  checkbox: "caixa de seleção",
  radio: "opção",
  switch: "interruptor",
  tab: "aba",
  combobox: "caixa de seleção com lista",
  textbox: "campo de texto",
  searchbox: "campo de busca",
  option: "opção",
  menuitem: "item de menu",
  menuitemcheckbox: "item de menu",
  slider: "controle deslizante",
  spinbutton: "campo numérico",
};

function papel(el: HTMLElement): string | null {
  const explicito = el.getAttribute("role");
  if (explicito) return explicito;
  const tag = el.tagName;
  if (tag === "BUTTON" || tag === "SUMMARY") return "button";
  if (tag === "A" && el.hasAttribute("href")) return "link";
  if (tag === "SELECT") return "combobox";
  if (tag === "TEXTAREA") return "textbox";
  if (tag === "INPUT") {
    const tipo = (el as HTMLInputElement).type;
    if (tipo === "checkbox") return "checkbox";
    if (tipo === "radio") return "radio";
    if (tipo === "range") return "slider";
    if (tipo === "number") return "spinbutton";
    if (tipo === "search") return "searchbox";
    if (["button", "submit", "reset"].includes(tipo)) return "button";
    return "textbox";
  }
  return null;
}

const textoDe = (el: Element | null) => ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? "").trim();

function nomeAcessivel(el: HTMLElement): string {
  const rotulo = el.getAttribute("aria-label");
  if (rotulo) return rotulo;
  const rotuladoPor = el.getAttribute("aria-labelledby");
  if (rotuladoPor) {
    const nome = rotuladoPor
      .split(/\s+/)
      .map((id) => textoDe(document.getElementById(id)))
      .join(" ")
      .trim();
    if (nome) return nome;
  }
  const labels = (el as HTMLInputElement).labels;
  if (labels && labels.length) return Array.from(labels).map(textoDe).join(" ");
  if (el instanceof HTMLImageElement) return el.alt;
  const conteudo = textoDe(el);
  if (conteudo && !["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return conteudo;
  return el.getAttribute("title") || el.getAttribute("placeholder") || conteudo;
}

// Descrição falada de um elemento focado: nome, tipo, estado e valor ("Turma, caixa de seleção com lista, 1A").
export function descreverElemento(el: HTMLElement): string {
  const partes: string[] = [];
  const nome = nomeAcessivel(el).replace(/\s+/g, " ").slice(0, 400);
  if (nome) partes.push(nome);

  const tag = el.tagName;
  if (/^H[1-6]$/.test(tag)) partes.push(`título nível ${tag[1]}`);
  const p = papel(el);
  if (p && PAPEIS[p]) partes.push(PAPEIS[p]);

  const marcado =
    el.getAttribute("aria-checked") ?? (el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type) ? String(el.checked) : null);
  if (marcado === "true") partes.push("marcado");
  else if (marcado === "false") partes.push("desmarcado");
  const expandido = el.getAttribute("aria-expanded");
  if (expandido) partes.push(expandido === "true" ? "expandido" : "recolhido");
  if (el.getAttribute("aria-selected") === "true") partes.push("selecionado");
  if (el.getAttribute("aria-pressed") === "true") partes.push("ativado");
  if (el.getAttribute("aria-current") && el.getAttribute("aria-current") !== "false") partes.push("atual");
  if (el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true") partes.push("indisponível");
  if (el.hasAttribute("required") || el.getAttribute("aria-required") === "true") partes.push("obrigatório");
  if (el.getAttribute("aria-invalid") === "true") partes.push("com erro");

  // Valor do campo (nunca o de senha).
  if (el instanceof HTMLSelectElement) {
    partes.push(el.selectedOptions[0]?.text ?? "");
  } else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const tipo = el instanceof HTMLInputElement ? el.type : "textarea";
    if (tipo === "password") partes.push(el.value ? "senha preenchida" : "vazio");
    else if (!["checkbox", "radio", "button", "submit", "reset", "file"].includes(tipo)) {
      partes.push(el.value ? el.value.slice(0, 300) : "vazio");
    }
  }
  return partes.filter(Boolean).join(", ");
}
