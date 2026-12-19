const nodemailer = require('nodemailer');

const ApiError = require('./ApiError');

// Envio por SMTP (Gmail, Outlook, servidor do IFSC...). Variáveis:
// SMTP_HOST, SMTP_PORT (padrão 587; 465 usa TLS direto), SMTP_USER, SMTP_PASS e SMTP_FROM.
const configurado = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

let transporte = null;
function obterTransporte() {
  if (!transporte) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporte = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
  }
  return transporte;
}

const ASSUNTOS = {
  cadastro: 'SIGEP-IFSC: código de confirmação do cadastro',
  senha: 'SIGEP-IFSC: código para redefinir a senha'
};

// Envia o código de verificação. Sem SMTP configurado, fora de produção o código vai para o
// console (desenvolvimento); em produção a requisição falha com 503.
async function enviarCodigo(email, codigo, finalidade) {
  if (!configurado()) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[OTP] Código para ${email}: ${codigo}`);
      return;
    }
    throw new ApiError(503, 'O envio de e-mail não está configurado no servidor. Procure a coordenação.');
  }

  const acao = finalidade === 'senha' ? 'redefinir sua senha' : 'confirmar seu cadastro';
  try {
    await obterTransporte().sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: ASSUNTOS[finalidade] ?? ASSUNTOS.cadastro,
      text:
        `Seu código para ${acao} no SIGEP-IFSC é ${codigo}.\n\n` +
        'O código vale por 10 minutos. Se você não fez este pedido, ignore este e-mail.',
      html:
        `<p>Seu código para ${acao} no SIGEP-IFSC é:</p>` +
        `<p style="font-size:24px;font-weight:bold;letter-spacing:4px">${codigo}</p>` +
        '<p>O código vale por 10 minutos. Se você não fez este pedido, ignore este e-mail.</p>'
    });
  } catch (error) {
    console.error('Falha ao enviar e-mail:', error);
    throw new ApiError(502, 'Não foi possível enviar o e-mail com o código. Tente novamente em instantes.');
  }
}

function escapeHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Envia notificação por e-mail (ex.: para a coordenação pedagógica). Nunca derruba a requisição:
// sem SMTP configurado, registra no console; em falha de envio, apenas loga o erro.
async function enviarNotificacaoEmail({ destinatarios = [], assunto, titulo, mensagem, detalhes = [] }) {
  const lista = [...new Set(destinatarios.map((e) => e?.trim().toLowerCase()).filter(Boolean))];
  if (lista.length === 0) {
    return false;
  }

  if (!configurado()) {
    console.log(`[NOTIFICAÇÃO E-MAIL] Para: ${lista.join(', ')} | Assunto: ${assunto} | ${mensagem}`);
    return false;
  }

  const linhasDetalhes = detalhes.filter(Boolean);
  const textoDetalhes = linhasDetalhes.length > 0 ? `\n\n${linhasDetalhes.map((d) => `- ${d}`).join('\n')}` : '';
  const htmlDetalhes =
    linhasDetalhes.length > 0
      ? `<ul>${linhasDetalhes.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>`
      : '';

  try {
    await obterTransporte().sendMail({
      from: process.env.SMTP_FROM,
      to: lista.join(', '),
      subject: assunto,
      text: `${titulo}\n\n${mensagem}${textoDetalhes}\n\n— SIGEP-IFSC`,
      html:
        `<div style="font-family:Arial,sans-serif;color:#1f2937;line-height:1.5">` +
        `<h2 style="color:#15622f;margin-bottom:8px">${escapeHtml(titulo)}</h2>` +
        `<p>${escapeHtml(mensagem)}</p>` +
        htmlDetalhes +
        `<hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0" />` +
        `<p style="font-size:12px;color:#6b7280">Notificação automática enviada pelo SIGEP-IFSC.</p>` +
        `</div>`
    });
    return true;
  } catch (error) {
    console.error('Falha ao enviar e-mail de notificação:', error);
    return false;
  }
}

// Envio individual com HTML pronto (ex.: convocação do conselho, com convite .ics). Nunca lança:
// devolve 'enviado', 'nao-configurado' (sem SMTP, só registra no console) ou 'falha'.
async function enviarEmail({ para, assunto, texto, html, icalEvent }) {
  if (!configurado()) {
    console.log(`[E-MAIL] Para: ${para} | Assunto: ${assunto}`);
    return 'nao-configurado';
  }

  try {
    await obterTransporte().sendMail({ from: process.env.SMTP_FROM, to: para, subject: assunto, text: texto, html, icalEvent });
    return 'enviado';
  } catch (error) {
    console.error(`Falha ao enviar e-mail para ${para}:`, error);
    return 'falha';
  }
}

module.exports = { enviarCodigo, enviarNotificacaoEmail, enviarEmail };
