const ApiError = require('../utils/ApiError');

function validateAssinar(req, res, next) {
  const { senha } = req.body ?? {};
  if (typeof senha !== 'string' || senha.length === 0) {
    return next(new ApiError(400, 'Informe sua senha para confirmar a assinatura eletrônica'));
  }
  next();
}

module.exports = { validateAssinar };
