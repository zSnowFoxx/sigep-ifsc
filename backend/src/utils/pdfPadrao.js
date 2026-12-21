const PDFDocument = require('pdfkit');

// Padrão visual dos PDFs do SIGEP (ata e relatórios): verde institucional, cartões, tabelas com
// cabeçalho colorido e linhas zebradas, selos e cabeçalho e rodapé em todas as páginas.

// O pdfkit carrega as fontes padrão sob demanda (createRequire), o que o rastreador de arquivos da
// Vercel não enxerga: sem estes requires as fontes ficam fora do deploy e nenhuma ata é gerada.
// Ao trocar uma fonte abaixo, adicione o require correspondente.
require('pdfkit/standard-fonts/Helvetica');
require('pdfkit/standard-fonts/HelveticaBold');
require('pdfkit/standard-fonts/HelveticaOblique');
const FONTE = 'Helvetica';
const FONTE_NEGRITO = 'Helvetica-Bold';
const FONTE_ITALICO = 'Helvetica-Oblique';

const COR = {
  primaria: '#2F9E41',
  primariaEscura: '#1E6B2B',
  primariaClara: '#EAF5EC',
  texto: '#1F2937',
  suave: '#6B7280',
  borda: '#E5E7EB',
  zebra: '#F9FAFB',
  branco: '#FFFFFF'
};

const SELOS_RISCO = {
  baixo: { fundo: '#DCFCE7', texto: '#166534' },
  medio: { fundo: '#FEF3C7', texto: '#92400E' },
  alto: { fundo: '#FFEDD5', texto: '#9A3412' },
  critico: { fundo: '#FEE2E2', texto: '#991B1B' }
};
const SELOS_GRAVIDADE = {
  'nao-urgente': SELOS_RISCO.baixo,
  urgente: SELOS_RISCO.medio,
  critica: SELOS_RISCO.critico
};
const SELO_PRESENTE = { fundo: '#DCFCE7', texto: '#166534' };
const SELO_AUSENTE = { fundo: '#FEE2E2', texto: '#991B1B' };
const SELO_NEUTRO = { fundo: '#F3F4F6', texto: '#4B5563' };
const STATUS_ENCAMINHAMENTO = {
  pendente: { rotulo: 'pendente', cores: SELOS_RISCO.medio },
  'em-andamento': { rotulo: 'em andamento', cores: { fundo: '#DBEAFE', texto: '#1E40AF' } },
  finalizado: { rotulo: 'finalizado', cores: SELOS_RISCO.baixo }
};

const MARGEM_SUPERIOR = 92;
const MARGEM_INFERIOR = 64;
const MARGEM_LATERAL = 50;
const NAO_REGISTRADO = 'Não registrado';

// ── Utilitários de layout ──

const x0 = () => MARGEM_LATERAL;
const largura = (doc) => doc.page.width - 2 * MARGEM_LATERAL;
const limiteInferior = (doc) => doc.page.height - doc.page.margins.bottom;

// ── Acessibilidade: PDF marcado (tagged) ──
// Leitores de tela leem a árvore de estrutura: títulos (H1-H3), parágrafos (P), listas (L/LI) e
// tabelas (Table/TR/TH/TD). Fundos, filetes, cabeçalho e rodapé repetidos são artefatos (ignorados).

// Documento com a árvore de estrutura ligada; devolve o PDFDocument.
function novoDocumentoAcessivel({ titulo, ...opcoes }) {
  const doc = new PDFDocument({
    ...opcoes,
    tagged: true,
    lang: 'pt-BR',
    displayTitle: true,
    pdfVersion: '1.7',
    info: { Title: titulo, Author: 'SIGEP-IFSC', ...(opcoes.info ?? {}) }
  });
  doc._estrutura = doc.struct('Document');
  doc.addStructure(doc._estrutura);
  return doc;
}

const paiEstrutura = (doc) => doc._paiEstrutura ?? doc._estrutura;

// Conteúdo com significado: o que `desenhar` escrever vira um elemento `tipo` (P, H1, TD...).
function marcar(doc, tipo, desenhar, opcoes = {}) {
  const pai = paiEstrutura(doc);
  if (!pai) return desenhar();
  const elemento = doc.struct(tipo, opcoes, desenhar);
  pai.add(elemento);
  elemento.end();
}

