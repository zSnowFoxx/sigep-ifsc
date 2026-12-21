const atendimentoSocialModel = require('../models/atendimentoSocial.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { isForeignKeyViolation } = require('../utils/dbErrors');

function pickFields(body) {
  return Object.fromEntries(atendimentoSocialModel.FIELDS.map((field) => [field, body[field]]));
}

async function salvarOuErro400(work) {
  try {
    return await work();
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new ApiError(400, 'alunoId inválido');
    }
    throw error;
  }
}

// ?alunoId=N: histórico de um aluno.
const getAll = asyncHandler(async (req, res) => {
  const alunoId = req.query.alunoId !== undefined ? Number(req.query.alunoId) : undefined;
  if (alunoId !== undefined && (!Number.isInteger(alunoId) || alunoId <= 0)) {
    throw new ApiError(400, 'alunoId deve ser um número inteiro positivo');
  }
  res.json({ success: true, data: await atendimentoSocialModel.findAll({ alunoId }) });
});

const getAlunos = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await atendimentoSocialModel.findAlunos() });
});

const getById = asyncHandler(async (req, res) => {
  const atendimento = await atendimentoSocialModel.findById(req.params.id);
  if (!atendimento) {
    throw new ApiError(404, 'Atendimento social não encontrado');
  }
  res.json({ success: true, data: atendimento });
});

const create = asyncHandler(async (req, res) => {
  const atendimento = await salvarOuErro400(() => atendimentoSocialModel.create(pickFields(req.body), req.user.id));
  res.status(201).json({ success: true, data: atendimento });
});

const update = asyncHandler(async (req, res) => {
  const atual = await atendimentoSocialModel.findById(req.params.id);
  if (!atual) {
    throw new ApiError(404, 'Atendimento social não encontrado');
  }
  const dados = pickFields(req.body);
  // "Outros" exige o texto; ao trocar para "Outros" sem mandar o texto, vale o que já estava gravado.
  if (dados.motivo === 'Outros' && dados.motivoOutro === undefined && !atual.motivo_outro) {
    throw new ApiError(400, 'Dados inválidos', ['motivoOutro é obrigatório quando o motivo é "Outros"']);
  }
  const atendimento = await salvarOuErro400(() => atendimentoSocialModel.update(req.params.id, dados, atual));
  res.json({ success: true, data: atendimento });
});

const remove = asyncHandler(async (req, res) => {
  const removido = await atendimentoSocialModel.remove(req.params.id);
  if (!removido) {
    throw new ApiError(404, 'Atendimento social não encontrado');
  }
  res.status(204).send();
});

// Resumo para a tela do conselho (rota /conselhos/:conselhoId/atendimentos-sociais).
const resumoDoConselho = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await atendimentoSocialModel.resumoDoConselho(req.params.conselhoId) });
});

module.exports = { getAll, getAlunos, getById, create, update, remove, resumoDoConselho };
