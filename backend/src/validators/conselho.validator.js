const { isPresent, isNonEmptyString, isValidDate, isIntegerList, buildValidators } = require('./rules');

const FIELDS = [
  'nome',
  'tipo',
  'status',
  'conselhoOrigemId',
  'dataRealizacao',
  'modalidade',
  'local',
  'linkReuniao',
  'turmaIds',
  'servidores'
];
const TIPOS = [1, 2, 3];
const STATUS = ['agendado', 'em_andamento', 'encerrado'];
const MODALIDADES = ['presencial', 'remoto', 'hibrido'];

const preenchido = (valor) => typeof valor === 'string' && valor.trim().length > 0;

// Só http(s): o link vai para e-mails e para a tela, e outro esquema (javascript:) seria perigoso.
function isLinkValido(valor) {
  if (typeof valor !== 'string' || valor.length > 500) return false;
  try {
    const url = new URL(valor.trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

// Local da reunião: presencial exige o local; remoto exige o link da sala virtual; híbrido, os dois.
function errosDoLocal({ modalidade, local, linkReuniao }) {
  const errors = [];
  if (isPresent(modalidade) && !MODALIDADES.includes(modalidade)) {
    errors.push(`modalidade deve ser um destes valores: ${MODALIDADES.join(', ')}`);
  }
  if (isPresent(local) && (typeof local !== 'string' || local.length > 255)) {
    errors.push('local deve ser um texto de no máximo 255 caracteres');
  }
  if (isPresent(linkReuniao) && linkReuniao !== '' && !isLinkValido(linkReuniao)) {
    errors.push('linkReuniao deve ser um endereço http(s) válido, com no máximo 500 caracteres');
  }
  if ((modalidade === 'presencial' || modalidade === 'hibrido') && !preenchido(local)) {
    errors.push('Informe o local da reunião presencial (ex.: sala, bloco)');
  }
  if ((modalidade === 'remoto' || modalidade === 'hibrido') && !preenchido(linkReuniao)) {
    errors.push('Informe o link da sala virtual da reunião remota');
  }
  return errors;
}

function isServidorList(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (s) =>
        s !== null &&
        typeof s === 'object' &&
        Number.isInteger(s.usuarioId) &&
        (s.presente === undefined || s.presente === null || typeof s.presente === 'boolean')
    )
  );
}

function collectErrors(body, isCreate) {
  const { nome, tipo, status, conselhoOrigemId, dataRealizacao, turmaIds, servidores } = body;
  const errors = [];

  if ((isCreate || nome !== undefined) && !isNonEmptyString(nome, 255)) {
    errors.push('nome é obrigatório e deve ter no máximo 255 caracteres');
  }
  if ((isCreate || tipo !== undefined) && !TIPOS.includes(tipo)) {
    errors.push('tipo é obrigatório e deve ser 1 (intermediário), 2 (final) ou 3 (pré-conselho)');
  }
  if (isPresent(status) && !STATUS.includes(status)) {
    errors.push(`status deve ser um destes valores: ${STATUS.join(', ')}`);
  }
  if (isPresent(conselhoOrigemId) && !Number.isInteger(conselhoOrigemId)) {
    errors.push('conselhoOrigemId deve ser um número inteiro');
  }
  if (isPresent(dataRealizacao) && !isValidDate(dataRealizacao)) {
    errors.push('dataRealizacao deve ser uma data válida (ISO 8601)');
  }
  if (turmaIds !== undefined && !isIntegerList(turmaIds)) {
    errors.push('turmaIds deve ser uma lista de números inteiros');
  }
  if (servidores !== undefined && !isServidorList(servidores)) {
    errors.push('servidores deve ser uma lista de { usuarioId: número, presente?: boolean }');
  }

  errors.push(...errosDoLocal(body));

  return errors;
}

module.exports = buildValidators(collectErrors, FIELDS);
