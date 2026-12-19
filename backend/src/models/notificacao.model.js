const pool = require('../config/database');
const dashboardModel = require('./dashboard.model');

// A tabela também está em tests/database/schema.sql; é criada na primeira chamada para o deploy
// não depender de rodar o script antes.
let tabelaPronta = null;
function garantirTabela() {
  tabelaPronta ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS notificacoes (
         id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
         usuario_id        INT UNSIGNED NOT NULL,
         tipo              ENUM('risco', 'conselho', 'assinatura', 'encaminhamento', 'importacao') NOT NULL,
         titulo            VARCHAR(160) NOT NULL,
         mensagem          TEXT         NOT NULL,
         referencia_modulo VARCHAR(40)  NULL,
         referencia_id     INT UNSIGNED NULL,
         lida              BOOLEAN      NOT NULL DEFAULT FALSE,
         chave_dedup       VARCHAR(120) NULL,
         criada_em         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
         PRIMARY KEY (id),
         KEY idx_notificacoes_usuario_lida (usuario_id, lida, criada_em),
         UNIQUE KEY uq_notificacoes_usuario_chave (usuario_id, chave_dedup),
         CONSTRAINT fk_notificacoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
       )`
    )
    .catch((error) => {
      tabelaPronta = null;
      throw error;
    });
  return tabelaPronta;
}

async function criarEmLote(itens) {
  if (!itens || itens.length === 0) return;
  await garantirTabela();
  const valores = itens.map((n) => [
    n.usuarioId,
    n.tipo,
    n.titulo.slice(0, 160),
    n.mensagem,
    n.referenciaModulo ?? null,
    n.referenciaId ?? null,
    n.chaveDedup ?? null
  ]);
  await pool.query(
    `INSERT IGNORE INTO notificacoes
       (usuario_id, tipo, titulo, mensagem, referencia_modulo, referencia_id, chave_dedup)
     VALUES ?`,
    [valores]
  );
}

// Tipos de notificação visíveis conforme as permissões (RBAC) do perfil do usuário.
function tiposPermitidosPara(permissoes) {
  if (!permissoes) return null;
  const tipos = [];
  if (permissoes.has('dashboard.ver')) tipos.push('risco');
  if (permissoes.has('conselhos.ver')) tipos.push('conselho', 'assinatura');
  if (permissoes.has('encaminhamentos.ver')) tipos.push('encaminhamento');
  if (permissoes.has('importacao.executar')) tipos.push('importacao');
  return tipos;
}

async function findByUsuario(usuarioId, { limite = 30, permissoes = null } = {}) {
  await garantirTabela();
  const tipos = tiposPermitidosPara(permissoes);
  if (tipos && tipos.length === 0) {
    return { naoLidas: 0, itens: [] };
  }

  const filtroTipo = tipos ? ' AND tipo IN (?)' : '';
  const paramsLista = tipos ? [usuarioId, tipos, limite] : [usuarioId, limite];
  const paramsContagem = tipos ? [usuarioId, tipos] : [usuarioId];

  const [[rows], [[contagem]]] = await Promise.all([
    pool.query(
      `SELECT id, tipo, titulo, mensagem, referencia_modulo, referencia_id, lida, criada_em
       FROM notificacoes
       WHERE usuario_id = ?${filtroTipo}
       ORDER BY lida ASC, criada_em DESC, id DESC
       LIMIT ?`,
      paramsLista
    ),
    pool.query(
      `SELECT COUNT(*) AS total FROM notificacoes WHERE usuario_id = ? AND lida = FALSE${filtroTipo}`,
      paramsContagem
    )
  ]);

  return {
    naoLidas: Number(contagem?.total ?? 0),
    itens: rows.map((r) => ({
      id: r.id,
      tipo: r.tipo,
      titulo: r.titulo,
      mensagem: r.mensagem,
      referenciaModulo: r.referencia_modulo,
      referenciaId: r.referencia_id,
      lida: Boolean(r.lida),
      criadaEm: r.criada_em
    }))
  };
}

async function marcarLida(usuarioId, id) {
  await garantirTabela();
  const [result] = await pool.query(
    'UPDATE notificacoes SET lida = TRUE WHERE id = ? AND usuario_id = ?',
    [id, usuarioId]
  );
  return result.affectedRows > 0;
}

async function marcarTodasLidas(usuarioId) {
  await garantirTabela();
  await pool.query('UPDATE notificacoes SET lida = TRUE WHERE usuario_id = ? AND lida = FALSE', [usuarioId]);
}

async function marcarPorChave(usuarioId, chaveDedup) {
  await garantirTabela();
  await pool.query('UPDATE notificacoes SET lida = TRUE WHERE usuario_id = ? AND chave_dedup = ?', [
    usuarioId,
    chaveDedup
  ]);
}

// Usuários da Coordenação / Equipe Pedagógica (NAE) para notificações no sistema e por e-mail.
async function findCoordenacaoPedagogica() {
  const [rows] = await pool.query(
    `SELECT u.id, u.nome, u.email
     FROM usuarios u
     JOIN perfis p ON p.id = u.perfil_id
     WHERE p.nome = 'Equipe Pedagógica/NAE'`
  );
  return rows;
}

// Total de alunos em risco crítico no período ativo, respeitando o escopo de acesso do usuário:
// - com alunos.ver_todos (Equipe Pedagógica/NAE): total institucional (com cache curto)
// - sem alunos.ver_todos (Coordenador/Professor): apenas alunos do curso coordenado ou disciplinas lecionadas.
const RISCO_TTL_MS = 10 * 60 * 1000;
const riscoCachePorEscopo = new Map();

async function contarRiscoCritico(usuarioId, verTodos) {
  const chaveCache = verTodos ? 'todos' : `u:${usuarioId}`;
  const cached = riscoCachePorEscopo.get(chaveCache);
  if (cached && Date.now() - cached.em < RISCO_TTL_MS) {
    return cached;
  }
  const [periodosAtivos] = await pool.query('SELECT ano, semestre FROM periodos WHERE ativo = TRUE LIMIT 1');
  const periodoAtivo = periodosAtivos[0] ? `${periodosAtivos[0].ano}.${periodosAtivos[0].semestre}` : undefined;
  const escopo = verTodos ? { verTodos: true } : { verTodos: false, usuarioId };
  const riscos = await dashboardModel.findRiskStudents({ periodo: periodoAtivo }, escopo);
  const entrada = { periodoAtivo, criticos: riscos.filter((r) => r.risco === 'critico').length, em: Date.now() };
  riscoCachePorEscopo.set(chaveCache, entrada);
  return entrada;
}

// Gera alertas automáticos deduplicados para o usuário ao consultar o sino (atas pendentes de
// assinatura, conselhos agendados próximos e alunos em risco crítico no escopo do usuário).
async function sincronizarAlertasDoUsuario(usuarioId, permissoes) {
  const pendentes = [];

  if (permissoes.has('conselhos.ver')) {
    const [atasPendentes] = await pool.query(
      `SELECT cl.id, cl.nome
       FROM conselhos_lista cl
       JOIN conselhos_servidores cs ON cs.conselho_id = cl.id
       LEFT JOIN conselhos_assinaturas ca ON ca.conselho_id = cl.id AND ca.usuario_id = cs.usuario_id
       WHERE cl.status = 'encerrado'
         AND cl.tipo IN (1, 2)
         AND cs.usuario_id = ?
         AND cs.presente = TRUE
         AND ca.id IS NULL`,
      [usuarioId]
    );
    for (const c of atasPendentes) {
      pendentes.push({
        usuarioId,
        tipo: 'assinatura',
        titulo: 'Ata aguardando sua assinatura',
        mensagem: `Você esteve presente em "${c.nome}". A ata está disponível para assinatura eletrônica.`,
        referenciaModulo: 'conselhos',
        referenciaId: c.id,
        chaveDedup: `assinatura-pendente:${c.id}`
      });
    }

    const [proximos] = await pool.query(
      `SELECT cl.id, cl.nome, cl.data_realizacao
       FROM conselhos_lista cl
       JOIN conselhos_servidores cs ON cs.conselho_id = cl.id
       WHERE cl.status = 'agendado'
         AND cs.usuario_id = ?
         AND cl.data_realizacao IS NOT NULL
         AND cl.data_realizacao BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)`,
      [usuarioId]
    );
    for (const c of proximos) {
      pendentes.push({
        usuarioId,
        tipo: 'conselho',
        titulo: 'Conselho agendado em breve',
        mensagem: `O conselho "${c.nome}" está agendado para os próximos dias.`,
        referenciaModulo: 'conselhos',
        referenciaId: c.id,
        chaveDedup: `conselho-proximo:${c.id}`
      });
    }
  }

  if (permissoes.has('dashboard.ver')) {
    const verTodos = permissoes.has('alunos.ver_todos');
    const { periodoAtivo, criticos } = await contarRiscoCritico(usuarioId, verTodos);
    const chaveAtual = `risco-critico:${periodoAtivo ?? 'geral'}:${verTodos ? 'todos' : 'escopo'}:${criticos}`;

    // Remove alertas antigos de risco crítico fora do escopo atual do usuário.
    await garantirTabela();
    await pool.query(
      `DELETE FROM notificacoes
       WHERE usuario_id = ? AND tipo = 'risco' AND chave_dedup LIKE 'risco-critico:%' AND chave_dedup <> ?`,
      [usuarioId, chaveAtual]
    );

    if (criticos > 0) {
      pendentes.push({
        usuarioId,
        tipo: 'risco',
        titulo: `${criticos} aluno${criticos > 1 ? 's' : ''} em risco crítico`,
        mensagem: `Foram identificados ${criticos} aluno(s) em situação de risco crítico${periodoAtivo ? ` no período ${periodoAtivo}` : ''}${verTodos ? '' : ' no seu curso/disciplinas'}.`,
        referenciaModulo: 'dashboard',
        referenciaId: null,
        chaveDedup: chaveAtual
      });
    }
  }

  if (pendentes.length > 0) {
    await criarEmLote(pendentes);
  }
}

module.exports = {
  garantirTabela,
  criarEmLote,
  findByUsuario,
  tiposPermitidosPara,
  marcarLida,
  marcarTodasLidas,
  marcarPorChave,
  findCoordenacaoPedagogica,
  sincronizarAlertasDoUsuario
};
