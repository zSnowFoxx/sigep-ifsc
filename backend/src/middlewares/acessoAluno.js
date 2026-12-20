const conselhoModel = require('../models/conselho.model');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('./autorizar');

// Sem alunos.ver_todos, o usuário só visualiza no dashboard e nos dados do aluno as turmas dele
// (utils/escopoCurso.js: coordena o curso, tem diário na turma ou leciona uma disciplina dela).
// Quando a consulta parte de um Conselho de Classe (?conselhoId=X) que o usuário pode abrir
// (convocado, coordenador do curso ou conselhos.ver_todos), ele visualiza todos os alunos e
// notas das turmas daquele conselho.
async function podeVerTodosAlunos(req) {
  return (await permissoesDe(req)).has('alunos.ver_todos');
}

async function resolverEscopoAcademico(req) {
  if (await podeVerTodosAlunos(req)) {
    return { verTodos: true, usuarioId: null, conselhoId: null };
  }

  const rawConselhoId = req.query?.conselhoId;
  if (rawConselhoId !== undefined && rawConselhoId !== '') {
    const conselhoId = Number(rawConselhoId);
    if (!Number.isInteger(conselhoId) || conselhoId <= 0) {
      throw new ApiError(400, 'Parâmetro conselhoId inválido');
    }
    const permissoes = await permissoesDe(req);
    const vinculado =
      permissoes.has('conselhos.ver_todos') || (await conselhoModel.usuarioVinculado(conselhoId, req.user.id));
    if (!vinculado) {
      throw new ApiError(403, 'Você só tem acesso aos dados dos conselhos em que foi convocado');
    }
    return { verTodos: false, usuarioId: req.user.id, conselhoId };
  }

  return { verTodos: false, usuarioId: req.user.id, conselhoId: null };
}

module.exports = { podeVerTodosAlunos, resolverEscopoAcademico };