// Elemento que agrupa outros (Table, TR, L, LI): os marcar() de dentro viram filhos dele.
function grupo(doc, tipo, montar, opcoes = {}) {
  const pai = paiEstrutura(doc);
  if (!pai) return montar();
  const elemento = doc.struct(tipo, opcoes);
  pai.add(elemento);
  doc._paiEstrutura = elemento;
  try {
    montar();
  } finally {
    doc._paiEstrutura = pai === doc._estrutura ? undefined : pai;
    elemento.end();
  }
}

// Desenho só visual (fundos, filetes, cabeçalho e rodapé repetidos): o leitor de tela ignora.
function decorativo(doc, desenhar, tipo = null) {
  if (!doc._estrutura) return desenhar();
  doc.markContent('Artifact', tipo ? { type: tipo } : null);
  desenhar();
  doc.endMarkedContent();
}

// Quebra de página quando o próximo bloco não cabe; devolve true se quebrou.
function garantirEspaco(doc, altura) {
  if (doc.y + altura > limiteInferior(doc)) {
    doc.addPage();
    return true;
  }
  return false;
}

function texto(doc, conteudo, { fonte = FONTE, tamanho = 10, cor = COR.texto, recuo = 0, estrutura = 'P', ...opcoes } = {}) {
  doc.font(fonte).fontSize(tamanho).fillColor(cor);
  marcar(doc, estrutura, () =>
    doc.text(conteudo, x0() + recuo, doc.y, { width: largura(doc) - recuo, lineGap: 2.5, ...opcoes })
  );
}

function paragrafo(doc, conteudo, opcoes = {}) {
  texto(doc, conteudo, { align: 'justify', ...opcoes });
}

// Texto discreto para informação ausente ("Não informada.").
const ausente = (doc, conteudo) => texto(doc, conteudo, { fonte: FONTE_ITALICO, cor: COR.suave });

// Rótulo pequeno em caixa alta, usado acima de cada bloco de conteúdo. `reserva` é a altura que
// precisa caber junto (rótulo + início do bloco), para o rótulo não ficar sozinho no fim da página.
function rotulo(doc, conteudo, { reserva = 40 } = {}) {
  garantirEspaco(doc, reserva);
  doc.moveDown(0.5);
  texto(doc, conteudo.toUpperCase(), { fonte: FONTE_NEGRITO, tamanho: 7.5, cor: COR.suave, characterSpacing: 0.6 });
  doc.moveDown(0.15);
}

// Selo arredondado ("Presente", "risco alto"). Desenha em (x, y) e devolve a largura usada.
function selo(doc, conteudo, cores, x, y) {
  doc.font(FONTE_NEGRITO).fontSize(7.5);
  const w = doc.widthOfString(conteudo) + 12;
  doc.roundedRect(x, y, w, 13, 6.5).fill(cores.fundo);
  doc.fillColor(cores.texto).text(conteudo, x + 6, y + 3, { lineBreak: false });
  return w;
}

// Título de seção com número em círculo e filete abaixo.
function secao(doc, numero, titulo) {
  doc.moveDown(1.1);
  garantirEspaco(doc, 90);
  const y = doc.y;
  decorativo(doc, () => doc.circle(x0() + 11, y + 10, 11).fill(COR.primaria));
  marcar(doc, 'H2', () => {
    doc.font(FONTE_NEGRITO).fontSize(10.5).fillColor(COR.branco);
    doc.text(String(numero), x0(), y + 5, { width: 22, align: 'center', lineBreak: false });
    doc.font(FONTE_NEGRITO).fontSize(13).fillColor(COR.texto);
    doc.text(titulo, x0() + 32, y + 3, { width: largura(doc) - 32, lineBreak: false });
  });
  decorativo(doc, () =>
    doc.moveTo(x0(), y + 28).lineTo(x0() + largura(doc), y + 28).lineWidth(0.75).stroke(COR.borda)
  );
  doc.x = x0();
  doc.y = y + 38;
}

// Subtítulo de turma ou grupo, com faixa verde à esquerda.
function subtitulo(doc, conteudo, detalhe = null) {
  doc.moveDown(0.6);
  garantirEspaco(doc, 70);
  const y = doc.y;
  decorativo(doc, () => doc.rect(x0(), y, 3, 16).fill(COR.primaria));
  doc.font(FONTE_NEGRITO).fontSize(11.5).fillColor(COR.texto);
  const w = doc.widthOfString(conteudo);
  marcar(doc, 'H3', () =>
    doc.text(conteudo, x0() + 11, y + 2, { width: largura(doc) - 11, lineBreak: false })
  );
  if (detalhe) {
    doc.font(FONTE).fontSize(9).fillColor(COR.suave);
    marcar(doc, 'P', () => doc.text(detalhe, x0() + 11 + w + 10, y + 4, { lineBreak: false }));
  }
  doc.x = x0();
  doc.y = y + 22;
}

