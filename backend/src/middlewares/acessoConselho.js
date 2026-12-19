const conselhoModel = require('../models/conselho.model');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('./autorizar');

// Sem conselhos.ver_todos, o usuário só enxerga os conselhos a que está vinculado (convocado, ou
// coordenador do curso de alguma turma). Vale para /conselhos/:id e para todas as rotas aninhadas
// em /conselhos/:conselhoId (registros, demandas, assinaturas, ata...).
async function podeVerTodos(req) {
  return (await permissoesDe(req)).has('conselhos.ver_todos');
}

// Usado com router.param: roda uma vez por requisição, antes das rotas do conselho.
async function exigirAcessoConselho(req, res, next, conselhoId) {
  try {
    if (await podeVerTodos(req)) return next();
    const vinculado = await conselhoModel.usuarioVinculado(conselhoId, req.user.id);
    // Conselho inexistente segue adiante: a rota responde 404.
    if (vinculado === false) {
      return next(new ApiError(403, 'Você só tem acesso aos conselhos em que foi convocado'));
    }
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { exigirAcessoConselho, podeVerTodos };
