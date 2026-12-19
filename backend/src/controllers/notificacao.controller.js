const notificacaoModel = require('../models/notificacao.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('../middlewares/autorizar');

const getAll = asyncHandler(async (req, res) => {
  const permissoes = await permissoesDe(req);
  try {
    await notificacaoModel.sincronizarAlertasDoUsuario(req.user.id, permissoes);
  } catch (error) {
    console.error('Falha ao sincronizar alertas automáticos:', error);
  }

  const dados = await notificacaoModel.findByUsuario(req.user.id, { permissoes });
  res.json({ success: true, data: dados });
});

const marcarLida = asyncHandler(async (req, res) => {
  const ok = await notificacaoModel.marcarLida(req.user.id, req.params.id);
  if (!ok) {
    throw new ApiError(404, 'Notificação não encontrada');
  }
  res.json({ success: true, data: { id: Number(req.params.id), lida: true } });
});

const marcarTodasLidas = asyncHandler(async (req, res) => {
  await notificacaoModel.marcarTodasLidas(req.user.id);
  res.json({ success: true, data: { ok: true } });
});

module.exports = {
  getAll,
  marcarLida,
  marcarTodasLidas
};
