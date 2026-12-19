const logAuditoriaModel = require('../models/logAuditoria.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Filtros e paginação validados em validateQuery (req.filtros).
const getAll = asyncHandler(async (req, res) => {
  const logs = await logAuditoriaModel.findAll(req.filtros);
  res.json({ success: true, data: logs });
});

const getOpcoes = asyncHandler(async (req, res) => {
  const opcoes = await logAuditoriaModel.findOpcoes();
  res.json({ success: true, data: opcoes });
});

const getById = asyncHandler(async (req, res) => {
  const log = await logAuditoriaModel.findById(req.params.id);

  if (!log) {
    throw new ApiError(404, 'Log de auditoria não encontrado');
  }

  res.json({ success: true, data: log });
});

module.exports = {
  getAll,
  getOpcoes,
  getById
};
