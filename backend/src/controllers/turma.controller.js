const turmaModel = require('../models/turma.model');
const { resolverEscopoAcademico, podeVerTodosAlunos } = require('../middlewares/acessoAluno');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const cursoModel = require('../models/curso.model');

// A fase precisa existir no curso da turma (1 até cursos.fases; sem limite se o curso não define fases).
// Sem alunos.ver_todos, o coordenador só pode criar/alterar turmas nos cursos que coordena.
async function validarCursoEFase(req, cursoId, fase) {
  const curso = await cursoModel.findById(cursoId);
  if (!curso) {
    throw new ApiError(400, 'cursoId ou periodoId inválido');
  }
  if (!(await podeVerTodosAlunos(req)) && Number(curso.coordenador_id) !== Number(req.user?.id)) {
    throw new ApiError(403, 'Você só pode cadastrar ou alterar turmas dos cursos que coordena');
  }
  if (fase !== null && fase !== undefined && curso.fases && fase > curso.fases) {
    throw new ApiError(400, `fase deve estar entre 1 e ${curso.fases} (fases do curso)`);
  }
}

const getAll = asyncHandler(async (req, res) => {
  const escopo = await resolverEscopoAcademico(req);
  const turmas = await turmaModel.findAll(escopo);
  res.json({ success: true, data: turmas });
});

const getById = asyncHandler(async (req, res) => {
  const escopo = await resolverEscopoAcademico(req);
  const turma = await turmaModel.findById(req.params.id);

  if (!turma) {
    throw new ApiError(404, 'Turma não encontrada');
  }

  if (!(await turmaModel.usuarioPodeVer(turma.id, escopo))) {
    throw new ApiError(403, 'Você só tem acesso às turmas do curso ao qual faz parte');
  }

  res.json({ success: true, data: turma });
});

const create = asyncHandler(async (req, res) => {
  const { nome, cursoId, periodoId, fase } = req.body;
  await validarCursoEFase(req, cursoId, fase);

  try {
    const turma = await turmaModel.create({ nome, cursoId, periodoId, fase });
    res.status(201).json({ success: true, data: turma });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'Já existe uma turma com esse nome neste período');
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
      throw new ApiError(400, 'cursoId ou periodoId inválido');
    }
    throw error;
  }
});

const update = asyncHandler(async (req, res) => {
  const { nome, cursoId, periodoId, fase } = req.body;

  const existing = await turmaModel.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Turma não encontrada');
  }
  if (fase !== undefined || cursoId !== undefined) {
    await validarCursoEFase(req, cursoId ?? existing.curso_id, fase !== undefined ? fase : existing.fase);
  } else {
    await validarCursoEFase(req, existing.curso_id, null);
  }

  try {
    const turma = await turmaModel.update(req.params.id, { nome, cursoId, periodoId, fase });
    res.json({ success: true, data: turma });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'Já existe uma turma com esse nome neste período');
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
      throw new ApiError(400, 'cursoId ou periodoId inválido');
    }
    throw error;
  }
});

const remove = asyncHandler(async (req, res) => {
  const existing = await turmaModel.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Turma não encontrada');
  }

  try {
    await turmaModel.remove(req.params.id);
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      throw new ApiError(409, 'Não é possível excluir: turma possui diários, conselhos, encaminhamentos ou atendimentos');
    }
    throw error;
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
