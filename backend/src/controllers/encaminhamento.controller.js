const encaminhamentoModel = require('../models/encaminhamento.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { isForeignKeyViolation, isNullViolation } = require('../utils/dbErrors');
const { notificarEncaminhamentoCriado } = require('../utils/notificacoes');
const { podeVerTodos } = require('../middlewares/acessoEncaminhamento');
const { permissoesDe } = require('../middlewares/autorizar');
const alunoModel = require('../models/aluno.model');
const conselhoModel = require('../models/conselho.model');

// Só abre encaminhamento para aluno que o usuário enxerga: com conselhoId, um conselho que ele
// pode abrir e em cujas turmas o aluno está; sem, um aluno das turmas dele (ou alunos.ver_todos).
async function exigirAlunoNoEscopo(req, { alunoId, conselhoId }) {
  if (alunoId === undefined || alunoId === null) return;
  const permissoes = await permissoesDe(req);
  if (conselhoId) {
    const podeAbrir =
      permissoes.has('conselhos.ver_todos') || (await conselhoModel.usuarioVinculado(conselhoId, req.user.id));
    if (podeAbrir === false) {
      throw new ApiError(403, 'Você só pode abrir encaminhamentos nos conselhos em que foi convocado');
    }
    if (podeAbrir && !(await conselhoModel.alunoNoConselho(conselhoId, alunoId))) {
      throw new ApiError(400, 'O aluno não está matriculado em nenhuma turma deste conselho');
    }
    return;
  }
  if (permissoes.has('alunos.ver_todos')) return;
  if (!(await alunoModel.usuarioPodeVer(alunoId, { verTodos: false, usuarioId: req.user.id }))) {
    throw new ApiError(403, 'Você só pode abrir encaminhamentos para alunos das suas turmas');
  }
}

function pickFields(body) {
  return Object.fromEntries(encaminhamentoModel.FIELDS.map((field) => [field, body[field]]));
}

async function saveOrBadRequest(work) {
  try {
    return await work();
  } catch (error) {
    if (isNullViolation(error)) {
      throw new ApiError(400, 'O aluno não está matriculado em nenhuma turma; informe turmaId');
    }
    if (isForeignKeyViolation(error)) {
      throw new ApiError(400, 'alunoId, turmaId, conselhoId ou servidorResponsavelId inválido');
    }
    throw error;
  }
}

const getAll = asyncHandler(async (req, res) => {
  const encaminhamentos = (await podeVerTodos(req))
    ? await encaminhamentoModel.findAll()
    : await encaminhamentoModel.findEnvolvidos(req.user.id);
  res.json({ success: true, data: encaminhamentos });
});

const getById = asyncHandler(async (req, res) => {
  const encaminhamento = await encaminhamentoModel.findById(req.params.id);

  if (!encaminhamento) {
    throw new ApiError(404, 'Encaminhamento não encontrado');
  }

  res.json({ success: true, data: encaminhamento });
});

const create = asyncHandler(async (req, res) => {
  const campos = pickFields(req.body);
  await exigirAlunoNoEscopo(req, campos);
  const encaminhamento = await saveOrBadRequest(() => encaminhamentoModel.create({ ...campos, criadoPor: req.user.id }));
  await notificarEncaminhamentoCriado(encaminhamento);
  res.status(201).json({ success: true, data: encaminhamento });
});

const update = asyncHandler(async (req, res) => {
  const existing = await encaminhamentoModel.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Encaminhamento não encontrado');
  }
  if (existing.status === 'finalizado') {
    throw new ApiError(409, 'Encaminhamento finalizado não pode mais ser alterado');
  }

  const encaminhamento = await saveOrBadRequest(() =>
    encaminhamentoModel.update(req.params.id, pickFields(req.body))
  );
  res.json({ success: true, data: encaminhamento });
});

const remove = asyncHandler(async (req, res) => {
  const existing = await encaminhamentoModel.findById(req.params.id);
  if (existing?.status === 'finalizado') {
    throw new ApiError(409, 'Encaminhamento finalizado não pode ser excluído: o histórico é preservado');
  }

  const removed = await encaminhamentoModel.remove(req.params.id);

  if (!removed) {
    throw new ApiError(404, 'Encaminhamento não encontrado');
  }

  res.status(204).send();
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove
};