// Aviso discreto para seções sem registro no sistema.
function aviso(doc, conteudo) {
  doc.font(FONTE_ITALICO).fontSize(9.5);
  const w = largura(doc);
  const h = doc.heightOfString(conteudo, { width: w - 24 }) + 14;
  garantirEspaco(doc, h + 4);
  const y = doc.y;
  decorativo(doc, () => {
    doc.roundedRect(x0(), y, w, h, 4).fill(COR.zebra);
    doc.roundedRect(x0(), y, w, h, 4).lineWidth(0.6).stroke(COR.borda);
  });
  doc.font(FONTE_ITALICO).fontSize(9.5).fillColor(COR.suave);
  marcar(doc, 'P', () => doc.text(conteudo, x0() + 12, y + 7, { width: w - 24 }));
  doc.x = x0();
  doc.y = y + h + 4;
}

function marcadores(doc, itens) {
  grupo(doc, 'L', () => {
    for (const item of itens) {
      doc.font(FONTE).fontSize(10);
      const w = largura(doc) - 14;
      const h = doc.heightOfString(item, { width: w, lineGap: 2.5 });
      garantirEspaco(doc, h + 2);
      const y = doc.y;
      grupo(doc, 'LI', () => {
        decorativo(doc, () => doc.circle(x0() + 3, y + 5, 2).fill(COR.primaria));
        doc.font(FONTE).fontSize(10).fillColor(COR.texto);
        marcar(doc, 'LBody', () => doc.text(item, x0() + 14, y, { width: w, lineGap: 2.5 }));
      });
    }
  });
  doc.x = x0();
}

// Linha de cartões com rótulo e valor. Valor ausente aparece como "Não registrado", em cinza.
function cartoes(doc, itens) {
  const gap = 10;
  const w = (largura(doc) - gap * (itens.length - 1)) / itens.length;
  const valor = (c) => c.valor || c.vazio || NAO_REGISTRADO;
  // Rótulo longo pode quebrar em duas linhas: o valor desce junto, em todos os cartões da linha.
  doc.font(FONTE_NEGRITO).fontSize(7);
  const alturaRotulo = Math.max(
    ...itens.map((c) => doc.heightOfString(c.rotulo.toUpperCase(), { width: w - 22, characterSpacing: 0.5 }))
  );
  const extraRotulo = Math.max(0, alturaRotulo - 9);
  doc.font(FONTE_NEGRITO).fontSize(10);
  const alturaValor = Math.max(...itens.map((c) => doc.heightOfString(valor(c), { width: w - 22 })));
  const alturaDetalhe = itens.some((c) => c.detalhe) ? 11 : 0;
  const h = alturaValor + alturaDetalhe + 30 + extraRotulo;
  garantirEspaco(doc, h + 10);
  const y = doc.y;
  itens.forEach((c, i) => {
    const x = x0() + i * (w + gap);
    decorativo(doc, () => {
      doc.roundedRect(x, y, w, h, 5).fill(COR.primariaClara);
      doc.rect(x, y + 6, 3, h - 12).fill(COR.primaria);
    });
    // Rótulo e valor num só parágrafo, lidos juntos ("Responsável: Fulano").
    marcar(doc, 'P', () => {
      doc.font(FONTE_NEGRITO).fontSize(7).fillColor(COR.primariaEscura);
      doc.text(`${c.rotulo.toUpperCase()}:`, x + 12, y + 8, { width: w - 22, characterSpacing: 0.5 });
      doc.font(c.valor ? FONTE_NEGRITO : FONTE_ITALICO).fontSize(10).fillColor(c.valor ? COR.texto : COR.suave);
      doc.text(valor(c), x + 12, y + 20 + extraRotulo, { width: w - 22 });
      if (c.detalhe) {
        doc.font(FONTE).fontSize(7.5).fillColor(COR.suave);
        doc.text(`(${c.detalhe})`, x + 12, doc.y + 1, { width: w - 22, lineBreak: false });
      }
    });
  });
  doc.x = x0();
  doc.y = y + h + 10;
}

