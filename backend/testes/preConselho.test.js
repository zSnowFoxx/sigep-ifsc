const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stub } = require('./helpers');

stub('config/database.js', { query: async () => [[]] });

const {
  agregarRespostas,
  montarTextoDemandasDoResumo,
  mesclarBlocoPreConselho,
  mesclarItensPreConselho,
  MARCADOR_SINTESE_INI,
  MARCADOR_SINTESE_FIM
} = require('../src/models/preConselho.model');
const preConselhoController = require('../src/controllers/preConselho.controller');
const gerarPreConselhoPdf = require('../src/utils/preConselhoPdf');

function chamar(handler, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve({ err: null, res: this });
        return this;
      }
    };
    handler(req, res, (err) => resolve({ err, res }));
  });
}

test('agregarRespostas calcula percentuais e reúne relatos anônimos sem perder dados', () => {
  const resumo = agregarRespostas([
    {
      ano_ingresso: '2025',
      fase_atual: '2ª Fase',
      dificuldade_ir_aulas: 'Sim, poucas vezes',
      dificuldades_semestre: JSON.stringify(['Não tenho tempo para estudar', 'As disciplinas são difíceis ou exigem mais tempo de estudo']),
      dificuldades_outro: 'Horário do ônibus',
      dedicacao: 'Dedicado(a) - participo regularmente e entrego a maioria das atividades',
      resolucao_duvidas: JSON.stringify(['Pergunto ao professor em sala de aula']),
      resolucao_duvidas_outro: 'Grupo de estudos aos sábados',
      avaliacoes_refletem: 'Sim, totalmente - consegui compreender bem os conteúdos e expressar meu aprendizado nas avaliações',
      fatores_positivos: JSON.stringify(['Atuação dos professores - aulas com explicações claras']),
      destaque_positivo: 'Projeto de robótica foi excelente',
      participacao_turma: 'Minha turma faz perguntas e participa ativamente',
      infraestrutura_nota: 'Boa - de modo geral os espaços são satisfatórios',
      infraestrutura_detalhes: 'Ar-condicionado do Lab 3 precisa de manutenção',
      atendimento_nota: 'Excelente - sou bem atendido(a)',
      atendimento_detalhes: null,
      observacoes_finais: 'Mais horários de monitoria'
    },
    {
      ano_ingresso: '2026',
      fase_atual: '2ª Fase',
      dificuldade_ir_aulas: 'Não',
      dificuldades_semestre: JSON.stringify(['Não tenho tempo para estudar']),
      dificuldades_outro: null,
      dedicacao: 'Dedicado(a) - participo regularmente e entrego a maioria das atividades',
      resolucao_duvidas: JSON.stringify(['Converso com colegas']),
      resolucao_duvidas_outro: null,
      avaliacoes_refletem: 'Sim, mas parcialmente',
      fatores_positivos: JSON.stringify(['Atuação dos professores - aulas com explicações claras']),
      destaque_positivo: null,
      participacao_turma: 'Minha turma faz perguntas e participa ativamente',
      infraestrutura_nota: 'Excelente',
      infraestrutura_detalhes: null,
      atendimento_nota: 'Bom',
      atendimento_detalhes: 'Demorou para responder e-mail',
      observacoes_finais: null
    }
  ]);

  assert.equal(resumo.totalRespostas, 2);
  assert.equal(resumo.anoIngresso.length, 2);
  assert.equal(resumo.faseAtual[0].opcao, '2ª Fase');
  assert.equal(resumo.dificuldadesSemestre[0].opcao, 'Não tenho tempo para estudar');
  assert.equal(resumo.dificuldadesSemestre[0].percentual, 100);
  assert.deepEqual(resumo.relatos.destaquesPositivos, ['Projeto de robótica foi excelente']);
  assert.deepEqual(resumo.relatos.duvidasOutros, ['Grupo de estudos aos sábados']);
  assert.deepEqual(resumo.relatos.infraestruturaDetalhes, ['Ar-condicionado do Lab 3 precisa de manutenção']);
  assert.deepEqual(resumo.relatos.atendimentoDetalhes, ['Demorou para responder e-mail']);

  const demandas = montarTextoDemandasDoResumo(resumo);
  assert.match(demandas.sinteseDiagnostico, /2 estudante\(s\) responderam/);
  assert.match(demandas.sinteseDiagnostico, /Ano de ingresso: 2025: 1 \(50%\) \| 2026: 1 \(50%\)/);
  assert.match(demandas.sinteseDiagnostico, /Fase atual: 2ª Fase: 2 \(100%\)/);
  assert.match(demandas.sinteseDiagnostico, /Como costuma resolver dúvidas:.*Converso com colegas.*Pergunto ao professor/);
  assert.match(demandas.sinteseDiagnostico, /Sim, poucas vezes: 1 \(50%\)/);
  assert.match(demandas.sinteseDiagnostico, /Não: 1 \(50%\)/);
  assert.match(demandas.registrosObservacoes, /Grupo de estudos aos sábados/);
  assert.equal(demandas.pontosPositivos.length, 1);
  assert.equal(demandas.dificuldadesApontadas.length, 2);
  assert.equal(demandas.demandasGerais.length, 2);
  assert.match(demandas.demandasGerais[0].situacao, /Infraestrutura/);
  assert.match(demandas.demandasGerais[1].situacao, /Atendimento/);
});

