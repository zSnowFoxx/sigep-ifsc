// Controle de acesso por perfil (RBAC). Cada perfil tem um conjunto de permissões, gravado em
// perfis_permissoes e editado na tela "Perfis e Permissões". Este catálogo é a lista completa de
// permissões que o sistema conhece; as rotas exigem as chaves abaixo (middlewares/autorizar.js).
//
// `sensivel`: permissão que dá acesso administrativo ou a dados sigilosos. Um perfil com qualquer
// permissão sensível não aparece no autocadastro: a conta é criada por quem gerencia usuários.
// `somentePerfis`: dá acesso a conteúdo sigiloso e só pode ser concedida a esses perfis (por nome);
// a API recusa concedê-la a outro perfil e a ignora se estiver gravada para ele.
const EQUIPE_PEDAGOGICA = 'Equipe Pedagógica/NAE';
const PERMISSOES = [
  { chave: 'dashboard.ver', modulo: 'Dashboard', descricao: 'Ver o painel de risco acadêmico' },
  {
    chave: 'alunos.ver_todos',
    modulo: 'Dashboard',
    descricao: 'Ver todos os alunos, notas e indicadores do dashboard, mesmo sem coordenar o curso ou lecionar a disciplina'
  },

  {
    chave: 'conselhos.ver',
    modulo: 'Conselhos de Classe',
    descricao: 'Ver os conselhos em que foi convocado ou cujas turmas são do curso que coordena, e baixar as atas'
  },
  {
    chave: 'conselhos.ver_todos',
    modulo: 'Conselhos de Classe',
    descricao: 'Ver todos os conselhos, mesmo sem estar convocado'
  },
  {
    chave: 'conselhos.registrar',
    modulo: 'Conselhos de Classe',
    descricao: 'Registrar presença, demandas, registros docentes, pareceres, abonos e retificações'
  },
  {
    chave: 'conselhos.gerenciar',
    modulo: 'Conselhos de Classe',
    descricao:
      'Iniciar, encerrar, editar e excluir conselhos e registrar em nome de outro docente; criar e agendar só nas turmas dos cursos que coordena'
  },

  {
    chave: 'atendimentos.ver',
    modulo: 'Atendimentos (NAE)',
    descricao: 'Ver atendimentos individuais e o relato sigiloso',
    sensivel: true,
    somentePerfis: [EQUIPE_PEDAGOGICA]
  },
  {
    chave: 'atendimentos.registrar',
    modulo: 'Atendimentos (NAE)',
    descricao: 'Registrar, editar e excluir atendimentos',
    sensivel: true,
    somentePerfis: [EQUIPE_PEDAGOGICA]
  },

  {
    chave: 'encaminhamentos.ver',
    modulo: 'Encaminhamentos',
    descricao: 'Ver os encaminhamentos em que está envolvido (abriu, é responsável, registrou no histórico, foi convocado no conselho ou coordena o curso) e o histórico'
  },
  {
    chave: 'encaminhamentos.ver_todos',
    modulo: 'Encaminhamentos',
    descricao: 'Ver todos os encaminhamentos, mesmo sem estar envolvido'
  },
  {
    chave: 'encaminhamentos.registrar',
    modulo: 'Encaminhamentos',
    descricao: 'Abrir encaminhamentos, registrar relatos e alterar responsável, prazo e situação'
  },

  { chave: 'cadastros.ver', modulo: 'Cadastros', descricao: 'Ver a tela de cadastros institucionais' },
  {
    chave: 'cadastros.gerenciar',
    modulo: 'Cadastros',
    descricao: 'Criar, editar e excluir cursos, disciplinas, períodos, turmas, diários, alunos, matrículas e notas',
    sensivel: true
  },
  {
    chave: 'usuarios.gerenciar',
    modulo: 'Cadastros',
    descricao: 'Criar, editar e excluir contas de servidores',
    sensivel: true
  },
  {
    chave: 'importacao.executar',
    modulo: 'Importação',
    descricao: 'Importar planilhas de dados acadêmicos',
    sensivel: true
  },

  { chave: 'auditoria.ver', modulo: 'Administração', descricao: 'Consultar os logs de auditoria', sensivel: true },
  {
    chave: 'permissoes.gerenciar',
    modulo: 'Administração',
    descricao: 'Gerenciar perfis e as permissões de cada perfil',
    sensivel: true
  }
];

const CHAVES = new Set(PERMISSOES.map((p) => p.chave));
const RESTRICOES = new Map(PERMISSOES.filter((p) => p.somentePerfis).map((p) => [p.chave, p.somentePerfis]));

