const logAuditoriaModel = require('../models/logAuditoria.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('../middlewares/autorizar');
const { CONTEUDO_NO_LOG, SIGILOSAS } = require('../utils/rbac');

// Tabelas cujo conteúdo este usuário não pode ver no log (utils/rbac.js: CONTEUDO_NO_LOG).
async function tabelasOcultas(req) {
  const permissoes = await permissoesDe(req);
  return Object.entries(CONTEUDO_NO_LOG)
    .filter(([, permissao]) => !permissoes.has(permissao))
    .map(([tabela]) => tabela);
}

// O evento continua visível (quem, o quê, quando), mas sem os dados do registro.
function ocultarConteudo(log, ocultas) {
  if (!ocultas.includes(log.tabela_afetada)) return log;
  return {
    ...log,
    dados_anteriores: null,
    dados_novos: null,
    conteudoRestrito: true,
    sigiloso: SIGILOSAS.has(log.tabela_afetada)
  };
}

// Filtros e paginação validados em validateQuery (req.filtros).
const getAll = asyncHandler(async (req, res) => {
  const ocultas = await tabelasOcultas(req);
  const logs = await logAuditoriaModel.findAll({ ...req.filtros, tabelasOcultas: ocultas });
  res.json({ success: true, data: { ...logs, itens: logs.itens.map((log) => ocultarConteudo(log, ocultas)) } });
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

  res.json({ success: true, data: ocultarConteudo(log, await tabelasOcultas(req)) });
});

module.exports = {
  tabelasOcultas,
  getAll,
  getOpcoes,
  getById
};
