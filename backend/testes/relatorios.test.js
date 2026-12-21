const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const zlib = require('node:zlib');
const { stub } = require('./helpers');

let permissoes = [];
const logs = [];
stub('models/rbac.model.js', { findPermissoesDoUsuario: async () => permissoes });
stub('utils/auditoria.js', { registrarLog: async (req, log) => logs.push(log), semDadosSigilosos: (x) => x });
stub('models/relatorio.model.js', {
  alunosPorId: async () => new Map([[1, { id: 1, nome: 'Aluno Um', matricula: '2026001' }]]),
  usuariosPorId: async () => new Map([[7, { id: 7, nome: 'Servidora Sete' }]]),
  turmasPorId: async () => new Map([[3, { id: 3, nome: 'TDS 1', fase: 1, curso: 'TDS', periodo: '2026.1' }]])
});
stub('models/dashboard.model.js', {
  getStats: async () => ({ totalTurmas: 1, totalAlunos: 10, atencaoPedagogica: 2, percentualAtencao: '20.0', encaminhamentosAtivos: 1 }),
  getEstatisticas: async () => ({
    resumo: { mediaGeral: 6.5, infrequenciaMedia: 8, aprovacaoParcial: 70, acimaLimiteFaltas: 10 },
    risco: [{ nivel: 'baixo', alunos: 8 }, { nivel: 'alto', alunos: 2 }, { nivel: 'sem_dados', alunos: 0 }],
    turmas: [{ turma: 'TDS 1', curso: 'TDS', periodo: '2026.1', alunos: 10, emRisco: 2, percentualRisco: 20, media: 6.5, infrequencia: 8 }],
    disciplinas: [{ disciplina: 'Algoritmos', alunos: 10, media: 6, abaixoDeSeis: 3, percentualAbaixo: 30 }]
  }),
  findRiskStudents: async () => [{ id: 1, nome: 'Aluno Um', matricula: '2026001', turma: 'TDS 1', media: 4.5, infrequencia: 22, risco: 'critico' }]
});
stub('models/conselho.model.js', {
  findAll: async () => [{ id: 9, nome: 'Conselho TDS', tipo: 1, status: 'encerrado', data_realizacao: new Date(), modalidade: 'presencial', local: 'Sala 3', turmaIds: [3] }],
  findVinculados: async () => []
});
stub('models/encaminhamento.model.js', {
  findAll: async () => [{ id: 4, aluno_id: 1, turma_id: 3, titulo: 'Reforço', categoria: 'Pedagógico', status: 'pendente', urgente: true, prazo: '2026-01-10', data_criacao: new Date(), servidor_responsavel_id: 7, descricao_inicial: 'DESCRICAO-ENCAMINHAMENTO' }],
  findEnvolvidos: async () => [],
  findById: async (id) => (Number(id) === 4 ? { id: 4, aluno_id: 1, turma_id: 3, titulo: 'Reforço', categoria: 'Pedagógico', status: 'pendente', urgente: true, prazo: '2026-01-10', data_criacao: new Date(), servidor_responsavel_id: 7, descricao_inicial: 'DESCRICAO-ENCAMINHAMENTO' } : null),
  usuarioEnvolvido: async () => false
});
stub('models/acompanhamento.model.js', {
  findAllByEncaminhamentos: async () => [{ id: 1, encaminhamento_id: 4, autor_id: 7, tipo: 'relato', relato: 'HISTORICO-ENCAMINHAMENTO', data_registro: new Date() }]
});
stub('models/atendimento.model.js', {
  findAll: async () => [{ id: 5, aluno_id: 1, turma_id: 3, servidor_id: 7, data_atendimento: new Date(), motivo: 'Saúde', forma_contato: 'Presencial', relato: 'RELATO-SIGILOSO' }]
});
const social = [
  { id: 2, aluno_id: 1, aluno_nome: 'Aluno Um', aluno_matricula: '2026001', curso_nome: 'TDS', turma_fase: 1, turma_nome: 'TDS 1', data_atendimento: '2026-04-02', modalidade: 'online', motivo: 'Outros', motivo_outro: 'Moradia', descricao: 'DESCRICAO-SOCIAL', duvidas: 'DUVIDA-SOCIAL', servidor_nome: 'Servidora Sete' }
];
stub('models/atendimentoSocial.model.js', { findAll: async ({ alunoId } = {}) => (alunoId === 99 ? [] : social) });
stub('models/logAuditoria.model.js', {
  findAll: async () => ({ itens: [{ id_log: 1, usuario_id: 7, usuario_nome: 'Servidora Sete', usuario_siape: '123', acao: 'UPDATE', tabela_afetada: 'alunos', registro_id: '1', data_hora: new Date(), endereco_ip: '127.0.0.1' }], total: 1 }),
  findOpcoes: async () => ({}),
  findById: async () => null
});

