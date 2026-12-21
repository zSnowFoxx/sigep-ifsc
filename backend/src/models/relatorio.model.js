const pool = require('../config/database');

// Nomes para os relatórios em PDF: as listas das telas guardam só ids. Cada relatório usa só os
// ids das linhas que o usuário já pode ver, então estes mapas não ampliam a visibilidade.

async function mapa(sql, ids) {
  const unicos = [...new Set(ids.filter((id) => id !== null && id !== undefined))];
  if (unicos.length === 0) return new Map();
  const [rows] = await pool.query(sql, [unicos]);
  return new Map(rows.map((r) => [r.id, r]));
}

const alunosPorId = (ids) => mapa('SELECT id, nome, matricula FROM alunos WHERE id IN (?)', ids);

const usuariosPorId = (ids) => mapa('SELECT id, nome FROM usuarios WHERE id IN (?)', ids);

const turmasPorId = (ids) =>
  mapa(
    `SELECT t.id, t.nome, t.fase, c.nome AS curso, CONCAT(p.ano, '.', p.semestre) AS periodo
     FROM turmas t
     JOIN cursos c   ON c.id = t.curso_id
     JOIN periodos p ON p.id = t.periodo_id
     WHERE t.id IN (?)`,
    ids
  );

module.exports = { alunosPorId, usuariosPorId, turmasPorId };
