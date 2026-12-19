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

module.exports = { enviarCodigo };
