const conselhoModel = require('../models/conselho.model');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('./autorizar');

// Sem alunos.ver_todos, o usuário só visualiza no dashboard e nos dados do aluno:
// - cursos que coordena (cursos.coordenador_id = usuarioId)
// - disciplinas/diários que leciona (diarios.professor_id = usuarioId)
// Quando a consulta parte de um Conselho de Classe (?conselhoId=X) em que o usuário foi
// convocado, ele visualiza todos os alunos e notas das turmas daquele conselho.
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
    const vinculado = await conselhoModel.usuarioVinculado(conselhoId, req.user.id);
    if (!vinculado) {
      throw new ApiError(403, 'Você só tem acesso aos dados dos conselhos em que foi convocado');
    }
    return { verTodos: false, usuarioId: req.user.id, conselhoId };
  }

  return { verTodos: false, usuarioId: req.user.id, conselhoId: null };
}

module.exports = { podeVerTodosAlunos, resolverEscopoAcademico };