// Tabela com cabeçalho verde, linhas zebradas e cabeçalho repetido após quebra de página.
// Célula pode ser texto ou { selo, cores } para um selo colorido.
function tabela(doc, colunas, linhas) {
  const total = largura(doc);
  const larguras = colunas.map((c) => c.peso * total);
  const pad = 6;

  // Na primeira vez o cabeçalho é a linha de TH da tabela; repetido após quebra, é artefato.
  const desenharCabecalho = (repetido = false) => {
    const y = doc.y;
    const titulos = () => {
      let x = x0();
      colunas.forEach((c, i) => {
        const escrever = () => {
          doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.branco);
          doc.text(c.titulo.toUpperCase(), x + pad, y + 7, {
            width: larguras[i] - 2 * pad,
            align: c.alinhar ?? 'left',
            characterSpacing: 0.4,
            lineBreak: false
          });
        };
        if (repetido) escrever();
        else marcar(doc, 'TH', escrever, { scope: 'Column' });
        x += larguras[i];
      });
    };
    decorativo(doc, () => {
      doc.roundedRect(x0(), y, total, 20, 3).fill(COR.primaria);
      if (repetido) titulos();
    });
    if (!repetido) grupo(doc, 'TR', titulos);
    doc.y = y + 20;
  };

  const alturaCelula = (celula, i) => {
    if (celula && typeof celula === 'object') return 13;
    doc.font(FONTE).fontSize(9);
    return doc.heightOfString(String(celula ?? ''), { width: larguras[i] - 2 * pad, lineGap: 1.5 });
  };

  garantirEspaco(doc, 20 + 26);
  grupo(doc, 'Table', () => {
    desenharCabecalho();
    linhas.forEach((linha, indice) => {
      const h = Math.max(...linha.map(alturaCelula), 12) + 2 * pad;
      if (garantirEspaco(doc, h)) desenharCabecalho(true);
      const y = doc.y;
      if (indice % 2 === 1) decorativo(doc, () => doc.rect(x0(), y, total, h).fill(COR.zebra));
      grupo(doc, 'TR', () => {
        let x = x0();
        linha.forEach((celula, i) => {
          const xCelula = x;
          marcar(doc, 'TD', () => {
            if (celula && typeof celula === 'object') {
              selo(doc, celula.selo, celula.cores, xCelula + pad, y + pad - 0.5);
            } else {
              doc.font(FONTE).fontSize(9).fillColor(COR.texto);
              doc.text(String(celula ?? ''), xCelula + pad, y + pad, {
                width: larguras[i] - 2 * pad,
                align: colunas[i].alinhar ?? 'left',
                lineGap: 1.5
              });
            }
          });
          x += larguras[i];
        });
      });
      decorativo(doc, () =>
        doc.moveTo(x0(), y + h).lineTo(x0() + total, y + h).lineWidth(0.5).stroke(COR.borda)
      );
      doc.y = y + h;
    });
  });
  doc.x = x0();
  doc.y += 8;
}


// ── Relatórios ──

const { INSTITUICAO, formatarData, formatarHora } = require('./ataFormatacao');

const SELO_SIGILO = { fundo: '#FEE2E2', texto: '#991B1B' };

// Faixa verde da capa, com círculos translúcidos no canto (relatórios e ata).
function faixaCapa(doc, y, w, h) {
  doc.roundedRect(x0(), y, w, h, 8).fill(COR.primaria);
  doc.save();
  doc.roundedRect(x0(), y, w, h, 8).clip();
  doc.circle(x0() + w - 30, y + 10, 70).fillOpacity(0.12).fill(COR.branco);
  doc.circle(x0() + w - 110, y + h + 20, 50).fillOpacity(0.08).fill(COR.branco);
  doc.restore();
  doc.fillOpacity(1);
}

