const notificacaoModel = require('../models/notificacao.model');
const { enviarNotificacaoEmail } = require('./email');

// Combina EMAIL_COORDENACAO_PEDAGOGICA (se definida no .env, separada por vírgula) com os
// e-mails dos usuários do perfil Equipe Pedagógica/NAE no banco.
function emailsDaCoordenacao(usuariosCoord) {
  const configurados = (process.env.EMAIL_COORDENACAO_PEDAGOGICA ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
  return [...new Set([...configurados, ...usuariosCoord.map((u) => u.email).filter(Boolean)])];
}

// Registra notificações no sistema e envia por e-mail para a coordenação pedagógica.
// Erros são registrados no console sem derrubar a operação principal.
async function notificarEvento({
  usuarioIds = [],
  incluirCoordenacao = true,
  enviarEmail = true,
  tipo,
  titulo,
  mensagem,
  referenciaModulo = null,
  referenciaId = null,
  chaveDedup = null,
  detalhesEmail = [],
  // Usuários da coordenação que já recebem outro e-mail sobre o mesmo evento (ex.: a convocação).
  semEmailPara = []
}) {
  try {
    const coord = incluirCoordenacao || enviarEmail ? await notificacaoModel.findCoordenacaoPedagogica() : [];
    const destinatariosIds = [...new Set([...usuarioIds, ...(incluirCoordenacao ? coord.map((u) => u.id) : [])])].filter(
      Boolean
    );

    if (destinatariosIds.length > 0) {
      await notificacaoModel.criarEmLote(
        destinatariosIds.map((usuarioId) => ({
          usuarioId,
          tipo,
          titulo,
          mensagem,
          referenciaModulo,
          referenciaId,
          chaveDedup
        }))
      );
    }

    if (enviarEmail) {
      const excluidos = new Set(semEmailPara);
      const emails = emailsDaCoordenacao(coord.filter((u) => !excluidos.has(u.id)));
      await enviarNotificacaoEmail({
        destinatarios: emails,
        assunto: `[SIGEP-IFSC] ${titulo}`,
        titulo,
        mensagem,
        detalhes: detalhesEmail
      });
    }
  } catch (error) {
    console.error('Falha ao despachar notificação:', error);
  }
}

async function notificarConselhoCriado(conselho) {
  const etapa = conselho.tipo === 3 ? 'Pré-Conselho' : conselho.tipo === 2 ? 'Final' : 'Intermediário';
  const acao = conselho.status === 'agendado' ? 'agendado' : 'criado';
  const convocados = (conselho.servidores ?? []).map((s) => s.usuarioId);
  await notificarEvento({
    usuarioIds: convocados,
    tipo: 'conselho',
    titulo: `Conselho ${etapa} ${acao}`,
    mensagem: `O conselho "${conselho.nome}" foi ${acao} com ${convocados.length} servidor(es) convocado(s).`,
    referenciaModulo: 'conselhos',
    referenciaId: conselho.id,
    chaveDedup: `conselho-criado:${conselho.id}`,
    // Os convocados da coordenação já recebem o próprio e-mail de convocação.
    semEmailPara: convocados,
    detalhesEmail: [
      `Conselho: ${conselho.nome}`,
      `Etapa: ${etapa}`,
      `Participantes convocados: ${convocados.length}`
    ]
  });
}

async function notificarConselhoEncerrado(conselho) {
  const presentes = (conselho.servidores ?? []).filter((s) => s.presente === true).map((s) => s.usuarioId);
  // Notifica os membros presentes para assinarem a ata (mesma chave dedup do alerta automático).
  if (presentes.length > 0) {
    await notificarEvento({
      usuarioIds: presentes,
      incluirCoordenacao: false,
      enviarEmail: false,
      tipo: 'assinatura',
      titulo: 'Ata aguardando sua assinatura',
      mensagem: `Você esteve presente em "${conselho.nome}". A ata está disponível para assinatura eletrônica.`,
      referenciaModulo: 'conselhos',
      referenciaId: conselho.id,
      chaveDedup: `assinatura-pendente:${conselho.id}`
    });
  }

  // Notifica a coordenação pedagógica (no sistema + por e-mail).
  await notificarEvento({
    usuarioIds: [],
    incluirCoordenacao: true,
    enviarEmail: true,
    tipo: 'conselho',
    titulo: 'Conselho encerrado — ata disponível',
    mensagem: `O conselho "${conselho.nome}" foi encerrado e sua ata oficial foi congelada para assinatura de ${presentes.length} membro(s) presente(s).`,
    referenciaModulo: 'conselhos',
    referenciaId: conselho.id,
    chaveDedup: `conselho-encerrado:${conselho.id}`,
    detalhesEmail: [
      `Conselho: ${conselho.nome}`,
      `Membros presentes aptos a assinar: ${presentes.length}`
    ]
  });
}

async function notificarAtaTotalmenteAssinada(conselho, totalPresentes) {
  await notificarEvento({
    usuarioIds: [],
    incluirCoordenacao: true,
    enviarEmail: true,
    tipo: 'assinatura',
    titulo: 'Ata assinada por todos os presentes',
    mensagem: `Todos os ${totalPresentes} membro(s) presente(s) assinaram eletronicamente a ata de "${conselho.nome}".`,
    referenciaModulo: 'conselhos',
    referenciaId: conselho.id,
    chaveDedup: `ata-completa:${conselho.id}`,
    detalhesEmail: [
      `Conselho: ${conselho.nome}`,
      `Assinaturas concluídas: ${totalPresentes}/${totalPresentes}`
    ]
  });
}

async function notificarEncaminhamentoCriado(encaminhamento) {
  const urgente = Boolean(encaminhamento.urgente);
  const titulo = urgente ? 'Novo encaminhamento urgente' : 'Novo encaminhamento registrado';
  const usuarioIds = encaminhamento.servidor_responsavel_id ? [encaminhamento.servidor_responsavel_id] : [];
  await notificarEvento({
    usuarioIds,
    tipo: 'encaminhamento',
    titulo,
    mensagem: `${encaminhamento.titulo} (${encaminhamento.categoria})${encaminhamento.origem ? ` · Origem: ${encaminhamento.origem}` : ''}.`,
    referenciaModulo: 'encaminhamentos',
    referenciaId: encaminhamento.id,
    chaveDedup: `encaminhamento:${encaminhamento.id}`,
    detalhesEmail: [
      `Título: ${encaminhamento.titulo}`,
      `Categoria: ${encaminhamento.categoria}`,
      urgente ? 'Prioridade: Urgente' : null,
      encaminhamento.origem ? `Origem: ${encaminhamento.origem}` : null
    ]
  });
}

async function notificarImportacaoConcluida(relatorio, autorId) {
  const { arquivo, contexto, linhas } = relatorio;
  const curso = contexto?.curso ? ` (${contexto.curso} ${contexto.ano}.${contexto.semestre})` : '';
  await notificarEvento({
    usuarioIds: autorId ? [autorId] : [],
    tipo: 'importacao',
    titulo: 'Importação de planilha concluída',
    mensagem: `Planilha ${arquivo || 'SIGAA'}${curso} importada: ${linhas?.importadas ?? 0} de ${linhas?.total ?? 0} linha(s) processada(s).`,
    referenciaModulo: 'dashboard',
    referenciaId: null,
    detalhesEmail: [
      `Arquivo: ${arquivo || 'Planilha de Conselho'}`,
      curso ? `Contexto:${curso}` : null,
      `Linhas importadas: ${linhas?.importadas ?? 0} de ${linhas?.total ?? 0}`
    ]
  });
}

module.exports = {
  emailsDaCoordenacao,
  notificarEvento,
  notificarConselhoCriado,
  notificarConselhoEncerrado,
  notificarAtaTotalmenteAssinada,
  notificarEncaminhamentoCriado,
  notificarImportacaoConcluida
};
