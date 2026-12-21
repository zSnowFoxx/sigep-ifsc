const nodemailer = require('nodemailer');

const ApiError = require('./ApiError');

// Envio por SMTP (Gmail, Outlook, servidor do IFSC...). Variáveis:
// SMTP_HOST, SMTP_PORT (padrão 587; 465 usa TLS direto), SMTP_USER, SMTP_PASS e SMTP_FROM.
const configurado = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

const COR = {
  primaria: '#15622f',
  escura: '#0f4a23',
  clara: '#e8f0eb',
  bordaClara: '#bbf7d0',
  fundoCodigo: '#f4f9f6',
  texto: '#1f2937',
  suave: '#6b7280',
  borda: '#e5e7eb',
  fundo: '#f0f2f5',
  alerta: '#b45309',
  alertaFundo: '#fffbeb',
  alertaBorda: '#fde68a'
};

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

function escapeHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function envoltorioEmail({ assunto, preheader, campus, corpoHtml, rodapeMotivo }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(assunto)}</title>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:${COR.texto}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${COR.fundo}">
    <tr>
      <td align="center" style="padding:28px 12px">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${COR.borda}">
          <tr>
            <td style="background:${COR.escura};background-image:linear-gradient(135deg,${COR.escura},${COR.primaria});padding:24px 32px">
              <div style="font-size:20px;font-weight:bold;color:#ffffff;letter-spacing:0.5px">SIGEP<span style="color:#86efac">&middot;</span>IFSC</div>
              <div style="margin-top:3px;font-size:12px;color:#d1e8d9">Instituto Federal de Santa Catarina${campus ? ` &middot; C&acirc;mpus ${escapeHtml(campus)}` : ''}</div>
            </td>
          </tr>
          ${corpoHtml}
          <tr>
            <td style="padding:24px 32px 26px">
              <div style="border-top:1px solid ${COR.borda};padding-top:16px;font-size:11px;line-height:1.6;color:${COR.suave}">
                Mensagem autom&aacute;tica do SIGEP-IFSC &mdash; Sistema de Gest&atilde;o Pedag&oacute;gica. N&atilde;o responda a este e-mail.<br />
                ${escapeHtml(rodapeMotivo)}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

const CONFIG_CODIGO = {
  cadastro: {
    assunto: 'SIGEP-IFSC: código de confirmação do cadastro',
    selo: 'CONFIRMAÇÃO DE CADASTRO',
    seloBg: COR.clara,
    seloCor: COR.primaria,
    titulo: 'Confirme seu e-mail institucional',
    acao: 'confirmar seu cadastro',
    descricao:
      'Use o código abaixo na tela de cadastro do SIGEP-IFSC para validar seu endereço de e-mail e concluir a criação da sua conta.'
  },
  senha: {
    assunto: 'SIGEP-IFSC: código para redefinir a senha',
    selo: 'REDEFINIÇÃO DE SENHA',
    seloBg: COR.alertaFundo,
    seloCor: COR.alerta,
    titulo: 'Solicitação de redefinição de senha',
    acao: 'redefinir sua senha',
    descricao:
      'Recebemos uma solicitação para redefinir a senha da sua conta no SIGEP-IFSC. Informe o código abaixo na tela de recuperação para continuar.'
  }
};

