import { backend, type Lookup } from "./apiClient";
import type { Periodo } from "../types/header";

export const perfisService = {
  // autocadastro: perfil sem permissões sensíveis, oferecido no autocadastro.
  getAll: () => backend<(Lookup & { autocadastro?: boolean })[]>("/perfis"),
};

export const funcoesService = {
  getAll: () => backend<Lookup[]>("/funcoes"),
  create: (nome: string) => backend<Lookup>("/funcoes", { method: "POST", body: JSON.stringify({ nome }) }),
};

export const periodosService = {
  getAll: () => backend<Periodo[]>("/periodos"),
};

// Rótulo do período usado nos formulários e no Header (ex.: "2026.1").
export const periodoLabel = (p: Pick<Periodo, "ano" | "semestre">) => `${p.ano}.${p.semestre}`;

// Converte nomes de funções em ids; funções digitadas que ainda não existem são cadastradas antes.
export async function resolveFuncaoIds(nomes: string[] = [], funcoes?: Lookup[]) {
  const existentes = funcoes ?? (await funcoesService.getAll());

  return Promise.all(
    nomes.map(async (nome) => {
      const existente = existentes.find((f) => f.nome.toLowerCase() === nome.toLowerCase());
      return existente ? existente.id : (await funcoesService.create(nome)).id;
    })
  );
}

// Converte o formulário (cargo, funções, disciplinas e curso por nome) no payload do backend.
async function toUsuarioPayload(data: any, isCreate: boolean) {
  const [perfis, funcoes, disciplinas, cursos] = await Promise.all([
    perfisService.getAll(),
    funcoesService.getAll(),
    lookup("/disciplinas"),
    lookup("/cursos"),
  ]);

  const perfil = perfis.find((p) => p.nome === data.cargo);
  if (!perfil) throw new Error("Selecione um cargo/perfil válido.");

  const funcaoIds = await resolveFuncaoIds(data.funcoes, funcoes);

  const disciplinaIds =
    data.cargo === "Professor"
      ? (data.disciplinas ?? [])
          .map((nome: string) => disciplinas.find((d) => d.nome === nome)?.id)
          .filter((id: number | undefined): id is number => Boolean(id))
      : [];

  const cursoSelecionado =
    data.cargo === "Coordenador de Curso" && data.cursoCoord
      ? cursos.find((c) => c.nome === data.cursoCoord)?.id
      : undefined;
  const cursoIds = cursoSelecionado ? [cursoSelecionado] : [];

  return {
    ...(isCreate && { siape: data.siape?.trim() }),
    nome: data.nome?.trim(),
    email: data.email?.trim().toLowerCase(),
    perfilId: perfil.id,
    funcaoIds,
    disciplinaIds,
    cursoIds,
    ...(data.password && { senha: data.password }),
  };
}

// ==========================================
// CONVERSÃO DOS FORMULÁRIOS PARA O BACKEND
// Os formulários trabalham com nomes (curso, turma, professor...); o backend espera ids.
// ==========================================

const lookup = (path: string) => backend<Lookup[]>(path);

function idPorNome(lista: Lookup[], nome: string | undefined, campo: string) {
  const item = lista.find((i) => i.nome === nome);
  if (!item) throw new Error(`Selecione um(a) ${campo} válido(a).`);
  return item.id;
}

// Campos de texto opcionais vazios vão como null (o backend rejeita string vazia).
const texto = (valor: unknown) => (typeof valor === "string" && valor.trim() ? valor.trim() : null);

async function toAlunoPayload(data: any) {
  const turmas = await lookup("/turmas");
  return {
    matricula: data.matricula?.trim(),
    nome: data.nome?.trim(),
    email: texto(data.email),
    status: texto(data.status),
    turmaIds: (data.turmas ?? []).map((nome: string) => idPorNome(turmas, nome, "turma")),
  };
}

async function toCursoPayload(data: any) {
  const usuarios = await lookup("/users");
  return {
    codigo: data.codigo?.trim(),
    nome: data.nome?.trim(),
    tipo: texto(data.tipo),
    grau: texto(data.grau),
    modalidade: texto(data.modalidade),
    ppc: texto(data.ppc),
    fases: data.fases ?? null,
    coordenadorId: usuarios.find((u) => u.nome === data.coordenador)?.id ?? null,
  };
}

