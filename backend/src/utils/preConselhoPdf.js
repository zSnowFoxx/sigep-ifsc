const PDFDocument = require('pdfkit');
const { INSTITUICAO, formatarData, formatarHora } = require('./ataFormatacao');

// Garante inclusão das fontes padrão no bundle/deploy (mesmo padrão de ataPdfModerno.js).
require('pdfkit/standard-fonts/Helvetica');
require('pdfkit/standard-fonts/HelveticaBold');
require('pdfkit/standard-fonts/HelveticaOblique');

const FONTE = 'Helvetica';
const FONTE_NEGRITO = 'Helvetica-Bold';
const FONTE_ITALICO = 'Helvetica-Oblique';

const COR = {
  primaria: '#15622F',
  primariaMedia: '#2F9E41',
  primariaClara: '#EAF5EC',
  azul: '#257DE0',
  ambar: '#D97706',
  vermelho: '#DC2626',
  teal: '#0F766E',
  texto: '#1F2937',
  suave: '#6B7280',
  borda: '#E5E7EB',
  zebra: '#F9FAFB',
  trilha: '#EEF0F3',
  branco: '#FFFFFF'
};

const MARGEM_SUPERIOR = 86;
const MARGEM_INFERIOR = 58;
const MARGEM_LATERAL = 46;

const x0 = () => MARGEM_LATERAL;
const largura = (doc) => doc.page.width - 2 * MARGEM_LATERAL;
const limiteInferior = (doc) => doc.page.height - doc.page.margins.bottom;

function garantirEspaco(doc, altura) {
  if (doc.y + altura > limiteInferior(doc)) {
    doc.addPage();
    return true;
  }
  return false;
}

function pctPrefixos(itens = [], prefixos = []) {
  return Math.min(
    100,
    itens
      .filter((i) => prefixos.some((p) => i.opcao.toLowerCase().startsWith(p.toLowerCase())))
      .reduce((acc, i) => acc + i.percentual, 0)
  );
}

function rotuloCurto(opcao) {
  const idx = opcao.search(/ [–-] /);
  return idx > 0 ? opcao.slice(0, idx) : opcao;
}

function nomeTurmaSemDuplicarFase(turmaNome, fase) {
  if (!fase) return turmaNome;
  return turmaNome.toLowerCase().includes(fase.toLowerCase())
    ? turmaNome
    : `${turmaNome} (${fase})`;
}

function tituloSecao(doc, numero, titulo) {
  garantirEspaco(doc, 38);
  const y = doc.y + 4;
  doc.save();
  doc.roundedRect(x0(), y, 20, 20, 4).fill(COR.primaria);
  doc.font(FONTE_NEGRITO).fontSize(9.5).fillColor(COR.branco);
  doc.text(String(numero), x0(), y + 5, { width: 20, align: 'center', lineBreak: false });

  doc.font(FONTE_NEGRITO).fontSize(11.5).fillColor(COR.primaria);
  doc.text(titulo.toUpperCase(), x0() + 28, y + 4.5, {
    width: largura(doc) - 28,
    lineBreak: false
  });
  doc.moveTo(x0(), y + 24).lineTo(x0() + largura(doc), y + 24).lineWidth(0.8).strokeColor(COR.borda).stroke();
  doc.restore();
  doc.y = y + 32;
}

