const conselhoModel = require('../models/conselho.model');
const ApiError = require('../utils/ApiError');

// Rotas aninhadas em /conselhos/:conselhoId (demandas, registros docentes, deliberações, abonos e
// retificações): depois do encerramento só a leitura continua liberada, para a ata não mudar.
async function bloquearConselhoEncerrado(req, res, next) {
  if (req.method === 'GET') {
    return next();
  }
  try {
    const conselho = await conselhoModel.findById(req.params.conselhoId);
    if (conselho?.status === 'encerrado') {
      return next(new ApiError(409, 'Este conselho já foi encerrado e não pode mais ser alterado'));
    }
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = bloquearConselhoEncerrado;