test('enviarRespostaPublica valida campos obrigatórios e retorna 400 quando incompleto', async () => {
  const { err } = await chamar(preConselhoController.enviarRespostaPublica, {
    params: { token: 'abc' },
    body: { turmaId: 1 }
  });
  assert.equal(err?.statusCode, 400);
});

test('gerarPreConselhoPdf produz um documento PDF válido com dados consolidados', async () => {
  const resumoGeral = agregarRespostas([
    {
      ano_ingresso: '2026',
      fase_atual: '1ª Fase',
      dificuldade_ir_aulas: 'Não',
      dificuldades_semestre: JSON.stringify(['Não tenho tempo para estudar']),
      dificuldades_outro: 'Trabalho noturno',
      dedicacao: 'Dedicado(a) - participo regularmente',
      resolucao_duvidas: JSON.stringify(['Pergunto ao professor em sala de aula']),
      resolucao_duvidas_outro: 'Monitoria',
      avaliacoes_refletem: 'Sim, totalmente',
      fatores_positivos: JSON.stringify(['Atuação dos professores']),
      destaque_positivo: 'Aulas práticas no laboratório',
      participacao_turma: 'Participa ativamente',
      infraestrutura_nota: 'Boa',
      infraestrutura_detalhes: 'Projetor precisa ajuste',
      atendimento_nota: 'Excelente',
      atendimento_detalhes: 'Atendimento rápido',
      observacoes_finais: 'Ótimo semestre'
    }
  ]);

  const doc = gerarPreConselhoPdf({
    conselho: { id: 9, nome: 'Pré-Conselho — CC 1ª Fase', status: 'encerrado' },
    resumo: {
      geral: resumoGeral,
      porTurma: [
        {
          turmaId: 1,
          turmaNome: 'CC - 1ª Fase',
          cursoNome: 'Ciência da Computação',
          fase: '1ª Fase',
          resumo: resumoGeral
        }
      ]
    }
  });

  const totalPaginas = doc.bufferedPageRange().count;
  assert.equal(totalPaginas, 2, 'O rodapé não deve criar páginas extras em branco');

  const chunks = [];
  await new Promise((resolve, reject) => {
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', resolve);
    doc.on('error', reject);
    doc.end();
  });

  const buffer = Buffer.concat(chunks);
  assert.equal(buffer.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.ok(buffer.length > 2000);
});

test('mesclarBlocoPreConselho e mesclarItensPreConselho atualizam sem duplicar em retransferências', () => {
  const primeira = mesclarBlocoPreConselho(
    'Anotação manual do coordenador',
    'Resumo v1 (1 estudante)',
    MARCADOR_SINTESE_INI,
    MARCADOR_SINTESE_FIM
  );
  const segunda = mesclarBlocoPreConselho(
    primeira,
    'Resumo v2 (5 estudantes)',
    MARCADOR_SINTESE_INI,
    MARCADOR_SINTESE_FIM
  );

  assert.match(segunda, /Anotação manual do coordenador/);
  assert.match(segunda, /Resumo v2 \(5 estudantes\)/);
  assert.doesNotMatch(segunda, /Resumo v1/);

  const itens = mesclarItensPreConselho(
    ['Item manual da turma', 'Fator A (1 — 100%)'],
    ['Fator A (4 — 80%)', 'Fator B (2 — 40%)']
  );
  assert.deepEqual(itens, ['Item manual da turma', 'Fator A (4 — 80%)', 'Fator B (2 — 40%)']);
});
