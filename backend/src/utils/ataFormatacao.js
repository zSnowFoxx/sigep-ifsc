// Constantes e formatação da ata (ataPdfModerno.js) e do e-mail de convocação (emailConvocacao.js).

const INSTITUICAO = 'INSTITUTO FEDERAL DE SANTA CATARINA';
const TIPOS = { 1: 'Intermediário', 2: 'Final', 3: 'Pré-Conselho' };
const GRAVIDADES = { 'nao-urgente': 'não urgente', urgente: 'urgente', critica: 'crítica' };
const RISCOS = { baixo: 'baixo', medio: 'médio', alto: 'alto', critico: 'crítico' };
const FUSO = 'America/Sao_Paulo';

// Partes de data e hora no fuso de Brasília.
function partesData(valor) {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23'
  }).formatToParts(new Date(valor));
  const pegar = (tipo) => Number(partes.find((p) => p.type === tipo).value);
  return { dia: pegar('day'), mes: pegar('month'), ano: pegar('year'), hora: pegar('hour'), minuto: pegar('minute') };
}

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
];

const UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
  'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];

// Número por extenso até 99 ("vinte e três"); usado no dia e no ano da ata.
function porExtenso(n) {
  if (n < 20) return UNIDADES[n];
  const dezena = DEZENAS[Math.floor(n / 10)];
  const unidade = n % 10;
  return unidade === 0 ? dezena : `${dezena} e ${UNIDADES[unidade]}`;
}

// Anos fora de 2000–2099 saem em algarismos, para não virar "undefined" no texto.
const anoPorExtenso = (ano) => {
  if (ano < 2000 || ano > 2099) return String(ano);
  const resto = ano - 2000;
  return resto === 0 ? 'dois mil' : `dois mil e ${porExtenso(resto)}`;
};

const formatarData = (valor) => {
  if (!valor) return null;
  const { dia, mes, ano } = partesData(valor);
  return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
};

const formatarHora = (valor) => {
  const { hora, minuto } = partesData(valor);
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;
};

// Trecho da ata sobre onde a reunião aconteceu (o link da sala virtual não entra na ata).
// Conselhos anteriores ao cadastro do local devolvem null.
function localDaReuniao(conselho) {
  const local = conselho?.local?.trim();
  switch (conselho?.modalidade) {
    case 'presencial':
      return local ? `tendo como local ${local}` : null;
    case 'remoto':
      return 'em reunião por sala virtual';
    case 'hibrido':
      return local ? `tendo como local ${local}, com participação também por sala virtual` : 'com participação por sala virtual';
    default:
      return null;
  }
}

const formatarMedia = (valor) => (valor === null || valor === undefined ? '—' : Number(valor).toFixed(1).replace('.', ','));

const unicos = (valores) => [...new Set(valores.filter(Boolean))];

const juntar = (valores) => {
  if (valores.length <= 1) return valores.join('');
  return `${valores.slice(0, -1).join(', ')} e ${valores[valores.length - 1]}`;
};

module.exports = {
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
  localDaReuniao,
  unicos,
  juntar
};
