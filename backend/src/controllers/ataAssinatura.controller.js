const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const conselhoModel = require('../models/conselho.model');
const ataModel = require('../models/ata.model');
const ataAssinaturaModel = require('../models/ataAssinatura.model');
const notificacaoModel = require('../models/notificacao.model');
const userModel = require('../models/user.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { registrarLog, origemDaRequisicao } = require('../utils/auditoria');
const { notificarAtaTotalmenteAssinada } = require('../utils/notificacoes');

function gerarCodigoVerificacao() {
  const hex = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

// Lista os membros presentes (aptos a assinar) e o status de assinatura de cada um.
// Coordenadores só são elegíveis se estiverem registrados como presentes em conselhos_servidores.
const getByConselho = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.conselhoId);
  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }
  if (conselho.status !== 'encerrado') {
    throw new ApiError(409, 'As assinaturas da ata só ficam disponíveis depois que o conselho for encerrado');
  }

  const ata = await ataModel.obterDadosAtaParaEmissao(conselho);
  const assinaturasPorUsuario = new Map(ata.assinaturas.map((a) => [a.usuario_id, a]));
  const coordenadorIds = new Set(ata.coordenacao.map((c) => c.coordenador_id).filter(Boolean));

  const presentes = ata.conselho.servidores.filter((s) => s.presente === true);
  const membros = presentes.map((s) => {
    const servidor = ata.servidores.get(s.usuarioId);
    const assinatura = assinaturasPorUsuario.get(s.usuarioId);
    return {
      usuarioId: s.usuarioId,
      nome: servidor?.nome ?? assinatura?.nome ?? `Servidor ${s.usuarioId}`,
      siape: servidor?.siape ?? assinatura?.siape ?? null,
      cargo: servidor?.cargo ?? assinatura?.cargo ?? null,
      coordenador: coordenadorIds.has(s.usuarioId),
      assinado: Boolean(assinatura),
      assinadoEm: assinatura?.assinado_em ?? null,
      codigoVerificacao: assinatura?.codigo_verificacao ?? null
    };
  });

  const usuarioId = req.user.id;
  const usuarioPodeAssinar = presentes.some((s) => s.usuarioId === usuarioId);
  const usuarioJaAssinou = assinaturasPorUsuario.has(usuarioId);

  res.json({
    success: true,
    data: {
      conselhoId: conselho.id,
      hashDocumento: ata.hashDocumento ?? null,
      geradaEm: ata.geradaEm ?? null,
      totalPresentes: membros.length,
      totalAssinadas: membros.filter((m) => m.assinado).length,
      usuarioPodeAssinar,
      usuarioJaAssinou,
      membros
    }
  });
});

// Assinatura eletrônica do próprio membro presente, mediante reconfirmação com a senha da conta.
const assinar = asyncHandler(async (req, res) => {
  const conselho = await conselhoModel.findById(req.params.conselhoId);
  if (!conselho) {
    throw new ApiError(404, 'Conselho não encontrado');
  }
  if (conselho.status !== 'encerrado') {
    throw new ApiError(409, 'A ata só pode ser assinada depois que o conselho for encerrado');
  }

  // Regra: apenas membros registrados como presentes podem assinar (inclusive o coordenador).
  const membro = conselho.servidores.find((s) => s.usuarioId === req.user.id);
  if (!membro || membro.presente !== true) {
    throw new ApiError(403, 'Apenas membros registrados como presentes neste conselho podem assinar a ata');
  }

  const existente = await ataAssinaturaModel.findByConselhoAndUsuario(conselho.id, req.user.id);
  if (existente) {
    throw new ApiError(409, 'Você já assinou a ata deste conselho');
  }

  const user = await userModel.findWithPasswordById(req.user.id);
  if (!user) {
    throw new ApiError(401, 'Usuário da sessão não encontrado');
  }
  if (!user.senha) {
    throw new ApiError(400, "Usuário sem senha cadastrada. Utilize 'Esqueci minha senha' para criar uma");
  }

  const senhaValida = await bcrypt.compare(req.body.senha, user.senha);
  if (!senhaValida) {
    // Responde 400 (não 401) para o frontend não encerrar a sessão por um erro de digitação.
    await registrarLog(req, {
      acao: 'ASSINATURA_FALHA',
      tabela: 'conselhos_assinaturas',
      registroId: String(conselho.id),
      novos: { conselhoId: conselho.id, motivo: 'Senha incorreta' }
    });
    throw new ApiError(400, 'Senha incorreta');
  }

  // Garante que o snapshot congelado existe antes de vincular o hash à assinatura.
  const ata = await ataModel.congelarAta(conselho);
  const { enderecoIp, userAgent } = origemDaRequisicao(req);

  let assinatura;
  try {
    assinatura = await ataAssinaturaModel.create({
      conselhoId: conselho.id,
      usuarioId: req.user.id,
      hashDocumento: ata.hashDocumento,
      codigoVerificacao: gerarCodigoVerificacao(),
      enderecoIp,
      userAgent
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'Você já assinou a ata deste conselho');
    }
    throw error;
  }

  // Marca a notificação de assinatura pendente deste usuário como lida e, se todos os presentes
  // já assinaram, avisa a coordenação pedagógica no sistema e por e-mail.
  try {
    await notificacaoModel.marcarPorChave(req.user.id, `assinatura-pendente:${conselho.id}`);
    const presentes = conselho.servidores.filter((s) => s.presente === true);
    const todas = await ataAssinaturaModel.findByConselho(conselho.id);
    const assinantesIds = new Set(todas.map((a) => a.usuario_id));
    if (presentes.length > 0 && presentes.every((s) => assinantesIds.has(s.usuarioId))) {
      await notificarAtaTotalmenteAssinada(conselho, presentes.length);
    }
  } catch (error) {
    console.error('Falha ao atualizar notificações após assinatura:', error);
  }

  res.status(201).json({
    success: true,
    data: {
      id: assinatura.id,
      conselhoId: assinatura.conselho_id,
      usuarioId: assinatura.usuario_id,
      nome: assinatura.nome,
      siape: assinatura.siape,
      cargo: assinatura.cargo,
      assinadoEm: assinatura.assinado_em,
      hashDocumento: assinatura.hash_documento,
      codigoVerificacao: assinatura.codigo_verificacao
    }
  });
});

module.exports = {
  getByConselho,
  assinar
};
