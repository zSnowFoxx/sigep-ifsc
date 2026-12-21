import { backend } from "./apiClient";

// Formulário de Atendimento Social: só quem tem a função Assistente Social. Os conselhos recebem
// apenas o resumo (data, modalidade e motivo); descrição e dúvidas ficam com a assistente social.

export type Modalidade = "presencial" | "online" | "telefonico";

export const MODALIDADES: { value: Modalidade; label: string }[] = [
  { value: "presencial", label: "Presencial" },
  { value: "online", label: "On-line" },
  { value: "telefonico", label: "Telefônico" },
];

export const rotuloModalidade = (m: string) => MODALIDADES.find((o) => o.value === m)?.label ?? m;

// Mesma lista do backend (models/atendimentoSocial.model.js), na ordem do formulário.
export const MOTIVOS_SOCIAIS = [
  "Dificuldades socioeconômicas",
  "Dificuldades relacionadas à permanência estudantil",
  "Questões familiares",
  "Saúde e bem-estar",
  "Dificuldades acadêmicas",
  "Orientações sobre auxílios e benefícios estudantis",
  "Outros",
] as const;

export interface AtendimentoSocial {
  id: number;
  aluno_id: number;
  aluno_nome: string;
  aluno_matricula: string;
  turma_id: number | null;
  turma_nome: string | null;
  turma_fase: number | null;
  curso_nome: string | null;
  data_atendimento: string; // AAAA-MM-DD
  modalidade: Modalidade;
  motivo: string;
  motivo_outro: string | null;
  descricao: string;
  duvidas: string | null;
  servidor_id: number | null;
  servidor_nome: string | null;
}

export interface AlunoSocial {
  id: number;
  nome: string;
  matricula: string;
  status: string;
  total_atendimentos: number;
  turma_id: number | null;
  turma_nome: string | null;
  turma_fase: number | null;
  curso_nome: string | null;
}

export interface AtendimentoSocialForm {
  alunoId: number;
  dataAtendimento: string;
  modalidade: Modalidade;
  motivo: string;
  motivoOutro?: string | null;
  descricao: string;
  duvidas?: string | null;
}

export interface ResumoSocialAluno {
  alunoId: number;
  total: number;
  atendimentos: { data: string; modalidade: Modalidade; motivo: string }[];
}

// "Engenharia Elétrica · 3º semestre"; sem fase, o nome da turma.
export function cursoSemestre(x: { curso_nome: string | null; turma_fase: number | null; turma_nome: string | null }) {
  if (!x.curso_nome) return x.turma_nome ?? "Sem turma";
  return x.turma_fase ? `${x.curso_nome} · ${x.turma_fase}º semestre` : `${x.curso_nome} · ${x.turma_nome ?? ""}`;
}

// AAAA-MM-DD → DD/MM/AAAA, sem passar por Date (evita o deslocamento de fuso).
export const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return d && m && a ? `${d}/${m}/${a}` : iso;
};

// Data de hoje no fuso local, no formato do input date.
export function hojeIso() {
  const agora = new Date();
  return new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export const listarAtendimentosSociais = () => backend<AtendimentoSocial[]>("/atendimentos-sociais");

export const listarAlunosSociais = () => backend<AlunoSocial[]>("/atendimentos-sociais/alunos");

export const criarAtendimentoSocial = (dados: AtendimentoSocialForm) =>
  backend<AtendimentoSocial>("/atendimentos-sociais", { method: "POST", body: JSON.stringify(dados) });

export const atualizarAtendimentoSocial = (id: number, dados: AtendimentoSocialForm) =>
  backend<AtendimentoSocial>(`/atendimentos-sociais/${id}`, { method: "PUT", body: JSON.stringify(dados) });

export const excluirAtendimentoSocial = (id: number) =>
  backend<void>(`/atendimentos-sociais/${id}`, { method: "DELETE" });

export const resumoSocialDoConselho = (conselhoId: number) =>
  backend<ResumoSocialAluno[]>(`/conselhos/${conselhoId}/atendimentos-sociais`);
