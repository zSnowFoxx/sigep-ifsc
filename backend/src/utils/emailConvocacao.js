// Modelo do e-mail de convocação para o conselho de classe (HTML compatível com clientes de
// e-mail: tabelas e estilos inline) e o convite de calendário (.ics) quando há data marcada.
// Função pura: não acessa banco nem SMTP, para poder ser testada e pré-visualizada.

const { TIPOS, MESES, partesData, formatarData, formatarHora, juntar, unicos } = require('./ataFormatacao');

const FUSO = 'America/Sao_Paulo';
const DURACAO_MINUTOS = 120;

const COR = {
  primaria: '#15622f',
  escura: '#0f4a23',
  clara: '#e8f0eb',
  texto: '#1f2937',
  suave: '#6b7280',
  borda: '#e5e7eb',
  fundo: '#f0f2f5',
  alerta: '#b45309',
  alertaFundo: '#fffbeb'
};

// Variantes do e-mail: convocação nova, conselho já em andamento e mudança de data.
const VARIANTES = {
  convocacao: { selo: 'CONVOCAÇÃO', assunto: 'Convocação' },
  andamento: { selo: 'CONVOCAÇÃO · EM ANDAMENTO', assunto: 'Convocação' },
  reagendamento: { selo: 'DATA ALTERADA', assunto: 'Nova data' },
  local: { selo: 'LOCAL ALTERADO', assunto: 'Local alterado' }
};

const MODALIDADES = {
  presencial: 'Presencial',
  remoto: 'Remota (sala virtual)',
  hibrido: 'Híbrida (presencial e sala virtual)'
};

const escapar = (texto) =>
  String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const primeiroNome = (nome) => String(nome ?? '').trim().split(/\s+/)[0] || '';

const diaDaSemana = (valor) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'long' }).format(new Date(valor));

// "quinta-feira, 18 de dezembro de 2026"
function dataPorExtenso(valor) {
  const { dia, mes, ano } = partesData(valor);
  return `${diaDaSemana(valor)}, ${dia} de ${MESES[mes - 1]} de ${ano}`;
}

// Extrai o endereço de "Nome <email@dominio>" (SMTP_FROM).
const enderecoDe = (remetente) => /<([^>]+)>/.exec(remetente ?? '')?.[1] ?? String(remetente ?? '').trim();

// ── Convite de calendário (RFC 5545) ─────────────────────────────────────────

