const conselhoModel = require('../models/conselho.model');
const ataModel = require('../models/ata.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const gerarAtaPdf = require('../utils/ataPdfModerno');
const { isForeignKeyViolation } = require('../utils/dbErrors');
const { notificarConselhoCriado, notificarConselhoEncerrado } = require('../utils/notificacoes');
const { enviarConvocacoes, enviarConvocacoesDaAlteracao } = require('../utils/convocacao');
const { podeVerTodos } = require('../middlewares/acessoConselho');


const textoOuNulo = (valor) => (valor === undefined ? undefined : typeof valor === 'string' && valor.trim() ? valor.trim() : null);

function pickFields(body) {
  const { nome, tipo, status, conselhoOrigemId, dataRealizacao, modalidade, turmaIds, servidores } = body;
  const campos = {
    nome,
    tipo,
    status,
    conselhoOrigemId,
    dataRealizacao,
    modalidade,
    local: textoOuNulo(body.local),
    linkReuniao: textoOuNulo(body.linkReuniao),
    turmaIds,
    servidores
  };
  // Ao trocar a modalidade, apaga o dado que deixou de valer (sala de uma reunião remota etc.).
  if (modalidade === 'presencial') campos.linkReuniao = null;
  if (modalidade === 'remoto') campos.local = null;
  return campos;
}

async function saveOrBadRequest(work) {
  try {
    return await work();
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new ApiError(400, 'turmaIds, servidores ou conselhoOrigemId contém registro inexistente');
    }
    throw error;
  }
}

const getAll = asyncHandler(async (req, res) => {
  const conselhos = (await podeVerTodos(req))
    ? await conselhoModel.findAll()
    : await conselhoModel.findVinculados(req.user.id);
  res.json({ success: true, data: conselhos });
});

const getById = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.id);

  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }

  res.json({ success: true, data: conselho });
});

const create = asyncHandler(async (req, res) => {
  const conselho = await saveOrBadRequest(() => conselhoModel.create(pickFields(req.body)));
  // Aviso no sistema (convocados e coordenação) e o e-mail de convocação de cada servidor.
  await Promise.all([notificarConselhoCriado(conselho), enviarConvocacoes(conselho, { autorId: req.user?.id ?? null })]);
  res.status(201).json({ success: true, data: conselho });
});

const update = asyncHandler(async (req, res) => {
  const existing = await conselhoModel.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Conselho não encontrado');
  }

  if (req.body.conselhoOrigemId === existing.id) {
    throw new ApiError(400, 'Um conselho não pode ser a própria origem');
  }

  // A ata é o registro oficial: depois do encerramento, o conselho não muda mais.
  if (existing.status === 'encerrado') {
    throw new ApiError(409, 'Este conselho já foi encerrado e não pode mais ser alterado');
  }

  // Conselho final só encerra com parecer de todos os alunos das turmas.
  const encerrando = req.body.status === 'encerrado' && existing.status !== 'encerrado';

  // Só os presentes assinam a ata: sem nenhum presente registrado, ela nunca poderia ser assinada,
  // e depois do encerramento a presença não muda mais.
  // presente omitido no corpo mantém a presença já gravada (como em conselhoModel.setServidores).
  const presencaGravada = new Map((existing.servidores ?? []).map((s) => [s.usuarioId, s.presente]));
  const servidoresFinais = (req.body.servidores ?? existing.servidores ?? []).map((s) => ({
    ...s,
    presente: s.presente ?? presencaGravada.get(s.usuarioId) ?? null
  }));
  if (encerrando && !servidoresFinais.some((s) => s.presente === true)) {
    throw new ApiError(
      409,
      'Registre a presença dos participantes antes de encerrar: só os membros presentes podem assinar a ata'
    );
  }
  if (encerrando && (req.body.tipo ?? existing.tipo) === 2) {
    const pendentes = await conselhoModel.countAlunosSemParecer(existing.id);
    if (pendentes > 0) {
      throw new ApiError(
        409,
        `Não é possível encerrar: ${pendentes} aluno(s) ainda sem parecer na Avaliação Discente`
      );
    }
  }

  const conselho = await saveOrBadRequest(() => conselhoModel.update(req.params.id, pickFields(req.body)));

  // Congela o snapshot JSON da ata no momento do encerramento para que alterações posteriores
  // em notas, cadastros ou painel de risco não alterem o documento oficial nem seu hash.
  if (encerrando) {
    await ataModel.congelarAta(conselho, { responsavelId: req.user?.id ?? null });
    await notificarConselhoEncerrado(conselho);
  } else {
    // Novos convocados recebem a convocação; com a data alterada, os demais recebem a nova data.
    await enviarConvocacoesDaAlteracao(existing, conselho, { autorId: req.user?.id ?? null });
  }

  res.json({ success: true, data: conselho });
});

const remove = asyncHandler(async (req, res) => {
  // A ata congelada e as assinaturas sairiam junto (ON DELETE CASCADE): o registro oficial fica.
  const existing = await conselhoModel.findById(req.params.id);
  if (existing?.status === 'encerrado') {
    throw new ApiError(409, 'Conselho encerrado não pode ser excluído: a ata oficial e as assinaturas são preservadas');
  }

  const removed = await conselhoModel.remove(req.params.id);

  if (!removed) {
    throw new ApiError(404, 'Conselho não encontrado');
  }

  res.status(204).send();
});

// A ata é o registro final da reunião, então só sai depois do encerramento.
const ata = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.id);

  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }
  if (conselho.status !== 'encerrado') {
    throw new ApiError(409, 'A ata só pode ser emitida depois que o conselho for encerrado');
  }

  const dados = await ataModel.obterDadosAtaParaEmissao(conselho);

  // Gera o PDF antes de definir os cabeçalhos: se a geração falhar, o errorHandler responde
  // com JSON de erro, e não um "PDF" com conteúdo inválido.
  const documento = gerarAtaPdf(dados);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ata-conselho-${conselho.id}.pdf"`);
  documento.on('error', (erro) => res.destroy(erro));
  documento.pipe(res);
  documento.end();
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
  ata
};