const controller = require('../src/controllers/relatorio.controller');

// Executa o handler e devolve { status, cabecalhos, texto } com o texto das páginas descomprimido.
function gerar(handler, query = {}, params = {}) {
  return new Promise((resolve, reject) => {
    const res = new PassThrough();
    const cabecalhos = {};
    res.setHeader = (k, v) => (cabecalhos[k] = v);
    const partes = [];
    res.on('data', (c) => partes.push(c));
    res.on('end', () => {
      const pdf = Buffer.concat(partes);
      // Texto das páginas (fluxos FlateDecode) para procurar conteúdo; o pdfkit grava em hexadecimal.
      const fluxos = [...pdf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)]
        .map((m) => {
          try {
            return zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
          } catch {
            return '';
          }
        })
        .join('\n');
      const hex = [...fluxos.matchAll(/<([0-9a-fA-F]+)>/g)].map((m) => Buffer.from(m[1], 'hex').toString('latin1')).join('');
      resolve({ cabecalhos, pdf, texto: hex });
    });
    handler({ query, params, user: { id: 7 }, filtros: {}, headers: {} }, res, (erro) => (erro ? resolve({ erro }) : reject(new Error('next sem erro'))));
  });
}

const valido = (r) => {
  assert.equal(r.cabecalhos['Content-Type'], 'application/pdf');
  assert.equal(r.pdf.subarray(0, 4).toString(), '%PDF');
  assert.ok(r.pdf.toString('latin1').trimEnd().endsWith('%%EOF'));
};

test('os seis relatórios saem como PDF válido e registram a emissão no log', async () => {
  permissoes = ['alunos.ver_todos', 'conselhos.ver_todos', 'encaminhamentos.ver_todos'];
  for (const [nome, handler] of Object.entries(controller)) {
    const r = await gerar(handler, {}, { id: '4' });
    assert.ok(!r.erro, `${nome}: ${r.erro?.message}`);
    valido(r);
  }
  assert.deepEqual(new Set(logs.map((l) => l.acao)), new Set(['RELATORIO']));
  assert.equal(logs.length, Object.keys(controller).length);
});

test('relatório do NAE não imprime o relato', async () => {
  const r = await gerar(controller.atendimentos);
  assert.ok(r.texto.includes('Aluno Um'));
  assert.ok(!r.texto.includes('RELATO-SIGILOSO'));
});

test('Atendimento Social: a lista geral não imprime descrição nem dúvidas; o histórico do aluno, sim', async () => {
  const geral = await gerar(controller.atendimentosSociais);
  assert.ok(!geral.texto.includes('DESCRICAO-SOCIAL'));
  assert.ok(!geral.texto.includes('DUVIDA-SOCIAL'));

  const historico = await gerar(controller.atendimentosSociais, { alunoId: '1' });
  valido(historico);
  assert.ok(historico.texto.includes('DESCRICAO-SOCIAL'));

  assert.equal((await gerar(controller.atendimentosSociais, { alunoId: '99' })).erro.statusCode, 404);
  assert.equal((await gerar(controller.atendimentosSociais, { alunoId: 'x' })).erro.statusCode, 400);
});

test('sem "ver todos", conselhos e encaminhamentos usam só os vinculados', async () => {
  permissoes = [];
  const c = await gerar(controller.conselhos);
  assert.ok(!c.texto.includes('Conselho TDS'));
  const e = await gerar(controller.encaminhamentos);
  assert.ok(!e.texto.includes('Reforço'));
});

test('histórico do aluno no NAE sai com o relato; aluno sem atendimento responde 404', async () => {
  permissoes = ['atendimentos.ver'];
  const r = await gerar(controller.atendimentos, { alunoId: '1' });
  valido(r);
  assert.ok(r.texto.includes('RELATO-SIGILOSO'));
  assert.equal((await gerar(controller.atendimentos, { alunoId: '2' })).erro.statusCode, 404);
});

test('encaminhamento individual e por aluno saem com a descrição e o histórico', async () => {
  permissoes = ['encaminhamentos.ver_todos'];
  for (const r of [await gerar(controller.encaminhamento, {}, { id: '4' }), await gerar(controller.encaminhamentos, { alunoId: '1' })]) {
    valido(r);
    assert.ok(r.texto.includes('DESCRICAO-ENCAMINHAMENTO'));
    assert.ok(r.texto.includes('HISTORICO-ENCAMINHAMENTO'));
  }
  assert.equal((await gerar(controller.encaminhamento, {}, { id: '5' })).erro.statusCode, 404);
  // Sem ver_todos, o aluno só aparece se houver encaminhamento visível ao usuário.
  permissoes = [];
  assert.equal((await gerar(controller.encaminhamentos, { alunoId: '1' })).erro.statusCode, 404);
});
