const acompanhamentoModel = require('../models/acompanhamento.model');
const encaminhamentoModel = require('../models/encaminhamento.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { isForeignKeyViolation } = require('../utils/dbErrors');
const { podeVerTodos } = require('../middlewares/acessoEncaminhamento');

function pickFields(body) {
  return Object.fromEntries(acompanhamentoModel.FIELDS.map((field) => [field, body[field]]));
}

async function ensureEncaminhamentoExists(encaminhamentoId) {
  const encaminhamento = await encaminhamentoModel.findById(encaminhamentoId);
  if (!encaminhamento) {
    throw new ApiError(404, 'Encaminhamento não encontrado');
  }
  return encaminhamento;
}

// O histórico de um encaminhamento finalizado não muda mais.
async function ensureEncaminhamentoAberto(encaminhamentoId) {
  const encaminhamento = await ensureEncaminhamentoExists(encaminhamentoId);
  if (encaminhamento.status === 'finalizado') {
    throw new ApiError(409, 'Encaminhamento finalizado: o histórico não pode mais ser alterado');
  }
}

// Cada relato só é alterado ou excluído por quem o escreveu; os do sistema (sem autor), por ninguém.
function exigirAutoria(req, acompanhamento) {
  if (acompanhamento.autor_id === null || acompanhamento.autor_id !== req.user.id) {
    throw new ApiError(403, 'Só o autor do relato pode alterá-lo ou excluí-lo');
  }
}

async function saveOrBadRequest(work) {
  try {
    return await work();
  } catch (error) {
    // A única FK de usuário é o autor, vindo do token: só falha se o usuário foi removido.
    if (isForeignKeyViolation(error)) {
      throw new ApiError(401, 'Usuário da sessão não encontrado');
    }
    throw error;
  }
}

const getAllFromAllEncaminhamentos = asyncHandler(async (req, res) => {
  // Sem encaminhamentos.ver_todos, só o histórico dos encaminhamentos em que o usuário está envolvido.
  const acompanhamentos = (await podeVerTodos(req))
    ? await acompanhamentoModel.findAll()
    : await acompanhamentoModel.findAllByEncaminhamentos(
        (await encaminhamentoModel.findEnvolvidos(req.user.id)).map((e) => e.id)
      );
  res.json({ success: true, data: acompanhamentos });
});

const getAll = asyncHandler(async (req, res) => {
  await ensureEncaminhamentoExists(req.params.encaminhamentoId);

  const acompanhamentos = await acompanhamentoModel.findAllByEncaminhamento(req.params.encaminhamentoId);
  res.json({ success: true, data: acompanhamentos });
});

const getById = asyncHandler(async (req, res) => {
  const acompanhamento = await acompanhamentoModel.findOne(req.params.encaminhamentoId, req.params.id);

  if (!acompanhamento) {
    throw new ApiError(404, 'Acompanhamento não encontrado');
  }

  res.json({ success: true, data: acompanhamento });
});

const create = asyncHandler(async (req, res) => {
  await ensureEncaminhamentoAberto(req.params.encaminhamentoId);

  const acompanhamento = await saveOrBadRequest(() =>
    acompanhamentoModel.create(req.params.encaminhamentoId, { ...pickFields(req.body), autorId: req.user.id })
  );
  res.status(201).json({ success: true, data: acompanhamento });
});

const update = asyncHandler(async (req, res) => {
  const existing = await acompanhamentoModel.findOne(req.params.encaminhamentoId, req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Acompanhamento não encontrado');
  }
  exigirAutoria(req, existing);
  await ensureEncaminhamentoAberto(req.params.encaminhamentoId);

  const acompanhamento = await saveOrBadRequest(() =>
    acompanhamentoModel.update(req.params.encaminhamentoId, req.params.id, pickFields(req.body))
  );
  res.json({ success: true, data: acompanhamento });
});

const remove = asyncHandler(async (req, res) => {
  const existing = await acompanhamentoModel.findOne(req.params.encaminhamentoId, req.params.id);
  if (existing) {
    exigirAutoria(req, existing);
    await ensureEncaminhamentoAberto(req.params.encaminhamentoId);
  }

  const removed = await acompanhamentoModel.remove(req.params.encaminhamentoId, req.params.id);

  if (!removed) {
    throw new ApiError(404, 'Acompanhamento não encontrado');
  }

  res.status(204).send();
});

module.exports = {
  getAllFromAllEncaminhamentos,
  getAll,
  getById,
  create,
  update,
  remove
};
