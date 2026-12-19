const encaminhamentoModel = require('../models/encaminhamento.model');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('./autorizar');

// Sem encaminhamentos.ver_todos, o usuário só enxerga os encaminhamentos em que está envolvido
// (abriu, é o responsável, escreveu no histórico, foi convocado no conselho de origem ou coordena
// o curso da turma). Vale para /encaminhamentos/:id e para o histórico aninhado.
async function podeVerTodos(req) {
  return (await permissoesDe(req)).has('encaminhamentos.ver_todos');
}

// Usado com router.param: roda uma vez por requisição, antes das rotas do encaminhamento.
async function exigirAcessoEncaminhamento(req, res, next, encaminhamentoId) {
  try {
    if (await podeVerTodos(req)) return next();
    const envolvido = await encaminhamentoModel.usuarioEnvolvido(encaminhamentoId, req.user.id);
    // Encaminhamento inexistente segue adiante: a rota responde 404.
    if (envolvido === false) {
      return next(new ApiError(403, 'Você só tem acesso aos encaminhamentos em que está envolvido'));
    }
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { exigirAcessoEncaminhamento, podeVerTodos };
