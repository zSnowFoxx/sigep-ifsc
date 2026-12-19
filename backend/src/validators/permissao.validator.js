const ApiError = require('../utils/ApiError');
const { CHAVES } = require('../utils/rbac');

function validateSetPermissoes(req, res, next) {
  const { permissoes } = req.body;
  if (!Array.isArray(permissoes) || permissoes.some((p) => typeof p !== 'string')) {
    return next(new ApiError(400, 'Dados inválidos', ['permissoes deve ser uma lista de chaves de permissão']));
  }
  const desconhecidas = permissoes.filter((p) => !CHAVES.has(p));
  if (desconhecidas.length > 0) {
    return next(new ApiError(400, 'Dados inválidos', [`Permissões desconhecidas: ${desconhecidas.join(', ')}`]));
  }
  next();
}

module.exports = { validateSetPermissoes };
