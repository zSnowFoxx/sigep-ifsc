const PDFDocument = require('pdfkit');
const {
  INSTITUICAO,
  TIPOS,
  GRAVIDADES,
  RISCOS,
  MESES,
  partesData,
  porExtenso,
  anoPorExtenso,
  formatarData,
  formatarHora,
  formatarMedia,
  unicos,
  juntar
} = require('./ataFormatacao');

// Modelo moderno da ata: mesmo conteúdo do modelo institucional (ataPdf.js), com layout em cartões,
// tabelas com cabeçalho colorido, selos de presença e risco e assinaturas em grade.

// Ver o comentário em ataPdf.js: cada fonte usada precisa do require para entrar no deploy da Vercel.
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
  escrita: '#CBD5E1',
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

const MARGEM_SUPERIOR = 92;
const MARGEM_INFERIOR = 64;
const MARGEM_LATERAL = 50;
const BRANCO = '_'.repeat(14);

// ── Utilitários de layout ──

const x0 = () => MARGEM_LATERAL;
const largura = (doc) => doc.page.width - 2 * MARGEM_LATERAL;
const limiteInferior = (doc) => doc.page.height - doc.page.margins.bottom;

// Quebra de página quando o próximo bloco não cabe; devolve true se quebrou.
function garantirEspaco(doc, altura) {
  if (doc.y + altura > limiteInferior(doc)) {
    doc.addPage();
    return true;
  }
  return false;
}

function texto(doc, conteudo, { fonte = FONTE, tamanho = 10, cor = COR.texto, ...opcoes } = {}) {
  doc.font(fonte).fontSize(tamanho).fillColor(cor);
  doc.text(conteudo, x0() + (opcoes.recuo ?? 0), doc.y, {
    width: largura(doc) - (opcoes.recuo ?? 0),
    lineGap: 2.5,
    ...opcoes
  });
}

function paragrafo(doc, conteudo, opcoes = {}) {
  texto(doc, conteudo, { align: 'justify', ...opcoes });
}

// Rótulo pequeno em caixa alta, usado acima de cada bloco de conteúdo. `reserva` é a altura que
// precisa caber junto (rótulo + início do bloco), para o rótulo não ficar sozinho no fim da página.
function rotulo(doc, conteudo, { recuo = 0, reserva = 40 } = {}) {
  garantirEspaco(doc, reserva);
  doc.moveDown(0.5);
  texto(doc, conteudo.toUpperCase(), { fonte: FONTE_NEGRITO, tamanho: 7.5, cor: COR.suave, characterSpacing: 0.6, recuo });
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
  doc.circle(x0() + 11, y + 10, 11).fill(COR.primaria);
  doc.font(FONTE_NEGRITO).fontSize(10.5).fillColor(COR.branco);
  doc.text(String(numero), x0(), y + 5, { width: 22, align: 'center', lineBreak: false });
  doc.font(FONTE_NEGRITO).fontSize(13).fillColor(COR.texto);
  doc.text(titulo, x0() + 32, y + 3, { width: largura(doc) - 32, lineBreak: false });
  doc.moveTo(x0(), y + 28).lineTo(x0() + largura(doc), y + 28).lineWidth(0.75).stroke(COR.borda);
  doc.x = x0();
  doc.y = y + 38;
}

// Subtítulo de turma ou grupo, com faixa verde à esquerda.
function subtitulo(doc, conteudo, detalhe = null) {
  doc.moveDown(0.6);
  garantirEspaco(doc, 70);
  const y = doc.y;
  doc.rect(x0(), y, 3, 16).fill(COR.primaria);
  doc.font(FONTE_NEGRITO).fontSize(11.5).fillColor(COR.texto);
  doc.text(conteudo, x0() + 11, y + 2, { width: largura(doc) - 11, lineBreak: false });
  if (detalhe) {
    const w = doc.widthOfString(conteudo);
    doc.font(FONTE).fontSize(9).fillColor(COR.suave);
    doc.text(detalhe, x0() + 11 + w + 10, y + 4, { lineBreak: false });
  }
  doc.x = x0();
  doc.y = y + 22;
}

