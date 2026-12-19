const pool = require('../config/database');
const withTransaction = require('../utils/transaction');
const { sincronizarCoordenador } = require('./curso.model');

const PUBLIC_COLUMNS = ['id', 'siape', 'nome', 'email', 'perfil_id', 'curso_id'];

async function attachFuncoes(user) {
  if (!user) {
    return user;
  }

  const [[funcoes], [disciplinas], [cursos]] = await Promise.all([
    pool.query('SELECT funcao_id FROM usuarios_funcoes WHERE usuario_id = ?', [user.id]),
    pool.query('SELECT disciplina_id FROM usuarios_disciplinas WHERE usuario_id = ?', [user.id]),
    pool.query('SELECT id FROM cursos WHERE coordenador_id = ? ORDER BY id', [user.id])
  ]);

  return {
    ...user,
    funcaoIds: funcoes.map((row) => row.funcao_id),
    disciplinaIds: disciplinas.map((row) => row.disciplina_id),
    cursoIds: cursos.map((row) => row.id)
  };
}

// Consultas em lote (em vez de uma por usuário): funções, disciplinas e cursos coordenados vêm de uma vez.
async function findAll() {
  const [[rows], [funcoes], [disciplinas], [cursos]] = await Promise.all([
    pool.query(`SELECT ${PUBLIC_COLUMNS.join(', ')} FROM usuarios ORDER BY nome`),
    pool.query('SELECT usuario_id, funcao_id FROM usuarios_funcoes ORDER BY usuario_id, funcao_id'),
    pool.query('SELECT usuario_id, disciplina_id FROM usuarios_disciplinas ORDER BY usuario_id, disciplina_id'),
    pool.query('SELECT id, coordenador_id FROM cursos WHERE coordenador_id IS NOT NULL ORDER BY id')
  ]);

  const funcoesPorUsuario = new Map();
  for (const { usuario_id: usuarioId, funcao_id: funcaoId } of funcoes) {
    if (!funcoesPorUsuario.has(usuarioId)) funcoesPorUsuario.set(usuarioId, []);
    funcoesPorUsuario.get(usuarioId).push(funcaoId);
  }

  const disciplinasPorUsuario = new Map();
  for (const { usuario_id: usuarioId, disciplina_id: disciplinaId } of disciplinas) {
    if (!disciplinasPorUsuario.has(usuarioId)) disciplinasPorUsuario.set(usuarioId, []);
    disciplinasPorUsuario.get(usuarioId).push(disciplinaId);
  }

  const cursosPorUsuario = new Map();
  for (const { id: cursoId, coordenador_id: coordId } of cursos) {
    if (!cursosPorUsuario.has(coordId)) cursosPorUsuario.set(coordId, []);
    cursosPorUsuario.get(coordId).push(cursoId);
  }

  return rows.map((user) => ({
    ...user,
    funcaoIds: funcoesPorUsuario.get(user.id) ?? [],
    disciplinaIds: disciplinasPorUsuario.get(user.id) ?? [],
    cursoIds: cursosPorUsuario.get(user.id) ?? []
  }));
}

