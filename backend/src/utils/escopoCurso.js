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

module.exports = { cursosDoUsuarioSubquery };
