const conselhoModel = require('../models/conselho.model');
const ApiError = require('../utils/ApiError');
const { permissoesDe } = require('./autorizar');

const mesmosIds = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

// PUT /conselhos/:id. conselhos.gerenciar altera tudo (nome, turmas, participantes, data, status).
// conselhos.registrar só grava a lista de presença: o corpo traz apenas `servidores`, com os
// mesmos participantes já convocados.
async function autorizarAtualizacaoConselho(req, res, next) {
  try {
    const permissoes = await permissoesDe(req);
    if (permissoes.has('conselhos.gerenciar')) {
      return next();
    }

    const campos = Object.keys(req.body).filter((campo) => req.body[campo] !== undefined);
    const soPresenca = campos.length === 1 && campos[0] === 'servidores' && Array.isArray(req.body.servidores);
    if (permissoes.has('conselhos.registrar') && soPresenca) {
      const conselho = await conselhoModel.findById(req.params.id);
      if (!conselho) {
        return next(); // o controller responde 404
      }
      const convocados = conselho.servidores.map((s) => s.usuarioId);
      if (mesmosIds(req.body.servidores.map((s) => s.usuarioId), convocados)) {
        return next();
      }
    }

    next(new ApiError(403, 'Seu perfil não tem permissão para esta ação'));
  } catch (error) {
    next(error);
  }
}

module.exports = autorizarAtualizacaoConselho;