function desenharKpis(doc, resumo, totalTurmas) {
  const pctDificAulas = pctPrefixos(resumo.dificuldadeIrAulas, ['sim']);
  const pctInfraPositiva = pctPrefixos(resumo.infraestruturaNota, ['excelente', 'boa']);
  const pctAtendPositivo = pctPrefixos(resumo.atendimentoNota, ['excelente', 'bom']);

  const cards = [
    {
      label: 'RESPOSTAS ANÔNIMAS',
      valor: String(resumo.totalRespostas),
      detalhe: `em ${totalTurmas} turma(s) vinculada(s)`,
      cor: COR.primaria
    },
    {
      label: 'DIFIC. IR ÀS AULAS',
      valor: `${pctDificAulas}%`,
      detalhe: 'responderam "Sim"',
      cor: pctDificAulas >= 40 ? COR.vermelho : COR.ambar
    },
    {
      label: 'INFRAESTRUTURA POSITIVA',
      valor: `${pctInfraPositiva}%`,
      detalhe: 'Excelente ou Boa',
      cor: COR.azul
    },
    {
      label: 'ATENDIMENTO POSITIVO',
      valor: `${pctAtendPositivo}%`,
      detalhe: 'Excelente ou Bom',
      cor: COR.teal
    }
  ];

  garantirEspaco(doc, 72);
  const gap = 8;
  const w = (largura(doc) - gap * 3) / 4;
  const h = 62;
  const y = doc.y;

  cards.forEach((c, idx) => {
    const cx = x0() + idx * (w + gap);
    doc.save();
    doc.roundedRect(cx, y, w, h, 6).fillAndStroke(COR.branco, COR.borda);
    doc.roundedRect(cx, y, 4, h, 2).fill(c.cor);

    doc.font(FONTE_NEGRITO).fontSize(6.5).fillColor(COR.suave);
    doc.text(c.label, cx + 10, y + 9, { width: w - 14, lineBreak: false });

    doc.font(FONTE_NEGRITO).fontSize(17).fillColor(c.cor);
    doc.text(c.valor, cx + 10, y + 21, { width: w - 14, lineBreak: false });

    doc.font(FONTE).fontSize(7.2).fillColor(COR.suave);
    doc.text(c.detalhe, cx + 10, y + 44, { width: w - 14, ellipsis: true, lineBreak: false });
    doc.restore();
  });

  doc.y = y + h + 14;
}

function desenharTabelaTurmas(doc, porTurma) {
  if (!porTurma || porTurma.length === 0) return;

  const wTotal = largura(doc);
  const cols = [
    { titulo: 'Turma', w: wTotal * 0.27, align: 'left' },
    { titulo: 'Resp.', w: wTotal * 0.08, align: 'center' },
    { titulo: 'Dific. Aulas', w: wTotal * 0.12, align: 'center' },
    { titulo: 'Dedicados', w: wTotal * 0.11, align: 'center' },
    { titulo: 'Infra. +', w: wTotal * 0.10, align: 'center' },
    { titulo: 'Atend. +', w: wTotal * 0.10, align: 'center' },
    { titulo: 'Principal Dificuldade', w: wTotal * 0.22, align: 'left' }
  ];

  const desenharCabecalho = () => {
    garantirEspaco(doc, 26);
    const y = doc.y;
    doc.save();
    doc.roundedRect(x0(), y, wTotal, 22, 4).fill(COR.primaria);
    let cx = x0();
    doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.branco);
    for (const col of cols) {
      doc.text(col.titulo, cx + 5, y + 7, {
        width: col.w - 10,
        align: col.align,
        lineBreak: false
      });
      cx += col.w;
    }
    doc.restore();
    doc.y = y + 22;
  };

  desenharCabecalho();

  porTurma.forEach((t, idx) => {
    const r = t.resumo;
    const principalDific =
      r.dificuldadesSemestre.find((d) => !d.opcao.toLowerCase().includes('não tenho enfrentado'))?.opcao ?? '—';

    const valores = [
      nomeTurmaSemDuplicarFase(t.turmaNome, t.fase),
      String(r.totalRespostas),
      r.totalRespostas > 0 ? `${pctPrefixos(r.dificuldadeIrAulas, ['sim'])}%` : '—',
      r.totalRespostas > 0 ? `${pctPrefixos(r.dedicacao, ['dedicado'])}%` : '—',
      r.totalRespostas > 0 ? `${pctPrefixos(r.infraestruturaNota, ['excelente', 'boa'])}%` : '—',
      r.totalRespostas > 0 ? `${pctPrefixos(r.atendimentoNota, ['excelente', 'bom'])}%` : '—',
      principalDific
    ];

    doc.font(FONTE).fontSize(8);
    const hLinha = Math.max(
      22,
      ...valores.map((v, i) => doc.heightOfString(v, { width: cols[i].w - 10 }) + 10)
    );

    if (garantirEspaco(doc, hLinha + 4)) {
      desenharCabecalho();
    }

    const y = doc.y;
    doc.save();
    if (idx % 2 === 1) {
      doc.rect(x0(), y, wTotal, hLinha).fill(COR.zebra);
    }
    doc.moveTo(x0(), y + hLinha).lineTo(x0() + wTotal, y + hLinha).lineWidth(0.5).strokeColor(COR.borda).stroke();

    let cx = x0();
    valores.forEach((v, i) => {
      doc.font(i <= 1 ? FONTE_NEGRITO : FONTE).fontSize(8).fillColor(i === 1 ? COR.primaria : COR.texto);
      doc.text(v, cx + 5, y + 6, { width: cols[i].w - 10, align: cols[i].align });
      cx += cols[i].w;
    });
    doc.restore();
    doc.y = y + hLinha;
  });

  doc.y += 12;
}