// Novo relatório com a capa. `filtros`: [[rotulo, valor]] dos filtros aplicados (os vazios somem);
// null nos relatórios de um registro ou de um aluno, que não têm filtros.
// `paisagem` para tabelas largas. Depois do conteúdo, chame finalizarRelatorio.
function novoRelatorio({ titulo, categoria, descricao, filtros = [], sigiloso = null, paisagem = false, emitidoPor }) {
  const doc = novoDocumentoAcessivel({
    titulo: `${titulo} - SIGEP-IFSC`,
    size: 'A4',
    layout: paisagem ? 'landscape' : 'portrait',
    margins: { top: MARGEM_SUPERIOR, bottom: MARGEM_INFERIOR, left: MARGEM_LATERAL, right: MARGEM_LATERAL },
    bufferPages: true
  });
  const agora = new Date();
  doc._relatorio = { titulo, categoria, emissao: `${formatarData(agora)} às ${formatarHora(agora)}`, emitidoPor };

  // Faixa de capa: verde, com círculos translúcidos no canto (mesmo desenho da ata). A altura
  // acompanha a descrição, que pode quebrar em mais de uma linha.
  const y = doc.y;
  const w = largura(doc);
  doc.font(FONTE).fontSize(9.5);
  const alturaDescricao = descricao ? doc.heightOfString(descricao, { width: w - 40 }) : 0;
  const h = descricao ? 57 + alturaDescricao + 31 : 80;
  decorativo(doc, () => faixaCapa(doc, y, w, h));
  doc.font(FONTE_NEGRITO).fontSize(8).fillColor('#D7F0DB');
  marcar(doc, 'P', () =>
    doc.text(`RELATÓRIO  ·  ${categoria.toUpperCase()}`, x0() + 20, y + 16, { characterSpacing: 0.8, lineBreak: false })
  );
  doc.font(FONTE_NEGRITO).fontSize(20).fillColor(COR.branco);
  marcar(doc, 'H1', () => doc.text(titulo, x0() + 20, y + 30, { width: w - 40, lineBreak: false }));
  doc.font(FONTE).fontSize(9.5).fillColor(COR.branco);
  const linhaEmissao = `Emitido em ${doc._relatorio.emissao}${emitidoPor ? ` por ${emitidoPor}` : ''}`;
  if (descricao) {
    marcar(doc, 'P', () => doc.text(descricao, x0() + 20, y + 57, { width: w - 40 }));
    doc.font(FONTE).fontSize(8.5).fillColor('#D7F0DB');
    marcar(doc, 'P', () =>
      doc.text(linhaEmissao, x0() + 20, y + 57 + alturaDescricao + 5, { width: w - 40, lineBreak: false })
    );
  } else {
    marcar(doc, 'P', () => doc.text(linhaEmissao, x0() + 20, y + 57, { width: w - 40, lineBreak: false }));
  }
  doc.x = x0();
  doc.y = y + h + 12;

  if (filtros) desenharFiltros(doc, filtros, w);
  if (sigiloso) avisoSigilo(doc, sigiloso, w);
  return doc;
}

// Filtros aplicados, em selos; sem filtro, o relatório diz que reúne tudo o que o usuário vê.
function desenharFiltros(doc, filtros, w) {
  marcar(doc, 'P', () => desenharSelosFiltros(doc, filtros, w));
}