// A permissão pode ser concedida ao perfil com este nome?
const permitidaNoPerfil = (chave, nomePerfil) => !RESTRICOES.has(chave) || RESTRICOES.get(chave).includes(nomePerfil);
const SENSIVEIS = new Set(PERMISSOES.filter((p) => p.sensivel).map((p) => p.chave));

const BASE = [
  'dashboard.ver',
  'conselhos.ver',
  'conselhos.registrar',
  'encaminhamentos.ver',
  'encaminhamentos.registrar',
  'cadastros.ver'
];

// Matriz inicial, gravada na primeira vez que o sistema sobe com a tabela vazia (por nome do perfil).
// Depois disso, vale o que estiver no banco.
const PADRAO = {
  'Coordenador de Curso': [
    ...BASE,
    'conselhos.gerenciar',
    'cadastros.gerenciar',
    'usuarios.gerenciar',
    'importacao.executar',
    'auditoria.ver',
    'permissoes.gerenciar'
  ],
  'Equipe Pedagógica/NAE': [
    ...BASE,
    'alunos.ver_todos',
    'conselhos.gerenciar',
    'conselhos.ver_todos',
    'encaminhamentos.ver_todos',
    'atendimentos.ver',
    'atendimentos.registrar',
    'cadastros.gerenciar',
    'usuarios.gerenciar',
    'importacao.executar',
    'auditoria.ver',
    'permissoes.gerenciar'
  ],
  Professor: BASE,
  'Servidor Geral': BASE
};

// Mudanças no PADRAO feitas depois que a matriz já existia no banco. Na primeira subida com cada
// uma, os perfis indicados recebem a permissão uma única vez (o id fica registrado em
// perfis_permissoes_aplicadas); depois vale o que estiver na tela "Perfis e Permissões", e
// retirar a permissão não faz ela voltar. Os ids não mudam depois de publicados.
// Conteúdo de cada tabela no log de auditoria: a permissão que o libera. Quem não a tem vê o
// evento (quem, o quê, quando), sem os dados, e a busca por texto não olha dentro deles. Segue as
// regras de visibilidade das telas: o log não pode mostrar o que o perfil não veria nelas.
const SIGILOSAS = new Set(['atendimentos', 'atendimentos_sociais']);
const CONTEUDO_NO_LOG = {
  atendimentos: 'atendimentos.ver',
  atendimentos_sociais: 'atendimento_social.registrar',
  encaminhamentos: 'encaminhamentos.ver_todos',
  encaminhamentos_acompanhamento: 'encaminhamentos.ver_todos',
  conselhos_lista: 'conselhos.ver_todos',
  conselhos_demandas: 'conselhos.ver_todos',
  conselhos_deliberacoes: 'conselhos.ver_todos',
  conselhos_abonos: 'conselhos.ver_todos',
  conselhos_retificacoes: 'conselhos.ver_todos',
  registros_docentes: 'conselhos.ver_todos',
  alunos: 'alunos.ver_todos',
  matriculas: 'alunos.ver_todos',
  notas_frequencias: 'alunos.ver_todos'
};

const CONCESSOES = [
  { id: 'alunos.ver_todos', chave: 'alunos.ver_todos', perfis: ['Equipe Pedagógica/NAE'] },
  { id: 'conselhos.ver_todos', chave: 'conselhos.ver_todos', perfis: ['Equipe Pedagógica/NAE'] },
  { id: 'encaminhamentos.ver_todos', chave: 'encaminhamentos.ver_todos', perfis: ['Equipe Pedagógica/NAE'] },
  { id: 'permissoes.gerenciar:equipe', chave: 'permissoes.gerenciar', perfis: ['Equipe Pedagógica/NAE'] }
];

// Permissões que vêm da função do usuário (tabela funcoes), não do perfil. O Atendimento Social é
// exclusivo de quem tem a função Assistente Social, qualquer que seja o perfil; por isso fica fora
// do catálogo PERMISSOES e da matriz editável em "Perfis e Permissões".
const PERMISSOES_POR_FUNCAO = {
  'Assistente Social': ['atendimento_social.registrar']
};

module.exports = {
  PERMISSOES,
  CHAVES,
  SENSIVEIS,
  PADRAO,
  CONCESSOES,
  CONTEUDO_NO_LOG,
  SIGILOSAS,
  PERMISSOES_POR_FUNCAO,
  permitidaNoPerfil
};
