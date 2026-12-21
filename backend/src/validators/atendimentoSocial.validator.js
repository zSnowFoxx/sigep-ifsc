const { isPresent, isNonEmptyString, buildValidators } = require('./rules');
const { FIELDS, MODALIDADES, MOTIVOS } = require('../models/atendimentoSocial.model');

// Data do atendimento: só a data (AAAA-MM-DD), sem horário, e não no futuro.
function dataValida(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

function hojeLocal() {
  const agora = new Date();
  const local = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function collectErrors(body, isCreate) {
  const errors = [];
  const exige = (campo) => isCreate || body[campo] !== undefined;

  if (exige('alunoId') && !Number.isInteger(body.alunoId)) {
    errors.push('alunoId é obrigatório e deve ser um número inteiro');
  }
  if (exige('dataAtendimento')) {
    if (!dataValida(body.dataAtendimento)) {
      errors.push('dataAtendimento é obrigatória e deve estar no formato AAAA-MM-DD');
    } else if (body.dataAtendimento > hojeLocal()) {
      errors.push('dataAtendimento não pode ser uma data futura');
    }
  }
  if (exige('modalidade') && !MODALIDADES.includes(body.modalidade)) {
    errors.push(`modalidade é obrigatória e deve ser uma destas: ${MODALIDADES.join(', ')}`);
  }
  if (exige('motivo') && !MOTIVOS.includes(body.motivo)) {
    errors.push('motivo é obrigatório e deve ser uma das opções do formulário');
  }
  // Na edição, trocar para "Outros" sem o texto vale se já houver um gravado (ver o controller).
  const exigeOutro = body.motivo === 'Outros' && (isCreate || body.motivoOutro !== undefined);
  if (exigeOutro && !isNonEmptyString(body.motivoOutro, 255)) {
    errors.push('motivoOutro é obrigatório quando o motivo é "Outros" (até 255 caracteres)');
  } else if (isPresent(body.motivoOutro) && (typeof body.motivoOutro !== 'string' || body.motivoOutro.length > 255)) {
    errors.push('motivoOutro deve ser um texto de até 255 caracteres');
  }
  if (exige('descricao') && !isNonEmptyString(body.descricao, 65535)) {
    errors.push('descricao (descrição da demanda) é obrigatória');
  }
  if (isPresent(body.duvidas) && (typeof body.duvidas !== 'string' || body.duvidas.length > 65535)) {
    errors.push('duvidas deve ser um texto');
  }

  return errors;
}

module.exports = buildValidators(collectErrors, FIELDS);
