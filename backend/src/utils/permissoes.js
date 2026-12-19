// Perfis (por nome) que gerenciam usuários e cadastros-base (perfis, funções, cursos, disciplinas,
// períodos, turmas, diários, alunos, matrículas, notas e importação). GESTAO_PERFIS substitui a
// lista padrão, com os nomes separados por vírgula. Conselhos, atendimentos e encaminhamentos
// ficam abertos a todos os perfis.
const PERFIS_GESTAO = (process.env.GESTAO_PERFIS ?? 'Coordenador de Curso,Equipe Pedagógica/NAE')
  .split(',')
  .map((nome) => nome.trim())
  .filter(Boolean);

function podeGerenciarCadastros(perfilNome) {
  return PERFIS_GESTAO.includes(perfilNome);
}

module.exports = { PERFIS_GESTAO, podeGerenciarCadastros };
