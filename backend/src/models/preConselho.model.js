const crypto = require('node:crypto');
const pool = require('../config/database');
const ApiError = require('../utils/ApiError');
const withTransaction = require('../utils/transaction');

let tabelasProntas = null;

function garantirTabelas() {
  if (!tabelasProntas) {
    tabelasProntas = (async () => {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS pre_conselhos_links (
           conselho_id INT UNSIGNED NOT NULL,
           token       VARCHAR(64)  NOT NULL,
           ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
           criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
           PRIMARY KEY (conselho_id),
           UNIQUE KEY uq_pre_conselho_token (token),
           CONSTRAINT fk_pcl_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE
         )`
      );
      await pool.query(
        `CREATE TABLE IF NOT EXISTS pre_conselhos_respostas (
           id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
           conselho_id             INT UNSIGNED NOT NULL,
           turma_id                INT UNSIGNED NOT NULL,
           ano_ingresso            VARCHAR(10)  NULL,
           fase_atual              VARCHAR(30)  NULL,
           dificuldade_ir_aulas    VARCHAR(80)  NOT NULL,
           dificuldades_semestre   JSON         NOT NULL,
           dificuldades_outro      TEXT         NULL,
           dedicacao               VARCHAR(160) NOT NULL,
           resolucao_duvidas       JSON         NOT NULL,
           resolucao_duvidas_outro TEXT         NULL,
           avaliacoes_refletem     VARCHAR(180) NOT NULL,
           fatores_positivos       JSON         NOT NULL,
           destaque_positivo       TEXT         NULL,
           participacao_turma      VARCHAR(160) NOT NULL,
           infraestrutura_nota     VARCHAR(180) NOT NULL,
           infraestrutura_detalhes TEXT         NULL,
           atendimento_nota        VARCHAR(180) NOT NULL,
           atendimento_detalhes    TEXT         NULL,
           observacoes_finais      TEXT         NULL,
           respondido_em           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
           PRIMARY KEY (id),
           KEY idx_pcr_conselho_turma (conselho_id, turma_id),
           CONSTRAINT fk_pcr_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
           CONSTRAINT fk_pcr_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id) ON DELETE CASCADE
         )`
      );
    })().catch((err) => {
      tabelasProntas = null;
      throw err;
    });
  }
  return tabelasProntas;
}

function parseJsonArray(valor) {
  if (Array.isArray(valor)) return valor;
  if (typeof valor === 'string') {
    try {
      const parsed = JSON.parse(valor);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function garantirLink(conselhoId) {
  await garantirTabelas();
  const [existentes] = await pool.query(
    'SELECT conselho_id, token, ativo, criado_em FROM pre_conselhos_links WHERE conselho_id = ?',
    [conselhoId]
  );
  if (existentes[0]) {
    return { ...existentes[0], ativo: Boolean(existentes[0].ativo) };
  }
  const token = crypto.randomBytes(18).toString('base64url');
  await pool.query(
    'INSERT INTO pre_conselhos_links (conselho_id, token, ativo) VALUES (?, ?, TRUE)',
    [conselhoId, token]
  );
  return { conselho_id: Number(conselhoId), token, ativo: true };
}

async function setLinkAtivo(conselhoId, ativo) {
  await garantirLink(conselhoId);
  await pool.query('UPDATE pre_conselhos_links SET ativo = ? WHERE conselho_id = ?', [Boolean(ativo), conselhoId]);
  return garantirLink(conselhoId);
}

async function findFormularioPublicoPorToken(token) {
  await garantirTabelas();
  const [[link]] = await pool.query(
    `SELECT l.conselho_id, l.token, l.ativo, c.nome, c.tipo, c.status
     FROM pre_conselhos_links l
     JOIN conselhos_lista c ON c.id = l.conselho_id
     WHERE l.token = ?`,
    [token]
  );

  if (!link || link.tipo !== 3) {
    return null;
  }

  const [turmas] = await pool.query(
    `SELECT t.id, t.nome, t.fase, c.nome AS curso_nome, CONCAT(p.ano, '.', p.semestre) AS periodo
     FROM conselhos_turmas ct
     JOIN turmas t ON t.id = ct.turma_id
     JOIN cursos c ON c.id = t.curso_id
     JOIN periodos p ON p.id = t.periodo_id
     WHERE ct.conselho_id = ?
     ORDER BY c.nome, t.fase, t.nome`,
    [link.conselho_id]
  );

  return {
    conselhoId: link.conselho_id,
    token: link.token,
    nome: link.nome,
    aceitandoRespostas: Boolean(link.ativo) && link.status !== 'encerrado',
    periodo: turmas[0]?.periodo ?? null,
    turmas: turmas.map((t) => ({
      id: t.id,
      nome: t.nome,
      fase: t.fase ? `${t.fase}ª Fase` : null,
      cursoNome: t.curso_nome
    }))
  };
}

// Resposta 100% anônima: não grava aluno, usuário, IP nem user-agent.
async function registrarRespostaAnonima(token, dados) {
  const form = await findFormularioPublicoPorToken(token);
  if (!form) {
    throw new ApiError(404, 'Formulário de Pré-Conselho não encontrado');
  }
  if (!form.aceitandoRespostas) {
    throw new ApiError(409, 'Este formulário de Pré-Conselho não está mais aceitando respostas');
  }

  const turmaValida = form.turmas.some((t) => t.id === Number(dados.turmaId));
  if (!turmaValida) {
    throw new ApiError(400, 'A turma selecionada não pertence a este Pré-Conselho');
  }

  const textoOuNulo = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);

  await pool.query(
    `INSERT INTO pre_conselhos_respostas (
       conselho_id, turma_id, ano_ingresso, fase_atual,
       dificuldade_ir_aulas, dificuldades_semestre, dificuldades_outro,
       dedicacao, resolucao_duvidas, resolucao_duvidas_outro,
       avaliacoes_refletem, fatores_positivos, destaque_positivo,
       participacao_turma, infraestrutura_nota, infraestrutura_detalhes,
       atendimento_nota, atendimento_detalhes, observacoes_finais
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      form.conselhoId,
      Number(dados.turmaId),
      textoOuNulo(dados.anoIngresso),
      textoOuNulo(dados.faseAtual),
      dados.dificuldadeIrAulas,
      JSON.stringify(dados.dificuldadesSemestre ?? []),
      textoOuNulo(dados.dificuldadesOutro),
      dados.dedicacao,
      JSON.stringify(dados.resolucaoDuvidas ?? []),
      textoOuNulo(dados.resolucaoDuvidasOutro),
      dados.avaliacoesRefletem,
      JSON.stringify(dados.fatoresPositivos ?? []),
      textoOuNulo(dados.destaquePositivo),
      dados.participacaoTurma,
      dados.infraestruturaNota,
      textoOuNulo(dados.infraestruturaDetalhes),
      dados.atendimentoNota,
      textoOuNulo(dados.atendimentoDetalhes),
      textoOuNulo(dados.observacoesFinais)
    ]
  );

  return { ok: true };
}

// Alternativas usam travessão ("Bom – ..."); respostas antigas, gravadas com hífen, contam junto.
const normalizarOpcao = (item) => item.replace(' - ', ' – ');

function contarFrequencias(lista) {
  const mapa = new Map();
  for (const bruto of lista) {
    if (!bruto) continue;
    const item = normalizarOpcao(bruto);
    mapa.set(item, (mapa.get(item) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([opcao, quantidade]) => ({ opcao, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || a.opcao.localeCompare(b.opcao, 'pt-BR'));
}

function agregarRespostas(respostas) {
  const total = respostas.length;
  const comPct = (itens) =>
    itens.map((i) => ({
      ...i,
      percentual: total > 0 ? Math.round((i.quantidade * 100) / total) : 0
    }));

  const dificuldadesTodas = respostas.flatMap((r) => parseJsonArray(r.dificuldades_semestre));
  const duvidasTodas = respostas.flatMap((r) => parseJsonArray(r.resolucao_duvidas));
  const positivosTodos = respostas.flatMap((r) => parseJsonArray(r.fatores_positivos));

  return {
    totalRespostas: total,
    anoIngresso: comPct(contarFrequencias(respostas.map((r) => r.ano_ingresso))),
    faseAtual: comPct(contarFrequencias(respostas.map((r) => r.fase_atual))),
    dificuldadeIrAulas: comPct(contarFrequencias(respostas.map((r) => r.dificuldade_ir_aulas))),
    dificuldadesSemestre: comPct(contarFrequencias(dificuldadesTodas)),
    dedicacao: comPct(contarFrequencias(respostas.map((r) => r.dedicacao))),
    resolucaoDuvidas: comPct(contarFrequencias(duvidasTodas)),
    avaliacoesRefletem: comPct(contarFrequencias(respostas.map((r) => r.avaliacoes_refletem))),
    fatoresPositivos: comPct(contarFrequencias(positivosTodos)),
    participacaoTurma: comPct(contarFrequencias(respostas.map((r) => r.participacao_turma))),
    infraestruturaNota: comPct(contarFrequencias(respostas.map((r) => r.infraestrutura_nota))),
    atendimentoNota: comPct(contarFrequencias(respostas.map((r) => r.atendimento_nota))),
    relatos: {
      destaquesPositivos: respostas.map((r) => r.destaque_positivo).filter(Boolean),
      dificuldadesOutros: respostas.map((r) => r.dificuldades_outro).filter(Boolean),
      duvidasOutros: respostas.map((r) => r.resolucao_duvidas_outro).filter(Boolean),
      infraestruturaDetalhes: respostas.map((r) => r.infraestrutura_detalhes).filter(Boolean),
      atendimentoDetalhes: respostas.map((r) => r.atendimento_detalhes).filter(Boolean),
      observacoesFinais: respostas.map((r) => r.observacoes_finais).filter(Boolean)
    }
  };
}

async function obterResumoPreConselho(conselhoId) {
  await garantirTabelas();
  const link = await garantirLink(conselhoId);

  const [[turmas], [respostas]] = await Promise.all([
    pool.query(
      `SELECT t.id, t.nome, t.fase, c.nome AS curso_nome
       FROM conselhos_turmas ct
       JOIN turmas t ON t.id = ct.turma_id
       JOIN cursos c ON c.id = t.curso_id
       WHERE ct.conselho_id = ?
       ORDER BY t.nome`,
      [conselhoId]
    ),
    pool.query(
      'SELECT * FROM pre_conselhos_respostas WHERE conselho_id = ? ORDER BY respondido_em ASC, id ASC',
      [conselhoId]
    )
  ]);

  const porTurma = turmas.map((t) => {
    const daTurma = respostas.filter((r) => r.turma_id === t.id);
    return {
      turmaId: t.id,
      turmaNome: t.nome,
      cursoNome: t.curso_nome,
      fase: t.fase ? `${t.fase}ª Fase` : null,
      resumo: agregarRespostas(daTurma)
    };
  });

  return {
    conselhoId: Number(conselhoId),
    link,
    geral: agregarRespostas(respostas),
    porTurma
  };
}

function montarTextoDemandasDoResumo(resumo) {
  const { totalRespostas } = resumo;
  const formatarLista = (arr) =>
    arr && arr.length > 0
      ? arr.map((i) => `${i.opcao}: ${i.quantidade} (${i.percentual}%)`).join(' | ')
      : '—';

  const linhasSintese = [`[Pré-Conselho Anônimo — ${totalRespostas} estudante(s) responderam]`];

  if (resumo.anoIngresso?.length) {
    linhasSintese.push(`• Ano de ingresso: ${formatarLista(resumo.anoIngresso)}`);
  }
  if (resumo.faseAtual?.length) {
    linhasSintese.push(`• Fase atual: ${formatarLista(resumo.faseAtual)}`);
  }

  linhasSintese.push(
    `• Dificuldade para ir às aulas: ${formatarLista(resumo.dificuldadeIrAulas)}`,
    `• Dedicação autoavaliada: ${formatarLista(resumo.dedicacao)}`,
    `• Como costuma resolver dúvidas: ${formatarLista(resumo.resolucaoDuvidas)}`,
    `• Avaliações refletem o aprendizado: ${formatarLista(resumo.avaliacoesRefletem)}`,
    `• Participação da turma: ${formatarLista(resumo.participacaoTurma)}`,
    `• Infraestrutura: ${formatarLista(resumo.infraestruturaNota)}`,
    `• Atendimento da coordenação/pedagógico: ${formatarLista(resumo.atendimentoNota)}`
  );

  const sintese = linhasSintese.join('\n');

  const pontosPositivos = (resumo.fatoresPositivos ?? []).map(
    (f) => `${f.opcao} (${f.quantidade} — ${f.percentual}%)`
  );

  const dificuldadesApontadas = (resumo.dificuldadesSemestre ?? []).map(
    (d) => `${d.opcao} (${d.quantidade} — ${d.percentual}%)`
  );

  const blocosObs = [];
  if (resumo.relatos.destaquesPositivos.length > 0) {
    blocosObs.push(
      'Destaques positivos (estudantes):\n' +
        resumo.relatos.destaquesPositivos.map((t) => `- ${t}`).join('\n')
    );
  }
  if (resumo.relatos.dificuldadesOutros.length > 0) {
    blocosObs.push(
      'Outras dificuldades relatadas:\n' +
        resumo.relatos.dificuldadesOutros.map((t) => `- ${t}`).join('\n')
    );
  }
  if (resumo.relatos.duvidasOutros.length > 0) {
    blocosObs.push(
      'Outras formas de resolver dúvidas (estudantes):\n' +
        resumo.relatos.duvidasOutros.map((t) => `- ${t}`).join('\n')
    );
  }
  if (resumo.relatos.observacoesFinais.length > 0) {
    blocosObs.push(
      'Considerações finais (estudantes):\n' +
        resumo.relatos.observacoesFinais.map((t) => `- ${t}`).join('\n')
    );
  }

  const demandasGerais = [];
  for (const txt of resumo.relatos.infraestruturaDetalhes) {
    demandasGerais.push({ situacao: `[Infraestrutura — Pré-Conselho] ${txt}`, gravidade: 'nao-urgente' });
  }
  for (const txt of resumo.relatos.atendimentoDetalhes) {
    demandasGerais.push({ situacao: `[Atendimento — Pré-Conselho] ${txt}`, gravidade: 'nao-urgente' });
  }

  return {
    sinteseDiagnostico: sintese,
    pontosPositivos,
    dificuldadesApontadas,
    registrosObservacoes: blocosObs.join('\n\n') || null,
    demandasGerais
  };
}

// Percorre a cadeia de conselho_origem_id (ex.: Final -> Intermediário -> Pré-Conselho)
// para encontrar o Pré-Conselho vinculado a um Conselho Intermediário ou Final.
async function encontrarPreConselhoVinculado(conselhoId) {
  let atualId = Number(conselhoId);
  const visitados = new Set();

  for (let passo = 0; passo < 4; passo += 1) {
    if (!atualId || visitados.has(atualId)) return null;
    visitados.add(atualId);

    const [[row]] = await pool.query(
      'SELECT id, nome, tipo, conselho_origem_id FROM conselhos_lista WHERE id = ?',
      [atualId]
    );
    if (!row) return null;
    if (passo > 0 && row.tipo === 3) {
      return { id: row.id, nome: row.nome };
    }
    atualId = row.conselho_origem_id;
  }

  return null;
}

const MARCADOR_SINTESE_INI = '--- Pré-Conselho Anônimo ---';
const MARCADOR_SINTESE_FIM = '--- Fim Pré-Conselho ---';
const MARCADOR_OBS_INI = '--- Relatos do Pré-Conselho ---';
const MARCADOR_OBS_FIM = '--- Fim Relatos do Pré-Conselho ---';

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Substitui um bloco delimitado anterior do Pré-Conselho (evitando duplicação em retransferências)
// preservando qualquer anotação manual feita antes ou depois no conselho de destino.
function mesclarBlocoPreConselho(textoAtual, novoBloco, marcadorIni, marcadorFim) {
  const atual = typeof textoAtual === 'string' ? textoAtual.trim() : '';
  const blocoDelimitado = novoBloco ? `${marcadorIni}\n${novoBloco}\n${marcadorFim}` : '';

  const re = new RegExp(
    `${escaparRegex(marcadorIni)}[\\s\\S]*?${escaparRegex(marcadorFim)}`,
    'g'
  );
  let limpo = atual.replace(re, '').trim();

  // Compatibilidade com transferências anteriores sem marcador de fim.
  if (marcadorIni === MARCADOR_SINTESE_INI) {
    limpo = limpo.replace(/\[Pré-Conselho Anônimo —[\s\S]*?(?=\n\n|$)/g, '').trim();
  }

  return [limpo, blocoDelimitado].filter(Boolean).join('\n\n') || null;
}

function mesclarItensPreConselho(existentes, novos) {
  const manuais = parseJsonArray(existentes).filter((item) => !/\(\d+ — \d+%\)$/.test(String(item)));
  return [...new Set([...manuais, ...novos])];
}

// Transfere os dados consolidados do Pré-Conselho para as demandas de um Conselho Intermediário ou Final.
// É idempotente: retransferir atualiza o bloco do Pré-Conselho sem duplicar registros nem apagar edições manuais.
async function transferirParaConselho(preConselhoId, destinoConselhoId) {
  await garantirTabelas();

  const [[origem]] = await pool.query('SELECT id, tipo FROM conselhos_lista WHERE id = ?', [preConselhoId]);
  if (!origem || origem.tipo !== 3) {
    throw new ApiError(400, 'O conselho de origem precisa ser um Pré-Conselho');
  }

  const [[destino]] = await pool.query(
    'SELECT id, tipo, status, conselho_origem_id FROM conselhos_lista WHERE id = ?',
    [destinoConselhoId]
  );
  if (!destino || (destino.tipo !== 1 && destino.tipo !== 2)) {
    throw new ApiError(400, 'O conselho de destino deve ser um Conselho Intermediário ou Final');
  }
  if (destino.status === 'encerrado') {
    throw new ApiError(409, 'Não é possível transferir dados para um conselho já encerrado');
  }

  const [turmasDestino] = await pool.query(
    'SELECT turma_id FROM conselhos_turmas WHERE conselho_id = ?',
    [destinoConselhoId]
  );
  const turmasDestinoSet = new Set(turmasDestino.map((t) => t.turma_id));

  const resumoCompleto = await obterResumoPreConselho(preConselhoId);
  const turmasParaTransferir = resumoCompleto.porTurma.filter(
    (t) => turmasDestinoSet.has(t.turmaId) && t.resumo.totalRespostas > 0
  );

  if (turmasParaTransferir.length === 0) {
    return { turmasTransferidas: 0 };
  }

  await withTransaction(async (connection) => {
    // Vincula o conselho de destino ao Pré-Conselho se ainda não possuir uma origem definida.
    if (!destino.conselho_origem_id) {
      await connection.query(
        'UPDATE conselhos_lista SET conselho_origem_id = ? WHERE id = ? AND conselho_origem_id IS NULL',
        [preConselhoId, destinoConselhoId]
      );
    }

    for (const t of turmasParaTransferir) {
      const dados = montarTextoDemandasDoResumo(t.resumo);
      const [[existente]] = await connection.query(
        'SELECT id, sintese_diagnostico, pontos_positivos, dificuldades_apontadas, registros_observacoes FROM conselhos_demandas WHERE conselho_id = ? AND turma_id = ?',
        [destinoConselhoId, t.turmaId]
      );

      let demandaId;
      if (existente) {
        demandaId = existente.id;
        const pontosUnidos = mesclarItensPreConselho(existente.pontos_positivos, dados.pontosPositivos);
        const dificUnidas = mesclarItensPreConselho(existente.dificuldades_apontadas, dados.dificuldadesApontadas);
        const sinteseFinal = mesclarBlocoPreConselho(
          existente.sintese_diagnostico,
          dados.sinteseDiagnostico,
          MARCADOR_SINTESE_INI,
          MARCADOR_SINTESE_FIM
        );
        const obsFinal = mesclarBlocoPreConselho(
          existente.registros_observacoes,
          dados.registrosObservacoes,
          MARCADOR_OBS_INI,
          MARCADOR_OBS_FIM
        );

        await connection.query(
          `UPDATE conselhos_demandas
           SET sintese_diagnostico = ?, pontos_positivos = ?, dificuldades_apontadas = ?, registros_observacoes = ?
           WHERE id = ?`,
          [sinteseFinal, JSON.stringify(pontosUnidos), JSON.stringify(dificUnidas), obsFinal, demandaId]
        );

        // Remove demandas anteriores originadas do Pré-Conselho antes de reinserir as atualizadas.
        await connection.query(
          `DELETE FROM conselhos_demandas_gerais
           WHERE conselho_demanda_id = ?
             AND (situacao LIKE '[Infraestrutura — Pré-Conselho]%' OR situacao LIKE '[Atendimento — Pré-Conselho]%')`,
          [demandaId]
        );
      } else {
        const sinteseFinal = mesclarBlocoPreConselho(
          null,
          dados.sinteseDiagnostico,
          MARCADOR_SINTESE_INI,
          MARCADOR_SINTESE_FIM
        );
        const obsFinal = mesclarBlocoPreConselho(
          null,
          dados.registrosObservacoes,
          MARCADOR_OBS_INI,
          MARCADOR_OBS_FIM
        );
        const [ins] = await connection.query(
          `INSERT INTO conselhos_demandas
             (conselho_id, turma_id, sintese_diagnostico, pontos_positivos, dificuldades_apontadas, registros_observacoes)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            destinoConselhoId,
            t.turmaId,
            sinteseFinal,
            JSON.stringify(dados.pontosPositivos),
            JSON.stringify(dados.dificuldadesApontadas),
            obsFinal
          ]
        );
        demandaId = ins.insertId;
      }

      if (dados.demandasGerais.length > 0) {
        const values = dados.demandasGerais.map((d) => [demandaId, d.situacao, d.gravidade]);
        await connection.query(
          'INSERT INTO conselhos_demandas_gerais (conselho_demanda_id, situacao, gravidade) VALUES ?',
          [values]
        );
      }
    }
  });

  return { turmasTransferidas: turmasParaTransferir.length };
}

module.exports = {
  garantirLink,
  setLinkAtivo,
  findFormularioPublicoPorToken,
  registrarRespostaAnonima,
  obterResumoPreConselho,
  encontrarPreConselhoVinculado,
  transferirParaConselho,
  agregarRespostas,
  montarTextoDemandasDoResumo,
  mesclarBlocoPreConselho,
  mesclarItensPreConselho,
  MARCADOR_SINTESE_INI,
  MARCADOR_SINTESE_FIM
};
