const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

stub('config/database.js', { query: async () => [[]] });
stub('models/conselhoDemanda.model.js', {});
stub('models/deliberacao.model.js', {});
stub('models/dashboard.model.js', {});
stub('models/ataAssinatura.model.js', {});

const { serializarSnapshot, hidratarSnapshot } = require('../src/models/ata.model');

test('serializarSnapshot e hidratarSnapshot preservam Maps, dados e removem assinaturas do JSON', () => {
  const original = {
    conselho: {
      id: 5,
      nome: 'Conselho Intermediário',
      tipo: 1,
      status: 'encerrado',
      turmaIds: [1],
      servidores: [{ usuarioId: 10, presente: true }],
      assinaturas: [{ usuarioId: 10, codigoVerificacao: 'ABCD-1234-EF56' }]
    },
    registro: { inicio: '2026-06-15T14:00:00.000Z', encerramento: '2026-06-15T15:00:00.000Z', responsavel: { id: 10, nome: 'Ana' } },
    encaminhamentos: [{ titulo: 'Apoio', prazo: new Date(2026, 5, 20) }],
    numeroAta: 3,
    campus: 'São José',
    turmas: new Map([[1, { id: 1, nome: 'TDS 2026.1' }]]),
    servidores: new Map([[10, { id: 10, siape: '1001', nome: 'Ana', cargo: 'Professor' }]]),
    alunos: new Map([[100, { id: 100, nome: 'João', matricula: '2026001' }]]),
    demandas: [],
    deliberacoes: [],
    retificacoes: [],
    abonos: [],
    coordenacao: [{ turma_id: 1, curso: 'TDS', coordenador_id: 20, coordenador: 'Carlos', periodo: '2026.1' }],
    matriculados: new Map([[1, 30]]),
    riscosPorTurma: new Map([[1, [{ matricula: '2026001', risco: 'alto', fatores: ['Faltas'] }]]])
  };

  const json = JSON.stringify(serializarSnapshot(original));
  const hidratado = hidratarSnapshot({
    dados_snapshot: json,
    hash_sha256: 'b'.repeat(64),
    gerada_em: '2026-06-15T15:00:00.000Z'
  });

  assert.equal(hidratado.conselho.assinaturas, undefined);
  assert.equal(hidratado.encaminhamentos[0].prazo, '2026-06-20');
  assert.equal(hidratado.turmas.get(1).nome, 'TDS 2026.1');
  assert.equal(hidratado.servidores.get(10).siape, '1001');
  assert.equal(hidratado.alunos.get(100).matricula, '2026001');
  assert.equal(hidratado.matriculados.get(1), 30);
  assert.equal(hidratado.riscosPorTurma.get(1).length, 1);
  assert.equal(hidratado.hashDocumento, 'b'.repeat(64));
});
