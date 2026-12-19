const pool = require('../config/database');
const ApiError = require('../utils/ApiError');
const withTransaction = require('../utils/transaction');

const PERFIL_EQUIPE_PEDAGOGICA = 'Equipe Pedagógica/NAE';

let tabelaPronta = null;

function garantirTabela() {
  if (!tabelaPronta) {
    tabelaPronta = pool
      .query(
        `CREATE TABLE IF NOT EXISTS cursos_equipe_pedagogica (
           curso_id   INT UNSIGNED NOT NULL,
           periodo_id INT UNSIGNED NOT NULL,
           usuario_id INT UNSIGNED NOT NULL,
           PRIMARY KEY (curso_id, periodo_id, usuario_id),
           KEY idx_cep_periodo (periodo_id),
           KEY idx_cep_usuario (usuario_id),
           CONSTRAINT fk_cep_curso   FOREIGN KEY (curso_id)   REFERENCES cursos (id)   ON DELETE CASCADE,
           CONSTRAINT fk_cep_periodo FOREIGN KEY (periodo_id) REFERENCES periodos (id) ON DELETE CASCADE,
           CONSTRAINT fk_cep_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
         )`
      )
      .catch((error) => {
        tabelaPronta = null;
        throw error;
      });
  }
  return tabelaPronta;
}

async function findAll({ periodoId, cursoId } = {}) {
  await garantirTabela();
  const where = [];
  const params = [];

  if (periodoId) {
    where.push('cep.periodo_id = ?');
    params.push(Number(periodoId));
  }
  if (cursoId) {
    where.push('cep.curso_id = ?');
    params.push(Number(cursoId));
  }

  const clause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT cep.curso_id, cep.periodo_id, cep.usuario_id,
            u.nome AS usuario_nome, u.siape AS usuario_siape, u.email AS usuario_email
     FROM cursos_equipe_pedagogica cep
     JOIN usuarios u ON u.id = cep.usuario_id
     ${clause}
     ORDER BY cep.curso_id, cep.periodo_id, u.nome`,
    params
  );
  return rows;
}

async function findByCursoPeriodo(cursoId, periodoId) {
  return findAll({ cursoId, periodoId });
}

// Para um conjunto de turmas, retorna os cursos/períodos distintos envolvidos, quem é o coordenador
// de cada curso e quais servidores da equipe pedagógica estão vinculados naquele semestre.
async function findContextoPorTurmas(turmaIds) {
  await garantirTabela();
  if (!Array.isArray(turmaIds) || turmaIds.length === 0) {
    return [];
  }

  const [turmas] = await pool.query(
    `SELECT DISTINCT
            t.curso_id,
            c.nome AS curso_nome,
            c.coordenador_id,
            t.periodo_id,
            p.ano,
            p.semestre
     FROM turmas t
     JOIN cursos c ON c.id = t.curso_id
     JOIN periodos p ON p.id = t.periodo_id
     WHERE t.id IN (?)
     ORDER BY c.nome, p.ano, p.semestre`,
    [turmaIds]
  );

  if (turmas.length === 0) {
    return [];
  }

  const cursoIds = [...new Set(turmas.map((t) => t.curso_id))];
  const periodoIds = [...new Set(turmas.map((t) => t.periodo_id))];

  const [vinculos] = await pool.query(
    `SELECT cep.curso_id, cep.periodo_id, cep.usuario_id
     FROM cursos_equipe_pedagogica cep
     JOIN usuarios u ON u.id = cep.usuario_id
     JOIN perfis pf ON pf.id = u.perfil_id
     WHERE cep.curso_id IN (?) AND cep.periodo_id IN (?)
       AND pf.nome = ?`,
    [cursoIds, periodoIds, PERFIL_EQUIPE_PEDAGOGICA]
  );

  const porChave = new Map();
  for (const v of vinculos) {
    const chave = `${v.curso_id}:${v.periodo_id}`;
    if (!porChave.has(chave)) porChave.set(chave, []);
    porChave.get(chave).push(v.usuario_id);
  }

  return turmas.map((t) => ({
    cursoId: t.curso_id,
    cursoNome: t.curso_nome,
    coordenadorId: t.coordenador_id,
    periodoId: t.periodo_id,
    periodoLabel: `${t.ano}.${t.semestre}`,
    pedagogicoIds: porChave.get(`${t.curso_id}:${t.periodo_id}`) ?? []
  }));
}

async function replaceForCursoPeriodo(cursoId, periodoId, usuarioIds = []) {
  await garantirTabela();
  const idsUnicos = [...new Set(usuarioIds.map(Number))];

  const [[curso]] = await pool.query('SELECT id FROM cursos WHERE id = ?', [cursoId]);
  if (!curso) {
    throw new ApiError(404, 'Curso não encontrado');
  }

  const [[periodo]] = await pool.query('SELECT id FROM periodos WHERE id = ?', [periodoId]);
  if (!periodo) {
    throw new ApiError(404, 'Período letivo não encontrado');
  }

  if (idsUnicos.length > 0) {
    const [usuarios] = await pool.query(
      `SELECT u.id, pf.nome AS perfil_nome
       FROM usuarios u
       JOIN perfis pf ON pf.id = u.perfil_id
       WHERE u.id IN (?)`,
      [idsUnicos]
    );

    if (usuarios.length !== idsUnicos.length) {
      throw new ApiError(400, 'Um ou mais servidores informados não foram encontrados');
    }

    const naoPedagogicos = usuarios.filter((u) => u.perfil_nome !== PERFIL_EQUIPE_PEDAGOGICA);
    if (naoPedagogicos.length > 0) {
      throw new ApiError(
        400,
        `Somente servidores com perfil "${PERFIL_EQUIPE_PEDAGOGICA}" podem ser vinculados à equipe pedagógica do curso`
      );
    }
  }

  await withTransaction(async (connection) => {
    await connection.query(
      'DELETE FROM cursos_equipe_pedagogica WHERE curso_id = ? AND periodo_id = ?',
      [cursoId, periodoId]
    );
    if (idsUnicos.length > 0) {
      const values = idsUnicos.map((uid) => [cursoId, periodoId, uid]);
      await connection.query(
        'INSERT INTO cursos_equipe_pedagogica (curso_id, periodo_id, usuario_id) VALUES ?',
        [values]
      );
    }
  });

  return findByCursoPeriodo(cursoId, periodoId);
}

module.exports = {
  PERFIL_EQUIPE_PEDAGOGICA,
  findAll,
  findByCursoPeriodo,
  findContextoPorTurmas,
  replaceForCursoPeriodo
};
