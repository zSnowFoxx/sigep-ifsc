const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

let enviados;

beforeEach(() => {
  enviados = [];
  process.env.SMTP_FROM = 'SIGEP-IFSC <sigep@ifsc.edu.br>';
  process.env.ATA_CAMPUS = 'Florianópolis';
  process.env.APP_URL = 'https://sigep.ifsc.edu.br/';
});

const CONTATOS = {
  1: { id: 1, nome: 'Ana Paula Souza', email: 'ana@ifsc.edu.br' },
  2: { id: 2, nome: 'Bruno Lima', email: 'bruno@ifsc.edu.br' },
  3: { id: 3, nome: 'Carla Sem Email', email: null },
  9: { id: 9, nome: 'Coordenadora Maria', email: 'maria@ifsc.edu.br' }
};

stub('models/convocacao.model.js', {
  findContatos: async (ids) => ids.map((id) => CONTATOS[id]).filter(Boolean),
  findTurmas: async () => [
    { id: 10, nome: 'INFO-1A', curso: 'Técnico em Informática' },
    { id: 11, nome: 'INFO-1B', curso: 'Técnico em Informática' }
  ],
  findNomeUsuario: async (id) => CONTATOS[id]?.nome ?? null
});

stub('utils/email.js', {
  enviarEmail: async (email) => {
    enviados.push(email);
    return 'enviado';
  }
});

const { montarEmailConvocacao, dataPorExtenso } = require('../src/utils/emailConvocacao');
const { enviarConvocacoes, enviarConvocacoesDaAlteracao } = require('../src/utils/convocacao');

// 18/12/2026 14:00 em Brasília (UTC-3) = 17:00 UTC.
const DATA = '2026-12-18T17:00:00.000Z';

const conselho = (extra = {}) => ({
  id: 7,
  nome: 'Conselho 2026.2 - Informática',
  tipo: 1,
  status: 'agendado',
  data_realizacao: DATA,
  turmaIds: [10, 11],
  servidores: [{ usuarioId: 1 }, { usuarioId: 2 }, { usuarioId: 3 }],
  ...extra
});

test('data por extenso sai no fuso de Brasília', () => {
  assert.equal(dataPorExtenso(DATA), 'sexta-feira, 18 de dezembro de 2026');
});

test('e-mail de convocação traz data, horário, turmas, local, autor e link', () => {
  const email = montarEmailConvocacao({
    conselho: conselho(),
    destinatario: CONTATOS[1],
    turmas: [{ nome: 'INFO-1A', curso: 'Técnico em Informática' }],
    convocadoPor: 'Coordenadora Maria',
    totalConvocados: 3,
    campus: 'Florianópolis',
    appUrl: 'https://sigep.ifsc.edu.br/',
    remetente: 'SIGEP-IFSC <sigep@ifsc.edu.br>'
  });

  assert.equal(email.assunto, 'Convocação: Conselho de Classe Intermediário · Conselho 2026.2 - Informática · 18/12/2026 às 14:00');
  for (const trecho of [
    'Prezado(a) <strong>Ana</strong>',
    'sexta-feira, 18 de dezembro de 2026',
    '<strong>14:00</strong>',
    'INFO-1A',
    'Técnico em Informática',
    'IFSC – Câmpus Florianópolis',
    'Coordenadora Maria',
    '3 servidor(es) convocado(s)',
    'href="https://sigep.ifsc.edu.br"'
  ]) {
    assert.ok(email.html.includes(trecho), `HTML sem: ${trecho}`);
  }
  assert.ok(email.texto.includes('Data: sexta-feira, 18 de dezembro de 2026, às 14:00 (horário de Brasília)'));
  assert.doesNotMatch(email.texto, /<[a-z]/);

  const ics = email.icalEvent.content;
  assert.equal(email.icalEvent.method, 'REQUEST');
  assert.match(ics, /DTSTART:20261218T170000Z/);
  assert.match(ics, /DTEND:20261218T190000Z/);
  assert.match(ics, /UID:conselho-7@sigep-ifsc/);
  assert.match(ics, /ORGANIZER;CN=SIGEP-IFSC:mailto:sigep@ifsc.edu.br/);
  assert.match(ics, /mailto:ana@ifsc.edu.br/);
  assert.ok(ics.split('\r\n').every((linha) => Buffer.byteLength(linha) <= 75), 'linhas do .ics acima de 75 octetos');
});

test('conteúdo vindo do cadastro é escapado no HTML', () => {
  const email = montarEmailConvocacao({
    conselho: conselho({ nome: '<script>alert(1)</script>' }),
    destinatario: CONTATOS[1]
  });
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));
});

