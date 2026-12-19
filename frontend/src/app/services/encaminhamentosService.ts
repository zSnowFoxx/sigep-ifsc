import { backend } from "./apiClient";
import {
  adicionarAcompanhamento,
  toEncaminhamento,
  type AlunoApi,
  type ServidorRef,
  type TurmaRef,
  type UsuarioApi,
} from "./conselhoService";
import type { AcompanhamentoApi, Aluno, EncaminhamentoApi } from "../types/conselho";
import type { Encaminhamento } from "../types/encaminhamentos";

interface MatriculaRef {
  aluno_id: number;
  turma_id: number;
  status?: string;
}

export { finalizarEncaminhamento } from "./conselhoService";

export interface DadosEncaminhamentos {
  encaminhamentos: Encaminhamento[];
  alunos: Aluno[];
}

export async function carregarEncaminhamentos(): Promise<DadosEncaminhamentos> {
  const [encaminhamentosApi, acompanhamentosApi, alunos, matriculas, turmas, usuarios] = await Promise.all([
    backend<EncaminhamentoApi[]>("/encaminhamentos"),
    backend<AcompanhamentoApi[]>("/encaminhamentos/acompanhamentos"),
    backend<AlunoApi[]>("/alunos"),
    backend<MatriculaRef[]>("/matriculas").catch(() => [] as MatriculaRef[]),
    backend<TurmaRef[]>("/turmas"),
    backend<UsuarioApi[]>("/users"),
  ]);

  const acompanhamentosPorEnc = new Map<number, AcompanhamentoApi[]>();
  for (const a of acompanhamentosApi) {
    acompanhamentosPorEnc.set(a.encaminhamento_id, [...(acompanhamentosPorEnc.get(a.encaminhamento_id) ?? []), a]);
  }

  const alunosPorId = new Map(alunos.map((a) => [a.id, a]));
  const turmasPorId = new Map(turmas.map((t) => [t.id, t]));
  const usuariosPorId = new Map(usuarios.map((u) => [u.id, u]));

  const turmaDoAluno = new Map<number, string>();
  for (const m of matriculas) {
    const t = turmasPorId.get(m.turma_id);
    if (!t) continue;
    if (!turmaDoAluno.has(m.aluno_id) || m.status === "Ativo") {
      turmaDoAluno.set(m.aluno_id, t.nome);
    }
  }

  const alunosLista: Aluno[] = alunos
    .map((a) => ({
      id: a.id,
      matricula: a.matricula,
      nome: a.nome,
      email: a.email,
      atencao: false,
      turma: turmaDoAluno.get(a.id),
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return {
    encaminhamentos: encaminhamentosApi.map((e) =>
      toEncaminhamento(e, acompanhamentosPorEnc.get(e.id) ?? [], alunosPorId, turmasPorId, usuariosPorId)
    ),
    alunos: alunosLista,
  };
}

export async function criarEncaminhamento(payload: {
  alunoId: number;
  titulo: string;
  categoria: string;
  descricao?: string;
  servidorResponsavelId?: number | null;
}): Promise<void> {
  await backend("/encaminhamentos", {
    method: "POST",
    body: JSON.stringify({
      alunoId: payload.alunoId,
      titulo: payload.titulo.trim(),
      categoria: payload.categoria,
      descricao: payload.descricao?.trim() || null,
      servidorResponsavelId: payload.servidorResponsavelId ?? null,
    }),
  });
}

// Busca a lista atualizada de servidores/usuários do sistema
export async function carregarServidores(): Promise<ServidorRef[]> {
  const usuarios = await backend<UsuarioApi[]>("/users");
  return usuarios.map((u) => ({ id: u.id, nome: u.nome }));
}

// O primeiro relato tira o encaminhamento da triagem e o põe em acompanhamento.
export async function registrarRelato(encaminhamento: Encaminhamento, relato: string) {
  await adicionarAcompanhamento(encaminhamento.id, "relato", relato);
  if (encaminhamento.status === "pendente") {
    await backend(`/encaminhamentos/${encaminhamento.id}`, {
      method: "PUT",
      body: JSON.stringify({ status: "em-andamento" }),
    });
  }
}

// Atualiza o Servidor Responsável e o Prazo no banco de dados e adiciona entrada na linha do tempo
export async function atualizarMetaEncaminhamento(
  encaminhamentoId: number,
  servidorResponsavelId: number | null,
  prazoIso: string | null,
  historicoAlteracao?: string
) {
  // 1. Atualiza os campos no registro principal do encaminhamento
  await backend(`/encaminhamentos/${encaminhamentoId}`, {
    method: "PUT",
    body: JSON.stringify({
      servidorResponsavelId,
      prazo: prazoIso || null,
    }),
  });

  // 2. Se houver descrição da alteração, registra o histórico de acompanhamento do tipo "triagem"
  if (historicoAlteracao) {
    await adicionarAcompanhamento(encaminhamentoId, "triagem", historicoAlteracao);
  }
}