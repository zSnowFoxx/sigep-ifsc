// Subquery com todos os IDs de cursos aos quais o usuário pertence:
// - coordena o curso (cursos.coordenador_id)
// - está vinculado diretamente (usuarios.curso_id)
// - leciona alguma disciplina do curso (usuarios_disciplinas)
// - possui diário em alguma turma do curso (diarios.professor_id)
function cursosDoUsuarioSubquery(usuarioId) {
  return {
    sql: `SELECT id FROM cursos WHERE coordenador_id = ?
          UNION
          SELECT curso_id FROM usuarios WHERE id = ? AND curso_id IS NOT NULL
          UNION
          SELECT d.curso_id FROM usuarios_disciplinas ud
          JOIN disciplinas d ON d.id = ud.disciplina_id
          WHERE ud.usuario_id = ?
          UNION
          SELECT t.curso_id FROM diarios di
          JOIN turmas t ON t.id = di.turma_id
          WHERE di.professor_id = ?`,
    params: [usuarioId, usuarioId, usuarioId, usuarioId]
  };
}

// Subquery com os IDs das turmas do usuário: a regra única de escopo acadêmico (alunos,
// matrículas, notas, diários, turmas e dashboard) para quem não tem alunos.ver_todos.
// - turmas dos cursos que coordena (cursos.coordenador_id, espelhado em usuarios.curso_id)
// - turmas em que tem diário (diarios.professor_id)
// - turmas com diário de uma disciplina que leciona (usuarios_disciplinas)
function turmasDoUsuarioSubquery(usuarioId) {
  return {
    sql: `SELECT t.id FROM turmas t JOIN cursos c ON c.id = t.curso_id WHERE c.coordenador_id = ?
          UNION
          SELECT t.id FROM turmas t JOIN usuarios u ON u.curso_id = t.curso_id WHERE u.id = ?
          UNION
          SELECT di.turma_id FROM diarios di WHERE di.professor_id = ?
          UNION
          SELECT di.turma_id FROM diarios di
          JOIN usuarios_disciplinas ud ON ud.disciplina_id = di.disciplina_id
          WHERE ud.usuario_id = ?`,
    params: [usuarioId, usuarioId, usuarioId, usuarioId]
  };
}

module.exports = { cursosDoUsuarioSubquery, turmasDoUsuarioSubquery };