function montarEmailCodigo({ codigo, finalidade = 'cadastro', campus = process.env.ATA_CAMPUS?.trim() || null }) {
  const cfg = CONFIG_CODIGO[finalidade] ?? CONFIG_CODIGO.cadastro;
  const codigoSeguro = escapeHtml(codigo);

  const corpoHtml = `
          <tr>
            <td style="padding:28px 32px 10px">
              <span style="display:inline-block;padding:4px 12px;border-radius:12px;background:${cfg.seloBg};color:${cfg.seloCor};font-size:11px;font-weight:bold;letter-spacing:0.8px">${escapeHtml(cfg.selo)}</span>
              <h1 style="margin:14px 0 8px;font-size:22px;line-height:1.3;color:${COR.texto}">${escapeHtml(cfg.titulo)}</h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:${COR.suave}">${escapeHtml(cfg.descricao)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;background:${COR.fundoCodigo};border:2px dashed ${COR.bordaClara};border-radius:14px">
                <tr>
                  <td align="center" style="padding:24px 20px">
                    <div style="font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:1.2px;color:${COR.suave};margin-bottom:10px">Seu c&oacute;digo de verifica&ccedil;&atilde;o</div>
                    <div style="font-family:'Cascadia Code','Consolas','Courier New',monospace;font-size:36px;font-weight:800;letter-spacing:10px;color:${COR.escura};padding-left:10px;line-height:1.1">${codigoSeguro}</div>
                    <div style="margin-top:12px;font-size:12px;color:${COR.primaria};font-weight:600">Uso &uacute;nico &middot; V&aacute;lido por 10 minutos</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 4px">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;background:${COR.alertaFundo};border:1px solid ${COR.alertaBorda};border-radius:10px">
                <tr>
                  <td style="padding:12px 16px;font-size:12px;line-height:1.55;color:${COR.alerta}">
                    <strong>Dica de seguran&ccedil;a:</strong> nunca compartilhe este c&oacute;digo com terceiros. Se voc&ecirc; n&atilde;o solicitou ${escapeHtml(cfg.acao)}, ignore este e-mail com seguran&ccedil;a.
                  </td>
                </tr>
              </table>
            </td>
          </tr>`;

  const html = envoltorioEmail({
    assunto: cfg.assunto,
    preheader: `Seu código de verificação do SIGEP-IFSC é ${codigo} (válido por 10 minutos).`,
    campus,
    corpoHtml,
    rodapeMotivo: 'Você recebeu esta mensagem porque houve uma solicitação de verificação para este e-mail no SIGEP-IFSC.'
  });

  const texto =
    `SIGEP-IFSC · ${cfg.selo}\n\n` +
    `Seu código para ${cfg.acao} no SIGEP-IFSC é: ${codigo}\n\n` +
    'O código é de uso único e vale por 10 minutos.\n' +
    'Nunca compartilhe este código. Se você não fez este pedido, ignore este e-mail.\n\n' +
    '— SIGEP-IFSC · Sistema de Gestão e Estratégia Pedagógica';

  return { assunto: cfg.assunto, texto, html };
}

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

  const { assunto, texto, html } = montarEmailCodigo({ codigo, finalidade });
  try {
    await obterTransporte().sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: assunto,
      text: texto,
      html
    });
  } catch (error) {
    console.error('Falha ao enviar e-mail:', error);
    throw new ApiError(502, 'Não foi possível enviar o e-mail com o código. Tente novamente em instantes.');
  }
}

function montarEmailNotificacao({
  assunto,
  titulo,
  mensagem,
  detalhes = [],
  campus = process.env.ATA_CAMPUS?.trim() || null,
  appUrl = process.env.APP_URL?.trim() || null
}) {
  const linhasDetalhes = detalhes.filter(Boolean);
  const textoDetalhes = linhasDetalhes.length > 0 ? `\n\n${linhasDetalhes.map((d) => `- ${d}`).join('\n')}` : '';
  const blocoDetalhes =
    linhasDetalhes.length > 0
      ? `
          <tr>
            <td style="padding:12px 32px 8px">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;background:#f7f8fa;border:1px solid ${COR.borda};border-radius:12px">
                <tr>
                  <td style="padding:14px 18px">
                    <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;color:${COR.texto}">
                      ${linhasDetalhes.map((d) => `<li>${escapeHtml(d)}</li>`).join('\n                      ')}
                    </ul>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
      : '';

  const linkValido = appUrl && /^https?:\/\//i.test(appUrl) ? appUrl : null;
  const botao = linkValido
    ? `
          <tr>
            <td align="center" style="padding:16px 32px 4px">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-radius:10px;background:${COR.primaria}">
                    <a href="${escapeHtml(linkValido)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:10px">Acessar o SIGEP-IFSC</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
    : '';

  const corpoHtml = `
          <tr>
            <td style="padding:28px 32px 10px">
              <span style="display:inline-block;padding:4px 12px;border-radius:12px;background:${COR.clara};color:${COR.primaria};font-size:11px;font-weight:bold;letter-spacing:0.8px">NOTIFICA&Ccedil;&Atilde;O DO SISTEMA</span>
              <h1 style="margin:14px 0 8px;font-size:20px;line-height:1.35;color:${COR.texto}">${escapeHtml(titulo)}</h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:${COR.texto}">${escapeHtml(mensagem)}</p>
            </td>
          </tr>
          ${blocoDetalhes}
          ${botao}`;

  const html = envoltorioEmail({
    assunto: assunto || titulo,
    preheader: mensagem,
    campus,
    corpoHtml,
    rodapeMotivo: 'Você recebeu esta notificação automática da Coordenação Pedagógica / SIGEP-IFSC.'
  });

  const texto = `${titulo}\n\n${mensagem}${textoDetalhes}${linkValido ? `\n\nAcesse: ${linkValido}` : ''}\n\n— SIGEP-IFSC`;
  return { texto, html };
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

  const { texto, html } = montarEmailNotificacao({ assunto, titulo, mensagem, detalhes });

  try {
    await obterTransporte().sendMail({
      from: process.env.SMTP_FROM,
      to: lista.join(', '),
      subject: assunto,
      text: texto,
      html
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

module.exports = {
  enviarCodigo,
  enviarNotificacaoEmail,
  enviarEmail,
  montarEmailCodigo,
  montarEmailNotificacao
};
