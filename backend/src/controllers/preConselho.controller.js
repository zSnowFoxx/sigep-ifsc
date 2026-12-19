const preConselhoModel = require('../models/preConselho.model');
const conselhoModel = require('../models/conselho.model');
const gerarPreConselhoPdf = require('../utils/preConselhoPdf');
const { podeVerTodos } = require('../middlewares/acessoConselho');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// ── Rotas Públicas (anônimas, sem autenticação) ──────────────────────────────

const getFormularioPublico = asyncHandler(async (req, res) => {
  const form = await preConselhoModel.findFormularioPublicoPorToken(req.params.token);
  if (!form) {
    throw new ApiError(404, 'Formulário de Pré-Conselho não encontrado');
  }
  res.json({ success: true, data: form });
});

const enviarRespostaPublica = asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const obrigatorios = [
    ['turmaId', 'Selecione a sua turma'],
    ['dificuldadeIrAulas', 'Informe se tem enfrentado dificuldades para vir às aulas'],
    ['dedicacao', 'Informe como avalia sua dedicação ao curso'],
    ['avaliacoesRefletem', 'Informe se as avaliações refletem o que você aprendeu'],
    ['participacaoTurma', 'Informe como avalia a participação da sua turma'],
    ['infraestruturaNota', 'Informe como avalia a infraestrutura'],
    ['atendimentoNota', 'Informe como avalia o atendimento da coordenação e equipe pedagógica']
  ];

  const erros = [];
  for (const [campo, msg] of obrigatorios) {
    if (campo === 'turmaId') {
      if (!Number.isInteger(Number(body.turmaId)) || Number(body.turmaId) <= 0) erros.push(msg);
    } else if (typeof body[campo] !== 'string' || !body[campo].trim()) {
      erros.push(msg);
    }
  }
  if (!Array.isArray(body.dificuldadesSemestre) || body.dificuldadesSemestre.length === 0) {
    erros.push('Selecione ao menos uma opção em dificuldades enfrentadas neste semestre');
  }
  if (!Array.isArray(body.resolucaoDuvidas) || body.resolucaoDuvidas.length === 0) {
    erros.push('Selecione ao menos uma opção em como costuma resolver dúvidas');
  }
  if (!Array.isArray(body.fatoresPositivos) || body.fatoresPositivos.length === 0) {
    erros.push('Selecione ao menos um fator positivo nas disciplinas');
  }

  if (erros.length > 0) {
    throw new ApiError(400, erros[0], erros);
  }

  await preConselhoModel.registrarRespostaAnonima(req.params.token, body);
  res.status(201).json({ success: true, message: 'Resposta registrada de forma anônima com sucesso!' });
});

// ── Rotas Autenticadas (dentro de /api/conselhos/:conselhoId/pre-conselho) ───

const getResumo = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.conselhoId);
  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }
  if (conselho.tipo === 3) {
    const resumo = await preConselhoModel.obterResumoPreConselho(conselho.id);
    return res.json({ success: true, data: { ...resumo, preConselhoNome: conselho.nome } });
  }
  // Conselho Intermediário (1) ou Final (2): busca o Pré-Conselho vinculado na cadeia de origem.
  const origem = await preConselhoModel.encontrarPreConselhoVinculado(conselho.id);
  if (!origem) {
    return res.json({ success: true, data: null });
  }
  const resumo = await preConselhoModel.obterResumoPreConselho(origem.id);
  return res.json({ success: true, data: { ...resumo, preConselhoNome: origem.nome } });
});

const toggleLink = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.conselhoId);
  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }
  if (conselho.tipo !== 3) {
    throw new ApiError(400, 'Este conselho não é um Pré-Conselho');
  }
  if (conselho.status === 'encerrado') {
    throw new ApiError(409, 'Este Pré-Conselho já foi encerrado');
  }
  const ativo = Boolean(req.body?.ativo);
  const link = await preConselhoModel.setLinkAtivo(conselho.id, ativo);
  res.json({ success: true, data: link });
});

const transferir = asyncHandler(async (req, res) => {
  const destinoConselhoId = Number(req.body?.destinoConselhoId);
  if (!Number.isInteger(destinoConselhoId) || destinoConselhoId <= 0) {
    throw new ApiError(400, 'Informe o conselho de destino válido (Intermediário ou Final)');
  }

  // Garante que o usuário também tem acesso ao conselho de destino (não apenas ao Pré-Conselho de origem).
  if (!(await podeVerTodos(req))) {
    const vinculadoDestino = await conselhoModel.usuarioVinculado(destinoConselhoId, req.user.id);
    if (vinculadoDestino === false) {
      throw new ApiError(403, 'Você não tem permissão para transferir dados para este conselho de destino');
    }
  }

  const resultado = await preConselhoModel.transferirParaConselho(
    Number(req.params.conselhoId),
    destinoConselhoId
  );
  res.json({ success: true, data: resultado });
});

const baixarPdf = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.conselhoId);
  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }

  let alvo = conselho;
  if (conselho.tipo !== 3) {
    const origem = await preConselhoModel.encontrarPreConselhoVinculado(conselho.id);
    if (!origem) {
      throw new ApiError(404, 'Nenhum Pré-Conselho vinculado a este conselho');
    }
    alvo = (await conselhoModel.findById(origem.id)) ?? { id: origem.id, nome: origem.nome, status: 'encerrado' };
  }

  const resumo = await preConselhoModel.obterResumoPreConselho(alvo.id);
  const doc = gerarPreConselhoPdf({ conselho: alvo, resumo });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="relatorio-pre-conselho-${alvo.id}.pdf"`);
  doc.pipe(res);
  doc.end();
});

module.exports = {
  getFormularioPublico,
  enviarRespostaPublica,
  getResumo,
  baixarPdf,
  toggleLink,
  transferir
};