// Aviso discreto para seções sem registro no sistema.
function aviso(doc, conteudo, recuo = 0) {
  doc.font(FONTE_ITALICO).fontSize(9.5);
  const w = largura(doc) - recuo;
  const h = doc.heightOfString(conteudo, { width: w - 24 }) + 14;
  garantirEspaco(doc, h + 4);
  const y = doc.y;
  doc.roundedRect(x0() + recuo, y, w, h, 4).fill(COR.zebra);
  doc.roundedRect(x0() + recuo, y, w, h, 4).lineWidth(0.6).stroke(COR.borda);
  doc.fillColor(COR.suave).text(conteudo, x0() + recuo + 12, y + 7, { width: w - 24 });
  doc.x = x0();
  doc.y = y + h + 4;
}

// Linhas pautadas para escrita manual do que o sistema não guarda.
function linhasEscrita(doc, quantidade, recuo = 0) {
  for (let i = 0; i < quantidade; i++) {
    garantirEspaco(doc, 22);
    doc.y += 20;
    doc.moveTo(x0() + recuo, doc.y).lineTo(x0() + largura(doc), doc.y).lineWidth(0.6).stroke(COR.escrita);
  }
  doc.y += 6;
  doc.x = x0();
}

function marcadores(doc, itens, recuo = 0) {
  doc.font(FONTE).fontSize(10);
  for (const item of itens) {
    const w = largura(doc) - recuo - 14;
    const h = doc.heightOfString(item, { width: w, lineGap: 2.5 });
    garantirEspaco(doc, h + 2);
    const y = doc.y;
    doc.circle(x0() + recuo + 3, y + 5, 2).fill(COR.primaria);
    doc.fillColor(COR.texto).text(item, x0() + recuo + 14, y, { width: w, lineGap: 2.5 });
  }
  doc.x = x0();
}

