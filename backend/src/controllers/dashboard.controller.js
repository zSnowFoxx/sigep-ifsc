const dashboardModel = require('../models/dashboard.model');
const { resolverEscopoAcademico } = require('../middlewares/acessoAluno');
const asyncHandler = require('../utils/asyncHandler');

// ?periodo=2026.1 (opcional) restringe os números e as opções às turmas do período.
const periodoDaQuery = (req) =>
  typeof req.query.periodo === 'string' && req.query.periodo.trim() ? req.query.periodo.trim() : undefined;

const getStats = asyncHandler(async (req, res) => {
  const escopo = await resolverEscopoAcademico(req);
  const stats = await dashboardModel.getStats(periodoDaQuery(req), escopo);
  res.json({ success: true, data: stats });
});

const getFilterOptions = asyncHandler(async (req, res) => {
  const escopo = await resolverEscopoAcademico(req);
  const options = await dashboardModel.getFilterOptions(periodoDaQuery(req), escopo);
  res.json({ success: true, data: options });
});

// Filtros opcionais via query string: ?periodo=2026.1&curso=...&fase=2ª Fase&turma=...&disciplina=...
const RISK_FILTERS = ['periodo', 'curso', 'fase', 'turma', 'disciplina'];

const getRiskStudents = asyncHandler(async (req, res) => {
  const escopo = await resolverEscopoAcademico(req);
  const filters = Object.fromEntries(
    RISK_FILTERS.filter((key) => typeof req.query[key] === 'string' && req.query[key].trim()).map((key) => [
      key,
      req.query[key].trim()
    ])
  );
  const students = await dashboardModel.findRiskStudents(filters, escopo);
  res.json({ success: true, data: students });
});

// Mesmos filtros do painel de risco: ?periodo=&curso=&fase=&turma=&disciplina=
const getEstatisticas = asyncHandler(async (req, res) => {
  const escopo = await resolverEscopoAcademico(req);
  const filters = Object.fromEntries(
    RISK_FILTERS.filter((key) => typeof req.query[key] === 'string' && req.query[key].trim()).map((key) => [
      key,
      req.query[key].trim()
    ])
  );
  res.json({ success: true, data: await dashboardModel.getEstatisticas(filters, escopo) });
});

module.exports = {
  getEstatisticas,
  getStats,
  getFilterOptions,
  getRiskStudents
};