async function toDisciplinaPayload(data: any) {
  const cursos = await lookup("/cursos");
  return {
    codigo: data.codigo?.trim(),
    sigla: texto(data.sigla),
    nome: data.nome?.trim(),
    cargaHoraria: texto(data.cargaHoraria),
    faseOferta: texto(data.faseOferta),
    cursoId: idPorNome(cursos, data.curso, "curso"),
  };
}

async function toTurmaPayload(data: any) {
  const [cursos, periodos] = await Promise.all([lookup("/cursos"), periodosService.getAll()]);
  const periodosLookup = periodos.map((p) => ({ id: p.id, nome: periodoLabel(p) }));
  return {
    nome: data.nome?.trim(),
    cursoId: idPorNome(cursos, data.curso, "curso"),
    periodoId: idPorNome(periodosLookup, data.periodo, "período"),
    fase: parseInt(String(data.fase ?? ""), 10) || null,
  };
}

async function toDiarioPayload(data: any) {
  const [disciplinas, turmas, usuarios] = await Promise.all([
    lookup("/disciplinas"),
    lookup("/turmas"),
    lookup("/users"),
  ]);
  return {
    codigo: data.codigo?.trim(),
    disciplinaId: idPorNome(disciplinas, data.disciplina, "disciplina"),
    turmaId: idPorNome(turmas, data.turma, "turma"),
    professorId: idPorNome(usuarios, data.professor, "professor"),
    cargaHoraria: texto(data.cargaHoraria),
    aulasPrevistas: data.aulasPrevistas ?? null,
  };
}

// CRUD padrão de uma entidade do backend, convertendo o formulário antes de enviar.
function crudService(path: string, toPayload: (data: any) => Promise<object>) {
  return {
    getAll: () => backend<any[]>(path),
    getById: (id: number | string) => backend<any>(`${path}/${id}`),
    create: async (data: any) =>
      backend<any>(path, { method: "POST", body: JSON.stringify(await toPayload(data)) }),
    update: async (id: number | string, data: any) =>
      backend<any>(`${path}/${id}`, { method: "PUT", body: JSON.stringify(await toPayload(data)) }),
    delete: (id: number | string) => backend<any>(`${path}/${id}`, { method: "DELETE" }),
  };
}

export const alunosService = crudService("/alunos", toAlunoPayload);
export const cursosService = crudService("/cursos", toCursoPayload);

export const cursoPedagogicoService = {
  getAll: (periodoId?: number) =>
    backend<
      {
        curso_id: number;
        periodo_id: number;
        usuario_id: number;
        usuario_nome?: string;
        usuario_siape?: string;
        usuario_email?: string;
      }[]
    >(`/cursos/equipe-pedagogica${periodoId ? `?periodoId=${periodoId}` : ""}`),
  replace: (cursoId: number, periodoId: number, usuarioIds: number[]) =>
    backend(`/cursos/${cursoId}/equipe-pedagogica`, {
      method: "PUT",
      body: JSON.stringify({ periodoId, usuarioIds }),
    }),
};
export const disciplinasService = crudService("/disciplinas", toDisciplinaPayload);
export const turmasService = crudService("/turmas", toTurmaPayload);
export const diariosService = crudService("/diarios", toDiarioPayload);

// Usuários são identificados pelo SIAPE nas rotas do backend.
export const servidoresService = {
  getAll: () => backend<any[]>("/users"),
  getById: (siape: number | string) => backend<any>(`/users/${siape}`),
  create: async (data: any) =>
    backend<any>("/users", { method: "POST", body: JSON.stringify(await toUsuarioPayload(data, true)) }),
  update: async (siape: number | string, data: any) =>
    backend<any>(`/users/${siape}`, { method: "PUT", body: JSON.stringify(await toUsuarioPayload(data, false)) }),
  delete: (siape: number | string) => backend<any>(`/users/${siape}`, { method: "DELETE" }),
};

export const entityServices: Record<
  string,
  {
    getAll: () => Promise<any[]>;
    create: (data: any) => Promise<any>;
    update: (id: number | string, data: any) => Promise<any>;
    delete: (id: number | string) => Promise<any>;
  }
> = {
  alunos: alunosService,
  servidores: servidoresService,
  cursos: cursosService,
  disciplinas: disciplinasService,
  turmas: turmasService,
  diarios: diariosService,
};
