const convocacaoModel = require('../models/convocacao.model');
const { enviarEmail } = require('./email');
const { montarEmailConvocacao } = require('./emailConvocacao');

// Envia, a cada servidor convocado, o próprio e-mail de convocação (com convite .ics quando há
// data). Não derruba a operação: erros são registrados no console e entram no resumo.
//
// variante: 'convocacao' (agendado), 'andamento' (já iniciado), 'reagendamento' (data mudou)
// ou 'local' (local ou sala virtual mudou).
// usuarioIds: quem recebe (padrão: todos os convocados do conselho).
async function enviarConvocacoes(conselho, { autorId = null, usuarioIds, variante, dataAnterior = null } = {}) {
  const resumo = { enviados: 0, semEmail: 0, falhas: 0 };

  try {
    const convocados = (conselho.servidores ?? []).map((s) => s.usuarioId);
    const alvo = [...new Set(usuarioIds ?? convocados)];
    if (alvo.length === 0) return resumo;

    const tipoEnvio = variante ?? (conselho.status === 'agendado' ? 'convocacao' : 'andamento');
    const [contatos, turmas, convocadoPor] = await Promise.all([
      convocacaoModel.findContatos(alvo),
      convocacaoModel.findTurmas(conselho.turmaIds ?? []),
      convocacaoModel.findNomeUsuario(autorId)
    ]);

    const comEmail = contatos.filter((c) => c.email);
    resumo.semEmail = alvo.length - comEmail.length;

    const resultados = await Promise.all(
      comEmail.map((destinatario) => {
        const email = montarEmailConvocacao({
          conselho,
          destinatario,
          turmas,
          convocadoPor,
          totalConvocados: convocados.length,
          campus: process.env.ATA_CAMPUS || null,
          appUrl: process.env.APP_URL || null,
          remetente: process.env.SMTP_FROM,
          variante: tipoEnvio,
          dataAnterior
        });
        return enviarEmail({
          para: destinatario.email,
          assunto: email.assunto,
          texto: email.texto,
          html: email.html,
          icalEvent: email.icalEvent
        });
      })
    );

    resumo.enviados = resultados.filter((r) => r === 'enviado').length;
    resumo.falhas = resultados.filter((r) => r === 'falha').length;
  } catch (error) {
    console.error('Falha ao enviar as convocações do conselho:', error);
  }

  return resumo;
}

// Depois de uma alteração: convoca quem entrou e avisa os demais se a data ou o local mudou.
async function enviarConvocacoesDaAlteracao(anterior, atual, { autorId = null } = {}) {
  if (atual.status === 'encerrado') return;

  const antes = new Set((anterior.servidores ?? []).map((s) => s.usuarioId));
  const agora = (atual.servidores ?? []).map((s) => s.usuarioId);
  const novos = agora.filter((id) => !antes.has(id));
  const mantidos = agora.filter((id) => antes.has(id));

  const tempo = (data) => (data ? new Date(data).getTime() : null);
  const dataMudou = tempo(anterior.data_realizacao) !== tempo(atual.data_realizacao) && Boolean(atual.data_realizacao);
  const localDe = (c) => [c.modalidade ?? null, c.local ?? null, c.link_reuniao ?? null].join('|');
  const localMudou = localDe(anterior) !== localDe(atual) && Boolean(atual.modalidade);

  const envios = [];
  if (novos.length > 0) {
    envios.push(enviarConvocacoes(atual, { autorId, usuarioIds: novos }));
  }
  // Uma mudança de data já mostra o local atual; só o local mudando gera o aviso de local.
  if ((dataMudou || localMudou) && mantidos.length > 0) {
    const variante = dataMudou ? (anterior.data_realizacao ? 'reagendamento' : 'convocacao') : 'local';
    envios.push(
      enviarConvocacoes(atual, { autorId, usuarioIds: mantidos, variante, dataAnterior: anterior.data_realizacao })
    );
  }
  await Promise.all(envios);
}

module.exports = { enviarConvocacoes, enviarConvocacoesDaAlteracao };
