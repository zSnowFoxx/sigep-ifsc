const registroModel = require('../models/registroDocente.model');
const conselhoModel = require('../models/conselho.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { isForeignKeyViolation, isNullViolation } = require('../utils/dbErrors');
const { permissoesDe } = require('../middlewares/autorizar');

// Só o docente do registro altera ou exclui; quem gerencia conselhos pode corrigir qualquer um.
async function exigirAutoria(req, registro) {
  if (registro.docente_id === req.user.id) return;
  if ((await permissoesDe(req)).has('conselhos.gerenciar')) return;
  throw new ApiError(403, 'Só o docente que fez o registro (ou a coordenação) pode alterá-lo ou excluí-lo');
}

// O autor do registro é quem está logado; só quem gerencia conselhos registra (ou corrige) em nome
// de outro docente. O aluno precisa estar matriculado em uma turma do conselho.
async function camposPermitidos(req, { criando }) {
  const campos = pickFields(req.body);
  if (!(await permissoesDe(req)).has('conselhos.gerenciar')) {
    campos.docenteId = criando ? req.user.id : undefined;
  }
  if (campos.alunoId !== undefined && !(await conselhoModel.alunoNoConselho(req.params.conselhoId, campos.alunoId))) {
    throw new ApiError(400, 'O aluno não está matriculado em nenhuma turma deste conselho');
  }
  return campos;
}

function pickFields(body) {
  return Object.fromEntries(registroModel.FIELDS.map((field) => [field, body[field]]));
}

async function ensureConselhoExists(conselhoId) {
  if (!(await conselhoModel.findById(conselhoId))) {
    throw new ApiError(404, 'Conselho não encontrado');
  }
}

async function saveOrBadRequest(work) {
  try {
    return await work();
  } catch (error) {
    if (isNullViolation(error)) {
      throw new ApiError(400, 'O aluno não está matriculado em nenhuma turma; informe turmaId');
    }
    if (isForeignKeyViolation(error)) {
      throw new ApiError(400, 'alunoId, docenteId, turmaId ou encaminhamentoId inválido');
    }
    throw error;
  }
}

const getAll = asyncHandler(async (req, res) => {
  await ensureConselhoExists(req.params.conselhoId);

  const registros = await registroModel.findAllByConselho(req.params.conselhoId);
  res.json({ success: true, data: registros });
});

const getById = asyncHandler(async (req, res) => {
  const registro = await registroModel.findOne(req.params.conselhoId, req.params.id);

  if (!registro) {
    throw new ApiError(404, 'Registro docente não encontrado');
  }

  res.json({ success: true, data: registro });
});

const create = asyncHandler(async (req, res) => {
  await ensureConselhoExists(req.params.conselhoId);

  const campos = await camposPermitidos(req, { criando: true });
  const registro = await saveOrBadRequest(() => registroModel.create(req.params.conselhoId, campos));
  res.status(201).json({ success: true, data: registro });
});

const update = asyncHandler(async (req, res) => {
  const existing = await registroModel.findOne(req.params.conselhoId, req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Registro docente não encontrado');
  }
  await exigirAutoria(req, existing);
  const campos = await camposPermitidos(req, { criando: false });

  const registro = await saveOrBadRequest(() => registroModel.update(req.params.conselhoId, req.params.id, campos));
  res.json({ success: true, data: registro });
});

const remove = asyncHandler(async (req, res) => {
  const existing = await registroModel.findOne(req.params.conselhoId, req.params.id);
  if (existing) {
    await exigirAutoria(req, existing);
  }

  const removed = await registroModel.remove(req.params.conselhoId, req.params.id);

  if (!removed) {
    throw new ApiError(404, 'Registro docente não encontrado');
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