function desenharBlocoBarras(doc, titulo, itens = [], corBarra = COR.primaria) {
  if (!itens || itens.length === 0) return;

  const wCard = largura(doc);
  const wInterno = wCard - 24;
  const wTexto = wInterno - 78;

  // Calcula altura total do cartão para evitar quebrar no meio de um bloco curto.
  doc.font(FONTE).fontSize(8.2);
  const alturasItens = itens.map((item) => {
    const label = rotuloCurto(item.opcao);
    const hLabel = doc.heightOfString(label, { width: wTexto });
    return Math.max(12, hLabel) + 12;
  });
  const alturaTotal = 30 + alturasItens.reduce((a, b) => a + b, 0) + 6;

  if (alturaTotal < limiteInferior(doc) - MARGEM_SUPERIOR) {
    garantirEspaco(doc, alturaTotal);
  } else {
    garantirEspaco(doc, 60);
  }

  const yInicio = doc.y;
  doc.save();
  doc.roundedRect(x0(), yInicio, wCard, 22, 4).fill(COR.primariaClara);
  doc.font(FONTE_NEGRITO).fontSize(8.5).fillColor(COR.primaria);
  doc.text(titulo.toUpperCase(), x0() + 10, yInicio + 7, { width: wInterno, lineBreak: false });
  doc.restore();

  doc.y = yInicio + 28;

  itens.forEach((item) => {
    const label = rotuloCurto(item.opcao);
    doc.font(FONTE).fontSize(8.2);
    const hLabel = Math.max(11, doc.heightOfString(label, { width: wTexto }));
    const hBloco = hLabel + 12;
    garantirEspaco(doc, hBloco + 4);

    const y = doc.y;
    doc.save();
    doc.font(FONTE).fontSize(8.2).fillColor(COR.texto);
    doc.text(label, x0() + 10, y, { width: wTexto });

    doc.font(FONTE_NEGRITO).fontSize(8.2).fillColor(corBarra);
    doc.text(`${item.quantidade} (${item.percentual}%)`, x0() + 10 + wTexto + 6, y, {
      width: 68,
      align: 'right',
      lineBreak: false
    });

    const yBarra = y + hLabel + 3;
    doc.roundedRect(x0() + 10, yBarra, wInterno, 5, 2.5).fill(COR.trilha);
    const wFill = Math.max(item.percentual > 0 ? 4 : 0, (wInterno * Math.min(100, item.percentual)) / 100);
    if (wFill > 0) {
      doc.roundedRect(x0() + 10, yBarra, wFill, 5, 2.5).fill(corBarra);
    }
    doc.restore();

    doc.y = yBarra + 10;
  });

  doc.y += 8;
}

function desenharBlocoRelatos(doc, titulo, textos = []) {
  garantirEspaco(doc, 46);
  const wTotal = largura(doc);
  const yTit = doc.y;

  doc.save();
  doc.font(FONTE_NEGRITO).fontSize(9).fillColor(COR.primaria);
  doc.text(`${titulo} (${textos.length})`, x0(), yTit, { width: wTotal });
  doc.restore();
  doc.y = yTit + 15;

  if (!textos || textos.length === 0) {
    doc.font(FONTE_ITALICO).fontSize(8.5).fillColor(COR.suave);
    doc.text('Nenhum relato registrado.', x0() + 8, doc.y, { width: wTotal - 8 });
    doc.y += 10;
    return;
  }

  for (const txt of textos) {
    doc.font(FONTE).fontSize(8.5);
    const hTexto = doc.heightOfString(txt, { width: wTotal - 22, lineGap: 2 });
    const hCard = hTexto + 12;
    garantirEspaco(doc, hCard + 6);

    const y = doc.y;
    doc.save();
    doc.roundedRect(x0(), y, wTotal, hCard, 4).fillAndStroke(COR.zebra, COR.borda);
    doc.roundedRect(x0(), y, 3, hCard, 1.5).fill(COR.primariaMedia);
    doc.font(FONTE).fontSize(8.5).fillColor(COR.texto);
    doc.text(txt, x0() + 11, y + 6, { width: wTotal - 22, lineGap: 2 });
    doc.restore();

    doc.y = y + hCard + 5;
  }

  doc.y += 6;
}