// Linha de cartões com rótulo e valor (data, local, quórum...). Valor vazio vira linha em branco.
function cartoes(doc, itens) {
  const gap = 10;
  const w = (largura(doc) - gap * (itens.length - 1)) / itens.length;
  doc.font(FONTE_NEGRITO).fontSize(10);
  const alturaValor = Math.max(...itens.map((c) => doc.heightOfString(c.valor || BRANCO, { width: w - 22 })));
  const h = alturaValor + 30;
  garantirEspaco(doc, h + 10);
  const y = doc.y;
  itens.forEach((c, i) => {
    const x = x0() + i * (w + gap);
    doc.roundedRect(x, y, w, h, 5).fill(COR.primariaClara);
    doc.rect(x, y + 6, 3, h - 12).fill(COR.primaria);
    doc.font(FONTE_NEGRITO).fontSize(7).fillColor(COR.primariaEscura);
    doc.text(c.rotulo.toUpperCase(), x + 12, y + 8, { width: w - 22, characterSpacing: 0.5, lineBreak: false });
    doc.font(FONTE_NEGRITO).fontSize(10).fillColor(c.valor ? COR.texto : COR.escrita);
    doc.text(c.valor || BRANCO, x + 12, y + 20, { width: w - 22 });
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

  const desenharCabecalho = () => {
    const y = doc.y;
    doc.roundedRect(x0(), y, total, 20, 3).fill(COR.primaria);
    let x = x0();
    doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.branco);
    colunas.forEach((c, i) => {
      doc.text(c.titulo.toUpperCase(), x + pad, y + 7, {
        width: larguras[i] - 2 * pad,
        align: c.alinhar ?? 'left',
        characterSpacing: 0.4,
        lineBreak: false
      });
      x += larguras[i];
    });
    doc.y = y + 20;
  };

  const alturaCelula = (celula, i) => {
    if (celula && typeof celula === 'object') return 13;
    doc.font(FONTE).fontSize(9);
    return doc.heightOfString(String(celula ?? ''), { width: larguras[i] - 2 * pad, lineGap: 1.5 });
  };

  garantirEspaco(doc, 20 + 26);
  desenharCabecalho();
  linhas.forEach((linha, indice) => {
    const h = Math.max(...linha.map(alturaCelula), 12) + 2 * pad;
    if (garantirEspaco(doc, h)) desenharCabecalho();
    const y = doc.y;
    if (indice % 2 === 1) doc.rect(x0(), y, total, h).fill(COR.zebra);
    let x = x0();
    linha.forEach((celula, i) => {
      if (celula && typeof celula === 'object') {
        selo(doc, celula.selo, celula.cores, x + pad, y + pad - 0.5);
      } else {
        doc.font(FONTE).fontSize(9).fillColor(COR.texto);
        doc.text(String(celula ?? ''), x + pad, y + pad, {
          width: larguras[i] - 2 * pad,
          align: colunas[i].alinhar ?? 'left',
          lineGap: 1.5
        });
      }
      x += larguras[i];
    });
    doc.moveTo(x0(), y + h).lineTo(x0() + total, y + h).lineWidth(0.5).stroke(COR.borda);
    doc.y = y + h;
  });
  doc.x = x0();
  doc.y += 8;
}

// ── Blocos da ata ──

function capa(doc, { tipo, conselho, anoReuniao }) {
  const y = doc.y;
  const h = 86;
  doc.roundedRect(x0(), y, largura(doc), h, 8).fill(COR.primaria);
  // Detalhe gráfico: círculos translúcidos no canto direito.
  doc.save();
  doc.roundedRect(x0(), y, largura(doc), h, 8).clip();
  doc.circle(x0() + largura(doc) - 30, y + 10, 70).fillOpacity(0.12).fill(COR.branco);
  doc.circle(x0() + largura(doc) - 110, y + h + 20, 50).fillOpacity(0.08).fill(COR.branco);
  doc.restore();
  doc.fillOpacity(1);

  doc.font(FONTE_NEGRITO).fontSize(8).fillColor('#D7F0DB');
  doc.text(`CONSELHO DE CLASSE ${tipo.toUpperCase()}  ·  Nº ${'_'.repeat(6)} / ${anoReuniao}`, x0() + 20, y + 16, {
    characterSpacing: 0.8,
    lineBreak: false
  });
  doc.font(FONTE_NEGRITO).fontSize(20).fillColor(COR.branco);
  doc.text(`Ata do Conselho de Classe ${tipo}`.trim(), x0() + 20, y + 30, { width: largura(doc) - 40, lineBreak: false });
  doc.font(FONTE).fontSize(10.5).fillColor(COR.branco);
  doc.text(`${conselho.nome}  ·  Câmpus ${'_'.repeat(18)}`, x0() + 20, y + 58, {
    width: largura(doc) - 40,
    lineBreak: false
  });
  doc.x = x0();
  doc.y = y + h + 14;
}

function blocoDemanda(doc, demanda, nomeTurma, alunos) {
  const representante = demanda?.aluno_representante_id ? alunos.get(demanda.aluno_representante_id)?.nome : null;
  subtitulo(doc, nomeTurma, `Representante discente: ${representante ?? BRANCO}`);

  if (!demanda) {
    aviso(doc, 'Não há demandas registradas no sistema para esta turma. Preencher, se houver:');
    linhasEscrita(doc, 3);
    return;
  }

  rotulo(doc, 'Síntese diagnóstica');
  if (demanda.sintese_diagnostico) paragrafo(doc, demanda.sintese_diagnostico);
  else linhasEscrita(doc, 2);

  rotulo(doc, 'Pontos positivos');
  if ((demanda.pontos_positivos ?? []).length > 0) marcadores(doc, demanda.pontos_positivos);
  else texto(doc, '—', { cor: COR.suave });

  rotulo(doc, 'Dificuldades apontadas');
  if ((demanda.dificuldades_apontadas ?? []).length > 0) marcadores(doc, demanda.dificuldades_apontadas);
  else texto(doc, '—', { cor: COR.suave });

  rotulo(doc, 'Demandas gerais', { reserva: 80 });
  if ((demanda.demandasGerais ?? []).length > 0) {
    doc.moveDown(0.2);
    tabela(
      doc,
      [
        { titulo: 'Situação', peso: 0.78 },
        { titulo: 'Gravidade', peso: 0.22 }
      ],
      demanda.demandasGerais.map((d) => [
        d.situacao,
        { selo: GRAVIDADES[d.gravidade] ?? d.gravidade, cores: SELOS_GRAVIDADE[d.gravidade] ?? SELOS_RISCO.medio }
      ])
    );
  } else {
    texto(doc, '—', { cor: COR.suave });
  }

  if (demanda.registros_observacoes) {
    rotulo(doc, 'Observações');
    paragrafo(doc, demanda.registros_observacoes);
  }
}

// Assinaturas em duas colunas: linha, nome e função.
function assinaturas(doc, pessoas) {
  const gap = 30;
  const w = (largura(doc) - gap) / 2;
  const h = 58;
  for (let i = 0; i < pessoas.length; i += 2) {
    garantirEspaco(doc, h);
    const y = doc.y;
    pessoas.slice(i, i + 2).forEach((p, j) => {
      const x = x0() + j * (w + gap);
      doc.moveTo(x, y + 30).lineTo(x + w, y + 30).lineWidth(0.8).stroke(COR.texto);
      doc.font(FONTE_NEGRITO).fontSize(9).fillColor(COR.texto);
      doc.text(p.nome ?? `Nome: ${'_'.repeat(32)}`, x, y + 35, { width: w, lineBreak: false });
      doc.font(FONTE).fontSize(8).fillColor(COR.suave);
      doc.text(p.funcao ?? '', x, y + 47, { width: w, lineBreak: false });
    });
    doc.y = y + h;
  }
  doc.x = x0();
}

// Cabeçalho e rodapé em todas as páginas, depois do conteúdo (para saber o total de páginas).
function cabecalhoERodape(doc, { conselho, tipo, dataReuniao, emissao }) {
  const range = doc.bufferedPageRange();
  const total = range.count;
  for (let i = range.start; i < range.start + total; i++) {
    doc.switchToPage(i);
    const margens = { ...doc.page.margins };
    doc.page.margins.top = 0;
    doc.page.margins.bottom = 0;
    const w = largura(doc);
    const direita = x0() + w;

    doc.rect(0, 0, doc.page.width, 6).fill(COR.primaria);
    doc.font(FONTE_NEGRITO).fontSize(8.5).fillColor(COR.primariaEscura);
    doc.text(INSTITUICAO, x0(), 28, { width: w * 0.6, characterSpacing: 0.4, lineBreak: false });
    doc.font(FONTE).fontSize(8).fillColor(COR.suave);
    doc.text('Sistema de Gestão Pedagógica · SIGEP-IFSC', x0(), 41, { width: w * 0.6, lineBreak: false });

    const data = dataReuniao ? `${formatarData(dataReuniao)} · ${formatarHora(dataReuniao)}` : '____/____/______';
    doc.font(FONTE_NEGRITO).fontSize(8.5).fillColor(COR.texto);
    doc.text(`Conselho de Classe ${tipo}`.trim(), x0() + w * 0.5, 28, { width: w * 0.5, align: 'right', lineBreak: false });
    doc.font(FONTE).fontSize(8).fillColor(COR.suave);
    doc.text(`${conselho.nome} · ${data}`, x0() + w * 0.4, 41, { width: w * 0.6, align: 'right', lineBreak: false });
    doc.moveTo(x0(), 62).lineTo(direita, 62).lineWidth(0.75).stroke(COR.borda);

    const yRodape = doc.page.height - 40;
    doc.moveTo(x0(), yRodape - 8).lineTo(direita, yRodape - 8).lineWidth(0.5).stroke(COR.borda);
    doc.font(FONTE).fontSize(7.5).fillColor(COR.suave);
    doc.text(`Emitido pelo SIGEP-IFSC em ${emissao}`, x0(), yRodape, { width: w * 0.7, lineBreak: false });
    doc.font(FONTE_NEGRITO).fontSize(7.5).fillColor(COR.primariaEscura);
    doc.text(`Página ${i + 1 - range.start} de ${total}`, x0() + w * 0.6, yRodape, {
      width: w * 0.4,
      align: 'right',
      lineBreak: false
    });

    doc.page.margins = margens;
  }
}

// Monta a ata em PDF no modelo moderno. Recebe os mesmos dados de gerarAtaPdf (ataPdf.js);
// o chamador faz pipe() e depois doc.end(). Campos que o sistema não guarda saem em branco.
function gerarAtaPdfModerno({
  conselho,
  turmas,
  servidores,
  alunos,
  demandas,
  deliberacoes,
  retificacoes,
  abonos,
  coordenacao,
  matriculados,
  riscosPorTurma
}) {
  const tipo = TIPOS[conselho.tipo] ?? '';
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: MARGEM_SUPERIOR, bottom: MARGEM_INFERIOR, left: MARGEM_LATERAL, right: MARGEM_LATERAL },
    bufferPages: true,
    info: { Title: `Ata do Conselho de Classe ${tipo} - ${conselho.nome}`, Author: 'SIGEP-IFSC' }
  });

  const dataReuniao = conselho.data_realizacao ?? null;
  const partes = dataReuniao ? partesData(dataReuniao) : null;
  const anoReuniao = partes ? partes.ano : new Date().getFullYear();
  const cursos = unicos(coordenacao.map((c) => c.curso));
  const coordenadores = unicos(coordenacao.map((c) => c.coordenador));
  const periodos = unicos(coordenacao.map((c) => c.periodo));
  const registrados = conselho.servidores.length;
  const presentes = conselho.servidores.filter((s) => s.presente === true).length;

  capa(doc, { tipo, conselho, anoReuniao });

  cartoes(doc, [
    { rotulo: 'Data', valor: dataReuniao ? formatarData(dataReuniao) : null },
    { rotulo: 'Horário previsto', valor: dataReuniao ? formatarHora(dataReuniao) : null },
    { rotulo: 'Início / término', valor: null },
    { rotulo: 'Local', valor: null }
  ]);
  cartoes(doc, [
    { rotulo: 'Curso(s)', valor: cursos.length > 0 ? juntar(cursos) : null },
    { rotulo: 'Período letivo', valor: periodos.length > 0 ? juntar(periodos) : null },
    { rotulo: 'Coordenação', valor: coordenadores.length > 0 ? juntar(coordenadores) : null },
    { rotulo: 'Quórum', valor: registrados > 0 ? `${presentes} de ${registrados} membros` : null }
  ]);

  // 1. Abertura e verificação de quórum
  secao(doc, 1, 'Abertura e verificação de quórum');
  const dataExtenso = partes
    ? `Aos ${porExtenso(partes.dia)} dias do mês de ${MESES[partes.mes - 1]} de ${anoPorExtenso(partes.ano)}`
    : `Aos ${'_'.repeat(20)} dias do mês de ${'_'.repeat(20)} de ${'_'.repeat(12)}`;
  paragrafo(
    doc,
    `${dataExtenso}, às ${'_'.repeat(4)} horas, na ${'_'.repeat(30)}, realizou-se o Conselho de Classe ` +
      `${tipo.toLowerCase()} do(s) curso(s) ${cursos.length > 0 ? juntar(cursos) : BRANCO}, referente ao período ` +
      `letivo ${periodos.length > 0 ? juntar(periodos) : BRANCO}, sob a presidência de ${'_'.repeat(30)} e a ` +
      `coordenação de ${coordenadores.length > 0 ? juntar(coordenadores) : BRANCO}, conforme convocação previamente ` +
      'encaminhada aos membros. Estiveram presentes os membros relacionados abaixo, parte integrante desta Ata.',
    { align: 'left' }
  );

  rotulo(doc, 'Pauta');
  [
    'Abertura e verificação de quórum',
    'Análise do desempenho e da frequência das turmas',
    'Demandas gerais por turma',
    'Deliberações e retificações individuais',
    'Encaminhamentos e observações gerais',
    'Encerramento'
  ].forEach((item, i) => {
    garantirEspaco(doc, 16);
    const y = doc.y;
    doc.font(FONTE_NEGRITO).fontSize(9.5).fillColor(COR.primaria).text(String(i + 1).padStart(2, '0'), x0(), y, {
      width: 20,
      lineBreak: false
    });
    doc.font(FONTE).fontSize(10).fillColor(COR.texto).text(item, x0() + 24, y, { width: largura(doc) - 24 });
    doc.y = Math.max(doc.y, y + 15);
  });
  doc.x = x0();

  rotulo(doc, `Participantes${registrados > 0 ? ` · ${presentes} presente(s) de ${registrados}` : ''}`, { reserva: 80 });
  doc.moveDown(0.2);
  const linhasParticipantes = conselho.servidores.map((s) => {
    const usuario = servidores.get(s.usuarioId);
    const presenca =
      s.presente === true
        ? { selo: 'Presente', cores: SELO_PRESENTE }
        : s.presente === false
          ? { selo: 'Ausente', cores: SELO_AUSENTE }
          : '(   ) Presente   (   ) Ausente';
    return [usuario?.nome ?? `Servidor ${s.usuarioId}`, usuario?.cargo ?? '—', presenca];
  });
  if (linhasParticipantes.length === 0) linhasParticipantes.push(['', '', ''], ['', '', '']);
  tabela(
    doc,
    [
      { titulo: 'Nome', peso: 0.42 },
      { titulo: 'Área / cargo', peso: 0.33 },
      { titulo: 'Presença', peso: 0.25 }
    ],
    linhasParticipantes
  );

  // 2. Análise do desempenho e da frequência das turmas
  secao(doc, 2, 'Análise do desempenho e da frequência das turmas');
  if (conselho.turmaIds.length === 0) aviso(doc, 'Nenhuma turma vinculada ao conselho.');
  for (const turmaId of conselho.turmaIds) {
    const riscos = riscosPorTurma.get(turmaId) ?? [];
    const total = matriculados.get(turmaId) ?? 0;
    subtitulo(
      doc,
      turmas.get(turmaId)?.nome ?? `Turma ${turmaId}`,
      `${total} aluno(s) matriculado(s) · ${riscos.length} em atenção ou risco`
    );
    if (riscos.length === 0) {
      aviso(doc, 'Não há alunos em atenção ou risco no painel de risco.');
    } else {
      tabela(
        doc,
        [
          { titulo: 'Discente', peso: 0.3 },
          { titulo: 'Matrícula', peso: 0.16 },
          { titulo: 'Risco', peso: 0.13 },
          { titulo: 'Fatores', peso: 0.41 }
        ],
        riscos.map((r) => [
          r.nome,
          r.matricula,
          { selo: RISCOS[r.risco] ?? r.risco, cores: SELOS_RISCO[r.risco] ?? SELOS_RISCO.medio },
          r.fatores.join('; ')
        ])
      );
    }
    rotulo(doc, 'Considerações do conselho', { reserva: 60 });
    linhasEscrita(doc, 2);
  }

  // 3. Demandas gerais por turma
  secao(doc, 3, 'Demandas gerais por turma');
  const demandaPorTurma = new Map(demandas.map((d) => [d.turma_id, d]));
  if (conselho.turmaIds.length === 0) aviso(doc, 'Nenhuma turma vinculada ao conselho.');
  for (const turmaId of conselho.turmaIds) {
    blocoDemanda(doc, demandaPorTurma.get(turmaId), turmas.get(turmaId)?.nome ?? `Turma ${turmaId}`, alunos);
  }

  // 4. Deliberações e retificações individuais
  secao(doc, 4, 'Deliberações e retificações individuais');
  subtitulo(doc, 'Deliberações por discente');
  if (deliberacoes.length === 0) {
    aviso(doc, 'Não há deliberações registradas no sistema. Preencher, se houver:');
    linhasEscrita(doc, 3);
  } else {
    tabela(
      doc,
      [
        { titulo: 'Discente', peso: 0.3 },
        { titulo: 'Matrícula', peso: 0.16 },
        { titulo: 'Deliberação', peso: 0.54 }
      ],
      deliberacoes.map((d) => {
        const aluno = alunos.get(d.aluno_id);
        return [aluno?.nome ?? `Aluno ${d.aluno_id}`, aluno?.matricula ?? '—', d.alteracoes_realizadas];
      })
    );
  }

  subtitulo(doc, 'Retificações de média');
  if (retificacoes.length === 0) {
    aviso(doc, 'Não houve retificação de média registrada.');
  } else {
    tabela(
      doc,
      [
        { titulo: 'Discente', peso: 0.28 },
        { titulo: 'Matrícula', peso: 0.15 },
        { titulo: 'Disciplina', peso: 0.29 },
        { titulo: 'Original', peso: 0.14, alinhar: 'center' },
        { titulo: 'Retificada', peso: 0.14, alinhar: 'center' }
      ],
      retificacoes.map((r) => [
        r.aluno,
        r.matricula,
        r.disciplina,
        formatarMedia(r.media_original),
        formatarMedia(r.media_retificada)
      ])
    );
  }

  subtitulo(doc, 'Abonos de faltas');
  if (abonos.length === 0) {
    aviso(doc, 'Não houve abono de faltas registrado.');
  } else {
    tabela(
      doc,
      [
        { titulo: 'Discente', peso: 0.24 },
        { titulo: 'Disciplina', peso: 0.22 },
        { titulo: 'Horas', peso: 0.09, alinhar: 'center' },
        { titulo: 'Tipo', peso: 0.15 },
        { titulo: 'Fundamentação', peso: 0.3 }
      ],
      abonos.map((a) => [`${a.aluno} (${a.matricula})`, a.disciplina, `${a.horas}h`, a.tipo, a.fundamentacao || '—'])
    );
  }

  // 5. Encaminhamentos e observações gerais
  secao(doc, 5, 'Encaminhamentos e observações gerais');
  linhasEscrita(doc, 6);

  // 6. Encerramento
  secao(doc, 6, 'Encerramento');
  paragrafo(
    doc,
    `Nada mais havendo a tratar, o Presidente agradeceu a participação de todos e encerrou a reunião às ${'_'.repeat(4)} horas. ` +
      `Para constar, eu, ${'_'.repeat(35)}, lavrei a presente Ata, que será disponibilizada para apreciação e ` +
      'aprovação dos membros presentes na reunião.',
    { align: 'left' }
  );

  // Assinaturas: título junto da primeira linha, para não ficar sozinho no fim da página.
  doc.moveDown(0.8);
  garantirEspaco(doc, 30 + 58);
  rotulo(doc, 'Assinaturas');
  assinaturas(doc, [
    { nome: null, funcao: 'Presidente do Conselho de Classe' },
    { nome: null, funcao: 'Secretário(a)' },
    ...conselho.servidores.map((s) => {
      const usuario = servidores.get(s.usuarioId);
      return { nome: usuario?.nome ?? `Servidor ${s.usuarioId}`, funcao: usuario?.cargo ?? 'Membro do conselho' };
    })
  ]);

  doc.moveDown(0.8);
  garantirEspaco(doc, 34);
  const yAprovacao = doc.y;
  doc.roundedRect(x0(), yAprovacao, largura(doc), 28, 5).fill(COR.primariaClara);
  doc.font(FONTE_NEGRITO).fontSize(9.5).fillColor(COR.primariaEscura);
  doc.text('Ata aprovada em ____ / ____ / ________.', x0() + 14, yAprovacao + 9, { lineBreak: false });
  doc.y = yAprovacao + 28;

  const agora = new Date();
  cabecalhoERodape(doc, { conselho, tipo, dataReuniao, emissao: `${formatarData(agora)} às ${formatarHora(agora)}` });
  return doc;
}

module.exports = gerarAtaPdfModerno;