function desenharSelosFiltros(doc, filtros, w) {
  const aplicados = filtros.filter(([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== '');
  doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.suave);
  doc.text('FILTROS APLICADOS', x0(), doc.y, { characterSpacing: 0.6, lineBreak: false });
  let x = x0() + doc.widthOfString('FILTROS APLICADOS') + 14;
  const yFiltros = doc.y - 3;
  let linha = yFiltros;
  if (aplicados.length === 0) {
    doc.font(FONTE_ITALICO).fontSize(8.5).fillColor(COR.suave);
    doc.text('Nenhum: todos os registros que o seu perfil pode ver.', x, yFiltros + 3, { lineBreak: false });
  } else {
    for (const [rotuloFiltro, valor] of aplicados) {
      const conteudo = `${rotuloFiltro}: ${valor}`;
      doc.font(FONTE_NEGRITO).fontSize(7.5);
      const wSelo = doc.widthOfString(conteudo) + 12;
      if (x + wSelo > x0() + w) {
        x = x0();
        linha += 17;
      }
      x += selo(doc, conteudo, { fundo: COR.primariaClara, texto: COR.primariaEscura }, x, linha) + 6;
    }
  }
  doc.x = x0();
  doc.y = linha + 22;
}

// Faixa vermelha de documento sigiloso.
function avisoSigilo(doc, conteudo, w) {
  doc.font(FONTE_NEGRITO).fontSize(8.5);
  const hAviso = doc.heightOfString(conteudo, { width: w - 28 }) + 14;
  const yAviso = doc.y;
  decorativo(doc, () => {
    doc.roundedRect(x0(), yAviso, w, hAviso, 4).fill(SELO_SIGILO.fundo);
    doc.rect(x0(), yAviso + 5, 3, hAviso - 10).fill(SELO_SIGILO.texto);
  });
  doc.font(FONTE_NEGRITO).fontSize(8.5).fillColor(SELO_SIGILO.texto);
  marcar(doc, 'P', () => doc.text(conteudo, x0() + 14, yAviso + 7, { width: w - 28 }));
  doc.x = x0();
  doc.y = yAviso + hAviso + 8;
}

// Cabeçalho e rodapé em todas as páginas (depois do conteúdo, para saber o total de páginas).
function finalizarRelatorio(doc) {
  const { titulo, categoria, emissao, emitidoPor } = doc._relatorio;
  const range = doc.bufferedPageRange();
  const total = range.count;
  for (let i = range.start; i < range.start + total; i++) {
    doc.switchToPage(i);
    const margens = { ...doc.page.margins };
    doc.page.margins.top = 0;
    doc.page.margins.bottom = 0;
    const w = largura(doc);
    const direita = x0() + w;

    decorativo(doc, () => {
      doc.rect(0, 0, doc.page.width, 6).fill(COR.primaria);
      doc.font(FONTE_NEGRITO).fontSize(8.5).fillColor(COR.primariaEscura);
      doc.text(INSTITUICAO, x0(), 28, { width: w * 0.6, characterSpacing: 0.4, lineBreak: false });
      doc.font(FONTE).fontSize(8).fillColor(COR.suave);
      doc.text('Sistema de Gestão e Estratégia Pedagógica · SIGEP-IFSC', x0(), 41, { width: w * 0.6, lineBreak: false });
      doc.font(FONTE_NEGRITO).fontSize(8.5).fillColor(COR.texto);
      doc.text(titulo, x0() + w * 0.4, 28, { width: w * 0.6, align: 'right', lineBreak: false });
      doc.font(FONTE).fontSize(8).fillColor(COR.suave);
      doc.text(`Relatório · ${categoria}`, x0() + w * 0.4, 41, { width: w * 0.6, align: 'right', lineBreak: false });
      doc.moveTo(x0(), 62).lineTo(direita, 62).lineWidth(0.75).stroke(COR.borda);

      const yRodape = doc.page.height - 40;
      doc.moveTo(x0(), yRodape - 8).lineTo(direita, yRodape - 8).lineWidth(0.5).stroke(COR.borda);
      doc.font(FONTE).fontSize(7.5).fillColor(COR.suave);
      doc.text(`Gerado pelo SIGEP-IFSC em ${emissao}${emitidoPor ? ` · ${emitidoPor}` : ''}`, x0(), yRodape, {
        width: w * 0.78,
        lineBreak: false
      });
      doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.primariaEscura);
      doc.text(`Página ${i + 1 - range.start} de ${total}`, x0() + w * 0.6, yRodape, {
        width: w * 0.4,
        align: 'right',
        lineBreak: false
      });
    }, 'Pagination');
    doc.page.margins = margens;
  }
  return doc;
}

// Envia o PDF já montado (gerado antes dos cabeçalhos: se a geração falhar, o errorHandler
// responde JSON de erro, e não um "PDF" inválido).
function enviarPdf(res, doc, nomeArquivo) {
  finalizarRelatorio(doc);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${nomeArquivo}"`);
  doc.on('error', (erro) => res.destroy(erro));
  doc.pipe(res);
  doc.end();
}

module.exports = {
  COR,
  FONTE,
  FONTE_NEGRITO,
  FONTE_ITALICO,
  SELOS_RISCO,
  SELOS_GRAVIDADE,
  SELO_PRESENTE,
  SELO_AUSENTE,
  SELO_NEUTRO,
  SELO_SIGILO,
  STATUS_ENCAMINHAMENTO,
  MARGEM_SUPERIOR,
  MARGEM_INFERIOR,
  MARGEM_LATERAL,
  NAO_REGISTRADO,
  x0,
  largura,
  limiteInferior,
  garantirEspaco,
  novoDocumentoAcessivel,
  marcar,
  grupo,
  decorativo,
  faixaCapa,
  texto,
  paragrafo,
  ausente,
  rotulo,
  selo,
  secao,
  subtitulo,
  aviso,
  marcadores,
  cartoes,
  tabela,
  novoRelatorio,
  finalizarRelatorio,
  enviarPdf
};