test('conselho já em andamento: sem data e sem convite de calendário', () => {
  const email = montarEmailConvocacao({
    conselho: conselho({ status: 'em_andamento', data_realizacao: null }),
    destinatario: CONTATOS[1],
    variante: 'andamento'
  });
  assert.ok(email.html.includes('Reunião em andamento'));
  assert.equal(email.icalEvent, undefined);
  assert.equal(email.assunto, 'Convocação: Conselho de Classe Intermediário · Conselho 2026.2 - Informática');
});

test('reagendamento mostra a data anterior riscada', () => {
  const email = montarEmailConvocacao({
    conselho: conselho(),
    destinatario: CONTATOS[1],
    variante: 'reagendamento',
    dataAnterior: '2026-12-15T13:30:00.000Z'
  });
  assert.ok(email.assunto.startsWith('Nova data:'));
  assert.ok(email.html.includes('DATA ALTERADA'));
  assert.ok(email.html.includes('15/12/2026 às 10:30'));
});

test('envia um e-mail por convocado com e-mail e conta quem não tem', async () => {
  const resumo = await enviarConvocacoes(conselho(), { autorId: 9 });
  assert.deepEqual(resumo, { enviados: 2, semEmail: 1, falhas: 0 });
  assert.deepEqual(enviados.map((e) => e.para).sort(), ['ana@ifsc.edu.br', 'bruno@ifsc.edu.br']);
  assert.ok(enviados.every((e) => e.html.includes('Coordenadora Maria') && e.icalEvent));
});

test('alteração: convoca só quem entrou; com nova data, avisa os demais', async () => {
  const anterior = conselho({ servidores: [{ usuarioId: 1 }] });

  await enviarConvocacoesDaAlteracao(anterior, conselho({ servidores: [{ usuarioId: 1 }, { usuarioId: 2 }] }));
  assert.deepEqual(enviados.map((e) => e.para), ['bruno@ifsc.edu.br']);
  assert.ok(enviados[0].assunto.startsWith('Convocação:'));

  enviados = [];
  await enviarConvocacoesDaAlteracao(anterior, conselho({ servidores: [{ usuarioId: 1 }], data_realizacao: '2026-12-20T17:00:00.000Z' }));
  assert.deepEqual(enviados.map((e) => e.para), ['ana@ifsc.edu.br']);
  assert.ok(enviados[0].assunto.startsWith('Nova data:'));

  enviados = [];
  // Só presença marcada (mesmos convocados, mesma data): nenhum e-mail.
  await enviarConvocacoesDaAlteracao(anterior, conselho({ servidores: [{ usuarioId: 1, presente: true }] }));
  assert.equal(enviados.length, 0);
});

test('reunião híbrida: local, sala virtual e botão de entrar na sala', () => {
  const email = montarEmailConvocacao({
    conselho: conselho({ modalidade: 'hibrido', local: 'Sala 203 - Bloco B', link_reuniao: 'https://meet.google.com/abc-defg-hij' }),
    destinatario: CONTATOS[1],
    campus: 'Florianópolis',
    appUrl: 'https://sigep.ifsc.edu.br',
    remetente: 'SIGEP-IFSC <sigep@ifsc.edu.br>'
  });
  assert.ok(email.html.includes('Híbrida (presencial e sala virtual)'));
  assert.ok(email.html.includes('Sala 203 - Bloco B · IFSC – Câmpus Florianópolis'));
  assert.ok(email.html.includes('href="https://meet.google.com/abc-defg-hij"'));
  assert.ok(email.html.includes('Entrar na sala virtual'));
  assert.ok(email.texto.includes('Sala virtual: https://meet.google.com/abc-defg-hij'));
  assert.match(email.icalEvent.content, /LOCATION:Sala 203 - Bloco B · IFSC – Câmpus Florianópolis/);
  assert.match(email.icalEvent.content, /URL:https:\/\/meet\.google\.com\/abc-defg-hij/);
});

test('reunião remota: o local no calendário é o link e a sala física não aparece', () => {
  const email = montarEmailConvocacao({
    conselho: conselho({ modalidade: 'remoto', local: 'Sala esquecida', link_reuniao: 'https://teams.microsoft.com/l/x' }),
    destinatario: CONTATOS[1],
    campus: 'Florianópolis'
  });
  assert.ok(!email.html.includes('Sala esquecida'));
  assert.match(email.icalEvent.content, /LOCATION:https:\/\/teams\.microsoft\.com\/l\/x/);
});

test('alteração só do local avisa os convocados com "Local alterado"', async () => {
  const anterior = conselho({ servidores: [{ usuarioId: 1 }], modalidade: 'presencial', local: 'Sala 1' });
  await enviarConvocacoesDaAlteracao(anterior, { ...anterior, modalidade: 'remoto', local: null, link_reuniao: 'https://meet.google.com/x' });
  assert.deepEqual(enviados.map((e) => e.para), ['ana@ifsc.edu.br']);
  assert.ok(enviados[0].assunto.startsWith('Local alterado:'));
  assert.ok(enviados[0].html.includes('LOCAL ALTERADO'));
});