async function findBySiape(siape) {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_COLUMNS.join(', ')} FROM usuarios WHERE siape = ?`,
    [siape]
  );
  return attachFuncoes(rows[0] ?? null);
}

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
  return rows[0] ?? null;
}

// Inclui o hash da senha: uso restrito à autenticação.
async function findWithPasswordById(id) {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id]);
  return rows[0] ?? null;
}

// Dados da sessão do usuário: perfil, funções, disciplinas e cursos coordenados por nome.
async function findProfileBySiape(siape) {
  const [rows] = await pool.query(
    `SELECT u.id, u.siape, u.nome, u.email, p.id AS perfilId, p.nome AS perfilNome
     FROM usuarios u
     JOIN perfis p ON p.id = u.perfil_id
     WHERE u.siape = ?`,
    [siape]
  );

  const user = rows[0];
  if (!user) {
    return null;
  }

  const [[funcoes], [disciplinas], [cursos]] = await Promise.all([
    pool.query(
      `SELECT f.nome FROM usuarios_funcoes uf
       JOIN funcoes f ON f.id = uf.funcao_id
       WHERE uf.usuario_id = ? ORDER BY f.nome`,
      [user.id]
    ),
    pool.query(
      `SELECT d.nome FROM usuarios_disciplinas ud
       JOIN disciplinas d ON d.id = ud.disciplina_id
       WHERE ud.usuario_id = ? ORDER BY d.nome`,
      [user.id]
    ),
    pool.query('SELECT nome FROM cursos WHERE coordenador_id = ? ORDER BY nome', [user.id])
  ]);

  return {
    id: user.id,
    siape: user.siape,
    nome: user.nome,
    email: user.email,
    perfil: { id: user.perfilId, nome: user.perfilNome },
    funcoes: funcoes.map((row) => row.nome),
    disciplinas: disciplinas.map((row) => row.nome),
    cursosCoordenados: cursos.map((row) => row.nome)
  };
}

async function updatePassword(id, passwordHash) {
  await pool.query('UPDATE usuarios SET senha = ? WHERE id = ?', [passwordHash, id]);
}

async function setFuncoes(connection, usuarioId, funcaoIds) {
  await connection.query('DELETE FROM usuarios_funcoes WHERE usuario_id = ?', [usuarioId]);

  if (!funcaoIds || funcaoIds.length === 0) {
    return;
  }

  const values = [...new Set(funcaoIds)].map((funcaoId) => [usuarioId, funcaoId]);
  await connection.query('INSERT INTO usuarios_funcoes (usuario_id, funcao_id) VALUES ?', [values]);
}

async function addDisciplinas(connection, usuarioId, disciplinaIds) {
  if (!disciplinaIds || disciplinaIds.length === 0) {
    return;
  }

  const values = [...new Set(disciplinaIds)].map((disciplinaId) => [usuarioId, disciplinaId]);
  await connection.query('INSERT INTO usuarios_disciplinas (usuario_id, disciplina_id) VALUES ?', [values]);
}

async function setDisciplinas(connection, usuarioId, disciplinaIds) {
  await connection.query('DELETE FROM usuarios_disciplinas WHERE usuario_id = ?', [usuarioId]);

  if (!disciplinaIds || disciplinaIds.length === 0) {
    return;
  }

  const values = [...new Set(disciplinaIds)].map((disciplinaId) => [usuarioId, disciplinaId]);
  await connection.query('INSERT INTO usuarios_disciplinas (usuario_id, disciplina_id) VALUES ?', [values]);
}

async function setCursosCoordenados(connection, usuarioId, cursoIds) {
  const novosIds = [...new Set(cursoIds ?? [])];

  // Remove coordenação de cursos que não estão mais na lista.
  const [atuais] = await connection.query('SELECT id FROM cursos WHERE coordenador_id = ? FOR UPDATE', [usuarioId]);
  for (const c of atuais) {
    if (!novosIds.includes(c.id)) {
      await connection.query('UPDATE cursos SET coordenador_id = NULL WHERE id = ?', [c.id]);
      await sincronizarCoordenador(connection, c.id, usuarioId, null);
    }
  }

  if (novosIds.length > 0) {
    const [anteriores] = await connection.query('SELECT id, coordenador_id FROM cursos WHERE id IN (?) FOR UPDATE', [
      novosIds
    ]);
    await connection.query('UPDATE cursos SET coordenador_id = ? WHERE id IN (?)', [usuarioId, novosIds]);
    for (const curso of anteriores) {
      await sincronizarCoordenador(connection, curso.id, curso.coordenador_id, usuarioId);
    }
  }
}

// disciplinaIds (disciplinas lecionadas) e cursoIds (cursos coordenados) são usados no autocadastro e em Cadastros.
async function create(data) {
  const { siape, nome, email, passwordHash, perfilId, funcaoIds, disciplinaIds, cursoIds } = data;

  await withTransaction(async (connection) => {
    const [result] = await connection.query(
      `INSERT INTO usuarios (siape, nome, email, senha, perfil_id)
       VALUES (?, ?, ?, ?, ?)`,
      [siape, nome, email, passwordHash, perfilId]
    );

    await setFuncoes(connection, result.insertId, funcaoIds);
    await addDisciplinas(connection, result.insertId, disciplinaIds);

    if (cursoIds && cursoIds.length > 0) {
      await setCursosCoordenados(connection, result.insertId, cursoIds);
    }
  });

  return findBySiape(siape);
}

async function update(siape, data) {
  const existing = await findBySiape(siape);
  if (!existing) {
    return null;
  }

  const fieldMap = {
    nome: 'nome',
    email: 'email',
    passwordHash: 'senha',
    perfilId: 'perfil_id'
  };

  const columns = [];
  const values = [];

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      columns.push(`${column} = ?`);
      values.push(data[key]);
    }
  }

  await withTransaction(async (connection) => {
    if (columns.length > 0) {
      values.push(existing.id);
      await connection.query(`UPDATE usuarios SET ${columns.join(', ')} WHERE id = ?`, values);
    }

    if (data.funcaoIds !== undefined) {
      await setFuncoes(connection, existing.id, data.funcaoIds);
    }
    if (data.disciplinaIds !== undefined) {
      await setDisciplinas(connection, existing.id, data.disciplinaIds);
    }
    if (data.cursoIds !== undefined) {
      await setCursosCoordenados(connection, existing.id, data.cursoIds);
    }
  });

  return findBySiape(siape);
}

async function remove(siape) {
  const [result] = await pool.query('DELETE FROM usuarios WHERE siape = ?', [siape]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findBySiape,
  findByEmail,
  findWithPasswordById,
  findProfileBySiape,
  updatePassword,
  create,
  update,
  remove
};
