const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

stub('config/database.js', { query: async () => [[]] });
const { resumirLinhas } = require('../src/models/dashboard.model');

test('estatísticas: classifica cada matrícula, conta faixas e separa quem não tem nota', () => {
  const { resumo, risco, faixasMedia, faixasInfrequencia } = resumirLinhas([
    { alunoId: 1, media: 8.5, infrequencia: 3 }, // baixo
    { alunoId: 2, media: 5.5, infrequencia: 10 }, // médio (média)
    { alunoId: 3, media: 7, infrequencia: 22 }, // alto (infrequência)
    { alunoId: 4, media: 3.5, infrequencia: 25 }, // crítico
    { alunoId: 4, media: null, infrequencia: null } // mesmo aluno em outra turma, sem nota
  ]);

  assert.equal(resumo.alunos, 4);
  assert.equal(resumo.matriculas, 5);
  assert.equal(resumo.semNotas, 1);
  assert.equal(resumo.emRisco, 3);
  assert.equal(resumo.mediaGeral, 6.1);
  assert.equal(resumo.aprovacaoParcial, 50);
  assert.equal(resumo.acimaLimiteFaltas, 50);
  assert.deepEqual(
    risco.map((r) => [r.nivel, r.alunos]),
    [['baixo', 1], ['medio', 1], ['alto', 1], ['critico', 1], ['sem_dados', 1]]
  );
  assert.deepEqual(faixasMedia.map((f) => f.alunos), [0, 1, 1, 1, 1]);
  assert.deepEqual(faixasInfrequencia.map((f) => f.alunos), [1, 0, 1, 0, 2]);
});

test('estatísticas: média 10 e infrequência 0 entram nas faixas das pontas', () => {
  const { faixasMedia, faixasInfrequencia } = resumirLinhas([{ alunoId: 1, media: 10, infrequencia: 0 }]);
  assert.equal(faixasMedia.at(-1).alunos, 1);
  assert.equal(faixasInfrequencia[0].alunos, 1);
});

test('estatísticas: classifica pelo valor exato (média 5,97 é risco, embora exibida como 6,0)', () => {
  const { classificadas, resumo } = resumirLinhas([{ alunoId: 1, media: 5.97, infrequencia: 15.04 }]);
  assert.equal(classificadas[0].media, 6);
  assert.equal(classificadas[0].infrequencia, 15);
  assert.equal(classificadas[0].risco, 'medio');
  assert.equal(resumo.emRisco, 1);
});