const icsTexto = (texto) =>
  String(texto ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

const icsData = (data) => new Date(data).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// Linhas com mais de 75 octetos continuam na seguinte, iniciada por um espaço.
function dobrarLinha(linha) {
  const partes = [];
  let atual = '';
  for (const caractere of linha) {
    const limite = partes.length === 0 ? 75 : 74;
    if (Buffer.byteLength(atual + caractere) > limite) {
      partes.push(atual);
      atual = caractere;
    } else {
      atual += caractere;
    }
  }
  partes.push(atual);
  return partes.join('\r\n ');
}

function montarIcs({ conselho, titulo, descricao, local, link, organizador, destinatario, sequencia }) {
  const inicio = new Date(conselho.data_realizacao);
  const fim = new Date(inicio.getTime() + DURACAO_MINUTOS * 60 * 1000);
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IFSC//SIGEP-IFSC//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:conselho-${conselho.id}@sigep-ifsc`,
    `SEQUENCE:${sequencia}`,
    `DTSTAMP:${icsData(new Date())}`,
    `DTSTART:${icsData(inicio)}`,
    `DTEND:${icsData(fim)}`,
    `SUMMARY:${icsTexto(titulo)}`,
    `DESCRIPTION:${icsTexto(descricao)}`,
    local ? `LOCATION:${icsTexto(local)}` : null,
    link ? `URL:${link}` : null,
    organizador ? `ORGANIZER;CN=SIGEP-IFSC:mailto:${organizador}` : null,
    `ATTENDEE;CN=${icsTexto(destinatario.nome)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${destinatario.email}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Conselho de Classe em 1 hora',
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);
  return linhas.map(dobrarLinha).join('\r\n') + '\r\n';
}

// ── HTML ─────────────────────────────────────────────────────────────────────

function linhaDetalhe(rotulo, valorHtml) {
  return `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid ${COR.borda};width:150px;vertical-align:top;font-size:12px;font-weight:bold;color:${COR.suave};text-transform:uppercase;letter-spacing:0.5px">${escapar(rotulo)}</td>
            <td style="padding:10px 0;border-bottom:1px solid ${COR.borda};vertical-align:top;font-size:14px;color:${COR.texto}">${valorHtml}</td>
          </tr>`;
}

const chip = (texto) =>
  `<span style="display:inline-block;margin:0 4px 4px 0;padding:3px 10px;border-radius:12px;background:${COR.clara};color:${COR.escura};font-size:12px;font-weight:bold">${escapar(texto)}</span>`;

function blocoData({ conselho, variante, dataAnterior }) {
  if (!conselho.data_realizacao) {
    return `
      <tr>
        <td style="padding:0 32px 8px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;background:${COR.alertaFundo};border:1px solid #fde68a;border-radius:12px">
            <tr>
              <td style="padding:18px 20px;font-size:14px;color:${COR.alerta}">
                <strong style="font-size:15px">Reunião em andamento</strong><br />
                O conselho já foi iniciado. Acesse o SIGEP para participar dos registros.
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  const { dia, mes } = partesData(conselho.data_realizacao);
  const anterior =
    variante === 'reagendamento' && dataAnterior
      ? `<div style="margin-top:6px;font-size:12px;color:${COR.suave}">Data anterior: <span style="text-decoration:line-through">${escapar(formatarData(dataAnterior))} às ${escapar(formatarHora(dataAnterior))}</span></div>`
      : '';

  return `
      <tr>
        <td style="padding:0 32px 8px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;background:${COR.clara};border-radius:12px">
            <tr>
              <td width="84" style="padding:18px 0 18px 20px;vertical-align:middle">
                <table role="presentation" cellspacing="0" cellpadding="0" style="border-collapse:separate;width:64px;background:#ffffff;border-radius:10px;border:1px solid #cfe0d5">
                  <tr><td style="background:${COR.primaria};border-radius:9px 9px 0 0;padding:4px 0;text-align:center;font-size:11px;font-weight:bold;color:#ffffff;letter-spacing:1px">${MESES[mes - 1].slice(0, 3).toUpperCase()}</td></tr>
                  <tr><td style="padding:6px 0 8px;text-align:center;font-size:26px;font-weight:bold;color:${COR.escura};line-height:1">${dia}</td></tr>
                </table>
              </td>
              <td style="padding:18px 20px 18px 12px;vertical-align:middle">
                <div style="font-size:12px;font-weight:bold;color:${COR.primaria};text-transform:uppercase;letter-spacing:0.5px">${variante === 'reagendamento' ? 'Nova data e horário' : 'Data e horário'}</div>
                <div style="margin-top:4px;font-size:16px;font-weight:bold;color:${COR.texto}">${escapar(dataPorExtenso(conselho.data_realizacao))}</div>
                <div style="margin-top:2px;font-size:15px;color:${COR.texto}">às <strong>${escapar(formatarHora(conselho.data_realizacao))}</strong> <span style="font-size:12px;color:${COR.suave}">(horário de Brasília)</span></div>
                ${anterior}
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
}

/**
 * Monta o e-mail de convocação de um servidor.
 * @returns {{ assunto: string, texto: string, html: string, icalEvent?: object }}
 */
function montarEmailConvocacao({
  conselho,
  destinatario,
  turmas = [],
  convocadoPor = null,
  totalConvocados = 0,
  campus = null,
  appUrl = null,
  remetente = null,
  variante = 'convocacao',
  dataAnterior = null
}) {
  const etapa = TIPOS[conselho.tipo] ?? 'Intermediário';
  const tituloReuniao = `Conselho de Classe ${etapa}`;
  const config = VARIANTES[variante] ?? VARIANTES.convocacao;
  const quando = conselho.data_realizacao
    ? `${formatarData(conselho.data_realizacao)} às ${formatarHora(conselho.data_realizacao)}`
    : 'em andamento';
  const assunto = `${config.assunto}: ${tituloReuniao} · ${conselho.nome}${conselho.data_realizacao ? ` · ${quando}` : ''}`;

  const nomesTurmas = turmas.map((t) => t.nome);
  const cursos = unicos(turmas.map((t) => t.curso));
  const sede = campus ? `IFSC – Câmpus ${campus}` : null;
  const modalidade = MODALIDADES[conselho.modalidade] ?? null;
  const sala = conselho.modalidade === 'remoto' ? null : conselho.local || null;
  const salaVirtual = conselho.modalidade === 'presencial' ? null : conselho.link_reuniao || null;
  // Local físico da reunião: a sala informada, seguida do câmpus.
  const local = [sala, sede].filter(Boolean).join(' · ') || null;
  // No calendário, a reunião só remota tem o link como local.
  const localAgenda = local && conselho.modalidade !== 'remoto' ? local : salaVirtual;
  const link = appUrl ? String(appUrl).replace(/\/+$/, '') : null;

  const introducao =
    variante === 'local'
      ? `O local do <strong>${escapar(tituloReuniao)}</strong> <em>${escapar(conselho.nome)}</em>, para o qual você está convocado(a), foi alterado. Confira abaixo onde a reunião vai acontecer.`
      : variante === 'reagendamento'
      ? `A data do <strong>${escapar(tituloReuniao)}</strong> <em>${escapar(conselho.nome)}</em>, para o qual você está convocado(a), foi alterada. Confira abaixo a nova data e o horário.`
      : variante === 'andamento'
        ? `Você foi convocado(a) para o <strong>${escapar(tituloReuniao)}</strong> <em>${escapar(conselho.nome)}</em>, que já está em andamento no SIGEP-IFSC.`
        : `Você está convocado(a) a participar do <strong>${escapar(tituloReuniao)}</strong> <em>${escapar(conselho.nome)}</em>, conforme as informações abaixo. Sua participação é fundamental para a análise do desempenho dos estudantes e para a definição dos encaminhamentos pedagógicos.`;

  const preheader =
    variante === 'local'
      ? `Novo local: ${[local, salaVirtual ? 'sala virtual' : null].filter(Boolean).join(' e ')}.`
      : variante === 'reagendamento'
      ? `Nova data: ${quando}.`
      : `Você foi convocado(a) para o ${tituloReuniao} ${conselho.nome}${conselho.data_realizacao ? ` em ${quando}` : ''}.`;

  const detalhes = [
    linhaDetalhe('Conselho', `<strong>${escapar(conselho.nome)}</strong>`),
    linhaDetalhe('Etapa', escapar(etapa)),
    nomesTurmas.length > 0 ? linhaDetalhe(nomesTurmas.length > 1 ? 'Turmas' : 'Turma', nomesTurmas.map(chip).join('')) : '',
    cursos.length > 0 ? linhaDetalhe(cursos.length > 1 ? 'Cursos' : 'Curso', escapar(juntar(cursos))) : '',
    modalidade ? linhaDetalhe('Modalidade', escapar(modalidade)) : '',
    conselho.modalidade !== 'remoto' && local ? linhaDetalhe('Local', `<strong>${escapar(local)}</strong>`) : '',
    salaVirtual
      ? linhaDetalhe(
          'Sala virtual',
          `<a href="${escapar(salaVirtual)}" target="_blank" style="color:${COR.primaria};font-weight:bold;word-break:break-all">${escapar(salaVirtual)}</a>`
        )
      : '',
    totalConvocados > 0 ? linhaDetalhe('Participantes', `${totalConvocados} servidor(es) convocado(s)`) : '',
    convocadoPor ? linhaDetalhe('Convocado por', escapar(convocadoPor)) : ''
  ].join('');

  const preparo = [
    'Revise as notas, a frequência e o painel de risco das turmas no SIGEP.',
    'Adiante os registros docentes sobre estudantes que precisam de atenção.',
    'Em caso de impedimento, comunique a coordenação do curso com antecedência.'
  ];

  // Com sala virtual, "Entrar na sala virtual" é a ação principal e o SIGEP vira secundário.
  const botaoCheio = (href, rotulo) =>
    `<td style="border-radius:10px;background:${COR.primaria}"><a href="${escapar(href)}" target="_blank" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:10px">${rotulo}</a></td>`;
  const botaoContorno = (href, rotulo) =>
    `<td style="border-radius:10px;border:2px solid ${COR.primaria}"><a href="${escapar(href)}" target="_blank" style="display:inline-block;padding:11px 22px;font-size:14px;font-weight:bold;color:${COR.primaria};text-decoration:none;border-radius:10px">${rotulo}</a></td>`;
  const botoes = [
    salaVirtual ? botaoCheio(salaVirtual, 'Entrar na sala virtual') : null,
    link ? (salaVirtual ? botaoContorno(link, 'Acessar o SIGEP-IFSC') : botaoCheio(link, 'Acessar o SIGEP-IFSC')) : null
  ].filter(Boolean);
  const botao =
    botoes.length > 0
      ? `
      <tr>
        <td align="center" style="padding:8px 32px 8px">
          <table role="presentation" cellspacing="0" cellpadding="0">
            <tr>
              ${botoes.join('<td style="width:10px"></td>')}
            </tr>
          </table>
        </td>
      </tr>`
      : '';

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapar(assunto)}</title>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:${COR.texto}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapar(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${COR.fundo}">
    <tr>
      <td align="center" style="padding:28px 12px">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${COR.borda}">
          <tr>
            <td style="background:${COR.escura};background-image:linear-gradient(135deg,${COR.escura},${COR.primaria});padding:22px 32px">
              <div style="font-size:20px;font-weight:bold;color:#ffffff;letter-spacing:0.5px">SIGEP<span style="color:#86efac">·</span>IFSC</div>
              <div style="margin-top:2px;font-size:12px;color:#d1e8d9">Instituto Federal de Santa Catarina${campus ? ` · Câmpus ${escapar(campus)}` : ''}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 6px">
              <span style="display:inline-block;padding:4px 12px;border-radius:12px;background:${variante === 'reagendamento' || variante === 'local' ? COR.alertaFundo : COR.clara};color:${variante === 'reagendamento' || variante === 'local' ? COR.alerta : COR.primaria};font-size:11px;font-weight:bold;letter-spacing:1px">${config.selo}</span>
              <h1 style="margin:14px 0 4px;font-size:22px;line-height:1.3;color:${COR.texto}">${escapar(tituloReuniao)}</h1>
              <div style="font-size:14px;color:${COR.suave}">${escapar(conselho.nome)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 18px;font-size:14px;line-height:1.6;color:${COR.texto}">
              <p style="margin:0 0 10px">Prezado(a) <strong>${escapar(primeiroNome(destinatario.nome))}</strong>,</p>
              <p style="margin:0">${introducao}</p>
            </td>
          </tr>
          ${blocoData({ conselho, variante, dataAnterior })}
          <tr>
            <td style="padding:12px 32px 8px">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${detalhes}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px 8px">
              <div style="font-size:13px;font-weight:bold;color:${COR.texto};margin-bottom:6px">Como se preparar</div>
              <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;color:${COR.texto}">
                ${preparo.map((p) => `<li>${escapar(p)}</li>`).join('\n                ')}
              </ul>
            </td>
          </tr>
          ${botao}
          ${conselho.data_realizacao && variante !== 'andamento' ? `<tr><td style="padding:10px 32px 0;font-size:12px;color:${COR.suave};text-align:center">O convite para a sua agenda segue anexo a este e-mail.</td></tr>` : ''}
          <tr>
            <td style="padding:26px 32px 26px">
              <div style="border-top:1px solid ${COR.borda};padding-top:16px;font-size:11px;line-height:1.6;color:${COR.suave}">
                Mensagem automática do SIGEP-IFSC: Sistema de Gestão e Estratégia Pedagógica. Não responda a este e-mail.<br />
                Você recebeu esta mensagem porque foi convocado(a) para este conselho de classe.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const texto = [
    `SIGEP-IFSC · ${config.selo}`,
    '',
    `${tituloReuniao}: ${conselho.nome}`,
    '',
    `Prezado(a) ${primeiroNome(destinatario.nome)},`,
    '',
    introducao.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
    '',
    conselho.data_realizacao
      ? `${variante === 'reagendamento' ? 'Nova data' : 'Data'}: ${dataPorExtenso(conselho.data_realizacao)}, às ${formatarHora(conselho.data_realizacao)} (horário de Brasília)`
      : 'Situação: reunião em andamento',
    variante === 'reagendamento' && dataAnterior ? `Data anterior: ${formatarData(dataAnterior)} às ${formatarHora(dataAnterior)}` : null,
    `Etapa: ${etapa}`,
    nomesTurmas.length > 0 ? `Turma(s): ${nomesTurmas.join(', ')}` : null,
    cursos.length > 0 ? `Curso(s): ${juntar(cursos)}` : null,
    modalidade ? `Modalidade: ${modalidade}` : null,
    conselho.modalidade !== 'remoto' && local ? `Local: ${local}` : null,
    salaVirtual ? `Sala virtual: ${salaVirtual}` : null,
    totalConvocados > 0 ? `Participantes: ${totalConvocados} servidor(es) convocado(s)` : null,
    convocadoPor ? `Convocado por: ${convocadoPor}` : null,
    '',
    'Como se preparar:',
    ...preparo.map((p) => `- ${p}`),
    link ? `\nAcesse: ${link}` : null,
    '',
    '— Mensagem automática do SIGEP-IFSC. Não responda a este e-mail.'
  ]
    .filter((linha) => linha !== null)
    .join('\n');

  const resultado = { assunto, texto, html };

  // Convite de agenda só para reunião futura: a que já está em andamento não precisa dele.
  if (conselho.data_realizacao && destinatario.email && variante !== 'andamento') {
    const descricao = [
      `${tituloReuniao}: ${conselho.nome}`,
      nomesTurmas.length > 0 ? `Turma(s): ${nomesTurmas.join(', ')}` : null,
      modalidade ? `Modalidade: ${modalidade}` : null,
      salaVirtual ? `Sala virtual: ${salaVirtual}` : null,
      convocadoPor ? `Convocado por: ${convocadoPor}` : null,
      link ? `SIGEP-IFSC: ${link}` : null
    ]
      .filter(Boolean)
      .join('\n');
    resultado.icalEvent = {
      filename: 'convocacao-conselho.ics',
      method: 'REQUEST',
      content: montarIcs({
        conselho,
        titulo: `${tituloReuniao} · ${conselho.nome}`,
        descricao,
        local: localAgenda,
        link: salaVirtual,
        organizador: enderecoDe(remetente),
        destinatario,
        // Cada envio (nova data) precisa de sequência maior para o calendário atualizar o evento.
        sequencia: Math.floor(Date.now() / 1000)
      })
    };
  }

  return resultado;
}

module.exports = { montarEmailConvocacao, montarIcs, dataPorExtenso, enderecoDe };