function cabecalhoERodape(doc, { titulo, statusTexto, emissao }) {
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i += 1) {
    doc.switchToPage(i);
    const wTotal = largura(doc);
    // Zera temporariamente as margens da página para que o PDFKit nunca dispare
    // quebra automática de página ao desenhar cabeçalho/rodapé fora da área útil.
    const margensOriginais = { ...doc.page.margins };
    doc.page.margins = { top: 0, bottom: 0, left: 0, right: 0 };

    // Cabeçalho institucional fixo
    doc.save();
    doc.rect(0, 0, doc.page.width, 6).fill(COR.primaria);

    doc.font(FONTE_NEGRITO).fontSize(8).fillColor(COR.primaria);
    doc.text(
      `${INSTITUICAO} · CAMPUS LAGES`,
      x0(),
      18,
      { width: wTotal - 130, lineBreak: false }
    );

    doc.font(FONTE_NEGRITO).fontSize(12).fillColor(COR.texto);
    doc.text(titulo, x0(), 31, { width: wTotal - 130, ellipsis: true, lineBreak: false });

    doc.font(FONTE).fontSize(8).fillColor(COR.suave);
    doc.text('SIGEP-IFSC · Relatório Consolidado de Pré-Conselho de Classe (Respostas Anônimas)', x0(), 48, {
      width: wTotal - 130,
      lineBreak: false
    });

    // Badge de status no canto superior direito
    const badgeW = 118;
    const badgeX = x0() + wTotal - badgeW;
    const encerrado = statusTexto === 'Coleta Encerrada';
    doc
      .roundedRect(badgeX, 24, badgeW, 20, 10)
      .fill(encerrado ? '#F3F4F6' : COR.primariaClara);
    doc
      .font(FONTE_NEGRITO)
      .fontSize(7.5)
      .fillColor(encerrado ? '#4B5563' : COR.primaria);
    doc.text(statusTexto, badgeX, 30.5, { width: badgeW, align: 'center', lineBreak: false });

    doc
      .moveTo(x0(), 68)
      .lineTo(x0() + wTotal, 68)
      .lineWidth(1)
      .strokeColor(COR.primaria)
      .stroke();

    // Rodapé
    const yRodape = doc.page.height - 34;
    doc
      .moveTo(x0(), yRodape - 8)
      .lineTo(x0() + wTotal, yRodape - 8)
      .lineWidth(0.6)
      .strokeColor(COR.borda)
      .stroke();

    doc.font(FONTE).fontSize(7.5).fillColor(COR.suave);
    doc.text(`Emitido pelo SIGEP-IFSC em ${emissao} · Coleta 100% anônima`, x0(), yRodape, {
      width: wTotal - 85,
      lineBreak: false
    });
    doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.suave);
    doc.text(`Página ${i - start + 1} de ${count}`, x0() + wTotal - 85, yRodape, {
      width: 85,
      align: 'right',
      lineBreak: false
    });
    doc.restore();
    doc.page.margins = margensOriginais;
  }
}

function gerarPreConselhoPdf({ conselho, resumo }) {
  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: MARGEM_SUPERIOR,
      bottom: MARGEM_INFERIOR,
      left: MARGEM_LATERAL,
      right: MARGEM_LATERAL
    },
    bufferPages: true,
    info: {
      Title: `Relatório de Pré-Conselho — ${conselho.nome}`,
      Author: 'SIGEP-IFSC',
      Subject: 'Relatório Consolidado de Pré-Conselho de Classe'
    }
  });

  const geral = resumo.geral;
  const porTurma = resumo.porTurma ?? [];
  const cursosUnicos = [...new Set(porTurma.map((t) => t.cursoNome).filter(Boolean))];
  const turmasNomes = porTurma.map((t) => nomeTurmaSemDuplicarFase(t.turmaNome, t.fase));

  // Cartão de identificação
  const yIntro = doc.y;
  const wTotal = largura(doc);
  const textoMeta = [
    `Cursos: ${cursosUnicos.join(', ') || '—'}`,
    `Turmas participantes: ${turmasNomes.join(', ') || '—'}`
  ].join('\n');
  doc.font(FONTE).fontSize(8.5);
  const hIntro = doc.heightOfString(textoMeta, { width: wTotal - 24, lineGap: 3 }) + 18;

  doc.save();
  doc.roundedRect(x0(), yIntro, wTotal, hIntro, 6).fillAndStroke(COR.zebra, COR.borda);
  doc.font(FONTE).fontSize(8.5).fillColor(COR.texto);
  doc.text(textoMeta, x0() + 12, yIntro + 9, { width: wTotal - 24, lineGap: 3 });
  doc.restore();
  doc.y = yIntro + hIntro + 12;

  if (!geral || geral.totalRespostas === 0) {
    doc.font(FONTE_ITALICO).fontSize(10).fillColor(COR.suave);
    doc.text(
      'Nenhuma resposta anônima foi registrada neste Pré-Conselho até o momento da emissão deste relatório.',
      x0(),
      doc.y + 12,
      { width: wTotal, align: 'center' }
    );
  } else {
    // KPIs
    desenharKpis(doc, geral, porTurma.length || 1);

    // Seção 1: Tabulação por Turma
    tituloSecao(doc, 1, 'Tabulação Comparativa por Turma');
    desenharTabelaTurmas(doc, porTurma);

    // Seção 2: Distribuição Completa das Respostas
    tituloSecao(doc, 2, 'Distribuição Completa das Respostas');

    if (geral.anoIngresso?.length) {
      desenharBlocoBarras(doc, 'Ano de ingresso dos respondentes', geral.anoIngresso, COR.primaria);
    }
    if (geral.faseAtual?.length) {
      desenharBlocoBarras(doc, 'Fase atual dos respondentes', geral.faseAtual, COR.primaria);
    }

    desenharBlocoBarras(doc, 'Dificuldades para vir às aulas', geral.dificuldadeIrAulas, COR.ambar);
    desenharBlocoBarras(doc, 'Dificuldades enfrentadas neste semestre', geral.dificuldadesSemestre, COR.ambar);
    desenharBlocoBarras(doc, 'Dedicação ao curso neste semestre', geral.dedicacao, COR.primaria);
    desenharBlocoBarras(doc, 'Como costumam resolver dúvidas', geral.resolucaoDuvidas, COR.azul);
    desenharBlocoBarras(doc, 'Avaliações refletem o aprendizado?', geral.avaliacoesRefletem, COR.primariaMedia);
    desenharBlocoBarras(doc, 'Fatores positivos nas disciplinas', geral.fatoresPositivos, COR.primaria);
    desenharBlocoBarras(doc, 'Participação da turma nas aulas', geral.participacaoTurma, COR.azul);
    desenharBlocoBarras(doc, 'Avaliação da Infraestrutura', geral.infraestruturaNota, COR.teal);
    desenharBlocoBarras(
      doc,
      'Atendimento da Coordenação e Equipe Pedagógica',
      geral.atendimentoNota,
      COR.teal
    );

    // Seção 3: Relatos Abertos Anônimos
    tituloSecao(doc, 3, 'Relatos Abertos Anônimos dos Estudantes');
    desenharBlocoRelatos(
      doc,
      'Destaques positivos (aulas, projetos ou profissionais)',
      geral.relatos.destaquesPositivos
    );
    desenharBlocoRelatos(
      doc,
      'Infraestrutura — problemas e sugestões',
      geral.relatos.infraestruturaDetalhes
    );
    desenharBlocoRelatos(
      doc,
      'Atendimento — situações e sugestões',
      geral.relatos.atendimentoDetalhes
    );
    if (geral.relatos.dificuldadesOutros.length > 0) {
      desenharBlocoRelatos(doc, 'Outras dificuldades relatadas', geral.relatos.dificuldadesOutros);
    }
    if (geral.relatos.duvidasOutros.length > 0) {
      desenharBlocoRelatos(doc, 'Outras formas de resolver dúvidas', geral.relatos.duvidasOutros);
    }
    desenharBlocoRelatos(doc, 'Considerações finais dos estudantes', geral.relatos.observacoesFinais);
  }

  const agora = new Date();
  cabecalhoERodape(doc, {
    titulo: conselho.nome,
    statusTexto: conselho.status === 'encerrado' ? 'Coleta Encerrada' : 'Coleta em Andamento',
    emissao: `${formatarData(agora)} às ${formatarHora(agora)}`
  });

  return doc;
}

module.exports = gerarPreConselhoPdf;
