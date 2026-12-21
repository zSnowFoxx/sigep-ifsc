// Especificação OpenAPI 3.0 da API do SIGEP, servida em /api/docs (Swagger UI) e
// /api/docs/openapi.json. O teste testes/openapi.test.js confere que toda rota do Express
// está documentada aqui e que nada documentado deixou de existir.

const { MODALIDADES: MODALIDADES_SOCIAIS, MOTIVOS: MOTIVOS_SOCIAIS } = require('../models/atendimentoSocial.model');

// ── Blocos reutilizáveis ─────────────────────────────────────────────────────

const ref = (nome) => ({ $ref: `#/components/schemas/${nome}` });
const texto = (descricao, extra = {}) => ({ type: 'string', description: descricao, ...extra });
const inteiro = (descricao, extra = {}) => ({ type: 'integer', description: descricao, ...extra });
const listaDeInteiros = (descricao) => ({ type: 'array', items: { type: 'integer' }, description: descricao });
const listaDeTextos = (descricao) => ({ type: 'array', items: { type: 'string' }, description: descricao });
const data = (descricao) => ({ type: 'string', format: 'date-time', description: descricao });
const booleano = (descricao) => ({ type: 'boolean', description: descricao });

const pathParam = (nome, descricao, schema = { type: 'integer', minimum: 1 }) => ({
  name: nome,
  in: 'path',
  required: true,
  description: descricao,
  schema
});
const queryParam = (nome, descricao, schema = { type: 'string' }) => ({ name: nome, in: 'query', required: false, description: descricao, schema });

const corpo = (schema) => ({ required: true, content: { 'application/json': { schema } } });

const respostaDados = (descricao, dados = { type: 'object' }) => ({
  description: descricao,
  content: {
    'application/json': {
      schema: { type: 'object', properties: { success: { type: 'boolean', example: true }, data: dados } }
    }
  }
});
const respostaMensagem = (descricao) => ({
  description: descricao,
  content: { 'application/json': { schema: ref('Mensagem') } }
});
const respostaPdf = (descricao) => ({
  description: descricao,
  content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } }
});
const erro = (descricao) => ({ description: descricao, content: { 'application/json': { schema: ref('Erro') } } });

const ERROS = {
  400: erro('Dados inválidos (a lista de problemas vem em `details`)'),
  401: erro('Token ausente, inválido ou expirado'),
  403: erro('O perfil não tem a permissão exigida ou o usuário não tem acesso a este registro'),
  404: erro('Registro não encontrado'),
  409: erro('Conflito com o estado atual (registro duplicado, conselho encerrado etc.)'),
  413: erro('Corpo da requisição acima do limite'),
  429: erro('Muitas solicitações: aguarde antes de pedir outro código')
};

const PUBLICA = { security: [] };

// Monta uma operação. `permissao` vira texto na descrição e a extensão x-permissao.
function op({ tag, resumo, descricao, permissao, publica = false, params = [], body, respostas, erros = [] }) {
  const linhas = [];
  if (descricao) linhas.push(descricao);
  if (publica) linhas.push('**Acesso:** público, sem token.');
  else if (permissao) linhas.push(`**Permissão:** ${permissao}`);
  else linhas.push('**Acesso:** qualquer usuário autenticado.');

  const errosDaOp = new Set(erros);
  if (!publica) errosDaOp.add(401);
  if (permissao) errosDaOp.add(403);
  if (body) errosDaOp.add(400);

  return {
    tags: [tag],
    summary: resumo,
    description: linhas.join('\n\n'),
    ...(publica ? PUBLICA : {}),
    ...(permissao ? { 'x-permissao': permissao } : {}),
    ...(params.length ? { parameters: params } : {}),
    ...(body ? { requestBody: corpo(body) } : {}),
    responses: {
      ...respostas,
      ...Object.fromEntries([...errosDaOp].sort().map((codigo) => [codigo, ERROS[codigo]]))
    }
  };
}

// CRUD padrão: GET lista, GET por id, POST, PUT e DELETE.
function crud({ tag, base, paramsBase = [], idParam = 'id', idDescricao, idSchema, nome, leitura, escrita, criar, atualizar, filtros = [], publicaLeitura = false, extras = {} }) {
  const id = pathParam(idParam, idDescricao ?? `ID ${nome.de}`, idSchema);
  const lerComum = { tag, permissao: leitura, publica: publicaLeitura };
  return {
    [base]: {
      get: op({ ...lerComum, resumo: `Lista ${nome.plural}`, params: [...paramsBase, ...filtros], respostas: { 200: respostaDados(`Lista ${nome.de}`, { type: 'array', items: { type: 'object' } }) }, ...extras.listar }),
      post: op({ tag, permissao: escrita, resumo: `Cria ${nome.um}`, params: paramsBase, body: criar, respostas: { 201: respostaDados(`${nome.singular} criado(a)`) }, erros: [409], ...extras.criar })
    },
    [`${base}/{${idParam}}`]: {
      get: op({ ...lerComum, resumo: `Busca ${nome.um}`, params: [...paramsBase, id], respostas: { 200: respostaDados(`${nome.singular}`) }, erros: [404], ...extras.buscar }),
      put: op({ tag, permissao: escrita, resumo: `Atualiza ${nome.um}`, descricao: 'Envie só os campos a alterar (ao menos um).', params: [...paramsBase, id], body: atualizar ?? semObrigatorios(criar), respostas: { 200: respostaDados(`${nome.singular} atualizado(a)`) }, erros: [404, 409], ...extras.atualizar }),
      delete: op({ tag, permissao: escrita, resumo: `Exclui ${nome.um}`, params: [...paramsBase, id], respostas: { 204: { description: 'Excluído' } }, erros: [404, 409], ...extras.excluir })
    }
  };
}

// Mesmo schema, sem campos obrigatórios (atualização parcial).
const semObrigatorios = (schema) => ({ ...schema, required: undefined });

// ── Schemas de entrada ───────────────────────────────────────────────────────

const schemas = {
  Mensagem: {
    type: 'object',
    properties: { success: { type: 'boolean', example: true }, message: { type: 'string' } }
  },
  Erro: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      message: { type: 'string', example: 'Dados inválidos' },
      details: { type: 'array', items: { type: 'string' }, example: ['nome é obrigatório e deve ter no máximo 150 caracteres'] }
    }
  },
  UsuarioSessao: {
    type: 'object',
    description: 'Usuário autenticado, com o perfil e a lista de permissões efetivas.',
    properties: {
      siape: { type: 'string' },
      name: { type: 'string' },
      email: { type: 'string' },
      role: { type: 'string', example: 'Equipe Pedagógica/NAE' },
      permissoes: { type: 'array', items: { type: 'string' }, example: ['dashboard.ver', 'conselhos.ver'] }
    }
  },
  Login: {
    type: 'object',
    required: ['email', 'senha'],
    properties: { email: texto('E-mail institucional', { format: 'email', example: 'servidor@ifsc.edu.br' }), senha: texto('Senha', { format: 'password' }) }
  },
  Cadastro: {
    type: 'object',
    required: ['siape', 'nome', 'email', 'senha', 'perfilId'],
    properties: {
      siape: texto('SIAPE (até 7 caracteres)', { maxLength: 7 }),
      nome: texto('Nome completo', { maxLength: 150 }),
      email: texto('E-mail do domínio @ifsc.edu.br', { format: 'email' }),
      senha: texto('Ao menos 8 caracteres, 1 número e 1 caractere especial', { format: 'password', minLength: 8 }),
      perfilId: inteiro('Perfil de acesso'),
      funcaoIds: listaDeInteiros('Funções existentes'),
      funcoes: listaDeTextos('Nomes de funções a criar (até 150 caracteres cada)'),
      disciplinaIds: listaDeInteiros('Disciplinas que leciona'),
      cursoIds: listaDeInteiros('Cursos aos quais está vinculado')
    }
  },
  Usuario: {
    type: 'object',
    required: ['siape', 'nome', 'email', 'senha', 'perfilId'],
    properties: {
      siape: texto('SIAPE (até 7 caracteres; não pode ser alterado)', { maxLength: 7 }),
      nome: texto('Nome completo', { maxLength: 150 }),
      email: texto('E-mail', { format: 'email' }),
      senha: texto('Ao menos 6 caracteres', { format: 'password', minLength: 6 }),
      perfilId: inteiro('Perfil de acesso'),
      funcaoIds: listaDeInteiros('Funções'),
      disciplinaIds: listaDeInteiros('Disciplinas que leciona'),
      cursoIds: listaDeInteiros('Cursos vinculados')
    }
  },
  Nome100: { type: 'object', required: ['nome'], properties: { nome: texto('Nome', { maxLength: 100 }) } },
  Nome150: { type: 'object', required: ['nome'], properties: { nome: texto('Nome', { maxLength: 150 }) } },
  Curso: {
    type: 'object',
    required: ['codigo', 'nome'],
    properties: {
      codigo: texto('Código', { maxLength: 20 }),
      nome: texto('Nome', { maxLength: 150 }),
      tipo: texto('Tipo (ex.: Técnico)', { maxLength: 50 }),
      grau: texto('Grau', { maxLength: 50 }),
      modalidade: texto('Modalidade', { maxLength: 50 }),
      ppc: texto('PPC', { maxLength: 40 }),
      fases: inteiro('Quantidade de fases'),
      coordenadorId: inteiro('Usuário coordenador do curso')
    }
  },
  EquipePedagogica: {
    type: 'object',
    required: ['periodoId', 'usuarioIds'],
    properties: { periodoId: inteiro('Período letivo', { minimum: 1 }), usuarioIds: listaDeInteiros('Servidores da equipe pedagógica do curso no período') }
  },
  Disciplina: {
    type: 'object',
    required: ['codigo', 'nome', 'cursoId'],
    properties: {
      sigla: texto('Sigla', { maxLength: 20 }),
      codigo: texto('Código', { maxLength: 20 }),
      nome: texto('Nome', { maxLength: 150 }),
      cargaHoraria: texto('Carga horária', { maxLength: 10 }),
      faseOferta: texto('Fase de oferta', { maxLength: 20 }),
      cursoId: inteiro('Curso'),
      usuarioIds: listaDeInteiros('Docentes da disciplina')
    }
  },
  Periodo: {
    type: 'object',
    required: ['ano', 'semestre'],
    properties: {
      ano: texto('Ano com 4 dígitos', { pattern: '^\\d{4}$', example: '2026' }),
      semestre: texto('Semestre', { enum: ['1', '2'] }),
      ativo: booleano('Período ativo (o padrão das telas)')
    }
  },
  Turma: {
    type: 'object',
    required: ['nome', 'cursoId', 'periodoId', 'fase'],
    properties: {
      nome: texto('Nome', { maxLength: 100 }),
      cursoId: inteiro('Curso'),
      periodoId: inteiro('Período letivo'),
      fase: inteiro('Fase (de 1 até as fases do curso)', { minimum: 1, maximum: 255 })
    }
  },
  Diario: {
    type: 'object',
    required: ['codigo', 'disciplinaId', 'turmaId', 'professorId'],
    properties: {
      codigo: texto('Código', { maxLength: 30 }),
      disciplinaId: inteiro('Disciplina'),
      turmaId: inteiro('Turma'),
      professorId: inteiro('Professor responsável'),
      cargaHoraria: texto('Carga horária', { maxLength: 10 }),
      aulasPrevistas: inteiro('Aulas previstas', { minimum: 0 })
    }
  },
  Aluno: {
    type: 'object',
    required: ['matricula', 'nome'],
    properties: {
      matricula: texto('Matrícula', { maxLength: 20 }),
      nome: texto('Nome', { maxLength: 150 }),
      email: texto('E-mail', { format: 'email', maxLength: 150 }),
      status: texto('Situação', { enum: ['Ativo', 'Inativo'] }),
      turmaIds: listaDeInteiros('Turmas em que está matriculado')
    }
  },
  Matricula: {
    type: 'object',
    required: ['alunoId', 'turmaId'],
    properties: { alunoId: inteiro('Aluno'), turmaId: inteiro('Turma') }
  },
  NotaFrequencia: {
    type: 'object',
    required: ['matriculaId', 'diarioId'],
    properties: {
      matriculaId: inteiro('Matrícula do aluno na turma'),
      diarioId: inteiro('Diário (disciplina na turma)'),
      media: { type: 'number', minimum: 0, maximum: 10, description: 'Média parcial' },
      infrequencia: { type: 'number', minimum: 0, maximum: 100, description: 'Percentual de faltas' },
      presencas: inteiro('Presenças', { minimum: 0 }),
      faltasJustificadas: inteiro('Faltas justificadas', { minimum: 0 }),
      faltasNaoJustificadas: inteiro('Faltas não justificadas', { minimum: 0 })
    }
  },
  Permissoes: {
    type: 'object',
    required: ['permissoes'],
    properties: { permissoes: listaDeTextos('Chaves de permissão do perfil (substitui a lista atual)') }
  },
  Importacao: {
    type: 'object',
    required: ['arquivo', 'linhas'],
    properties: {
      arquivo: texto('Nome do arquivo (.csv, .xlsx, .xls ou .ods)', { maxLength: 255 }),
      linhas: { type: 'array', maxItems: 50000, items: { type: 'array', items: { type: 'string' } }, description: 'Linhas da planilha, com as células em texto' },
      tamanho: inteiro('Tamanho do arquivo em bytes (até 4 MB)')
    }
  },
  Conselho: {
    type: 'object',
    required: ['nome', 'tipo'],
    properties: {
      nome: texto('Nome', { maxLength: 255 }),
      tipo: inteiro('1 = intermediário, 2 = final, 3 = pré-conselho', { enum: [1, 2, 3] }),
      status: texto('Situação', { enum: ['agendado', 'em_andamento', 'encerrado'] }),
      conselhoOrigemId: inteiro('Conselho de origem (o intermediário de um final)'),
      dataRealizacao: data('Data e hora da reunião'),
      modalidade: texto('Modalidade da reunião', { enum: ['presencial', 'remoto', 'hibrido'] }),
      local: texto('Local (obrigatório na reunião presencial ou híbrida)', { maxLength: 255 }),
      linkReuniao: texto('Link da sala virtual (obrigatório na reunião remota ou híbrida)', { format: 'uri', maxLength: 500 }),
      turmaIds: listaDeInteiros('Turmas do conselho'),
      servidores: {
        type: 'array',
        description: 'Participantes convocados',
        items: { type: 'object', required: ['usuarioId'], properties: { usuarioId: { type: 'integer' }, presente: { type: 'boolean' } } }
      }
    }
  },
  Demanda: {
    type: 'object',
    required: ['turmaId'],
    properties: {
      turmaId: inteiro('Turma'),
      alunoRepresentanteId: inteiro('Aluno representante da turma'),
      sinteseDiagnostico: texto('Síntese do diagnóstico'),
      registrosObservacoes: texto('Registros e observações'),
      pontosPositivos: listaDeTextos('Pontos positivos'),
      dificuldadesApontadas: listaDeTextos('Dificuldades apontadas'),
      demandasGerais: {
        type: 'array',
        items: { type: 'object', required: ['situacao'], properties: { situacao: { type: 'string' }, gravidade: { type: 'string', enum: ['nao-urgente', 'urgente', 'critica'] } } }
      }
    }
  },
  RegistroDocente: {
    type: 'object',
    required: ['alunoId', 'titulo', 'categoria', 'registro'],
    properties: {
      alunoId: inteiro('Aluno (precisa estar numa turma do conselho)'),
      docenteId: inteiro('Docente relatante (só com conselhos.gerenciar; sem ela, é o usuário autenticado)'),
      turmaId: inteiro('Turma (omita para usar a turma do aluno)'),
      titulo: texto('Título', { maxLength: 255 }),
      categoria: texto('Categoria', { maxLength: 80 }),
      registro: texto('Relato'),
      encaminhamentoId: inteiro('Encaminhamento vinculado')
    }
  },
  Deliberacao: {
    type: 'object',
    required: ['alunoId', 'alteracoesRealizadas'],
    properties: {
      alunoId: inteiro('Aluno'),
      turmaId: inteiro('Turma (omita para usar a turma do aluno)'),
      alteracoesRealizadas: texto('Deliberação / alterações realizadas'),
      riscoEvasao: booleano('Aluno com risco de evasão')
    }
  },
  Abono: {
    type: 'object',
    required: ['notaFrequenciaId', 'horas', 'tipo'],
    properties: {
      notaFrequenciaId: inteiro('Registro de nota e frequência'),
      horas: inteiro('Horas abonadas', { minimum: 1 }),
      tipo: texto('Motivo', { enum: ['Atestado Médico', 'Luto', 'Serviço Militar', 'Representação Discente', 'Decisão do Conselho'] }),
      fundamentacao: texto('Fundamentação')
    }
  },
  Retificacao: {
    type: 'object',
    required: ['mediaRetificada'],
    properties: { mediaRetificada: { type: 'number', minimum: 0, maximum: 10, description: 'Nova média' } }
  },
  Assinatura: {
    type: 'object',
    required: ['senha'],
    properties: { senha: texto('Senha do usuário, para confirmar a assinatura eletrônica', { format: 'password' }) }
  },
  RespostaPreConselho: {
    type: 'object',
    required: ['turmaId', 'dificuldadeIrAulas', 'dificuldadesSemestre', 'dedicacao', 'resolucaoDuvidas', 'avaliacoesRefletem', 'fatoresPositivos', 'participacaoTurma', 'infraestruturaNota', 'atendimentoNota'],
    properties: {
      turmaId: inteiro('Turma do estudante'),
      anoIngresso: texto('Ano de ingresso no curso'),
      faseAtual: texto('Fase atual'),
      dificuldadeIrAulas: texto('Dificuldade para vir às aulas'),
      dificuldadesSemestre: listaDeTextos('Dificuldades no semestre (ao menos uma)'),
      dificuldadesOutro: texto('Outra dificuldade'),
      dedicacao: texto('Dedicação ao curso'),
      resolucaoDuvidas: listaDeTextos('Como resolve as dúvidas (ao menos uma)'),
      resolucaoDuvidasOutro: texto('Outra forma de resolver dúvidas'),
      avaliacoesRefletem: texto('Se as avaliações refletem o aprendizado'),
      fatoresPositivos: listaDeTextos('Fatores positivos (ao menos um)'),
      destaquePositivo: texto('Destaque positivo'),
      participacaoTurma: texto('Participação da turma'),
      infraestruturaNota: texto('Avaliação da infraestrutura'),
      infraestruturaDetalhes: texto('Detalhes sobre a infraestrutura'),
      atendimentoNota: texto('Avaliação do atendimento'),
      atendimentoDetalhes: texto('Detalhes sobre o atendimento'),
      observacoesFinais: texto('Observações finais')
    }
  },
  Atendimento: {
    type: 'object',
    required: ['alunoId', 'motivo', 'relato'],
    properties: {
      alunoId: inteiro('Aluno'),
      turmaId: inteiro('Turma (omita para usar a turma do aluno)'),
      servidorId: inteiro('Servidor que atendeu'),
      dataAtendimento: data('Data do atendimento'),
      motivo: texto('Motivo', { maxLength: 80 }),
      formaContato: texto('Forma de contato', { maxLength: 80 }),
      relato: texto('Relato (sigiloso)')
    }
  },
  AtendimentoSocial: {
    type: 'object',
    required: ['alunoId', 'dataAtendimento', 'modalidade', 'motivo', 'descricao'],
    properties: {
      alunoId: inteiro('Aluno (o curso, o semestre e a matrícula vêm do cadastro do aluno)'),
      dataAtendimento: texto('Data do atendimento (AAAA-MM-DD, não futura)', { format: 'date' }),
      modalidade: texto('Modalidade do atendimento', { enum: MODALIDADES_SOCIAIS }),
      motivo: texto('Motivo principal', { enum: MOTIVOS_SOCIAIS }),
      motivoOutro: texto('Qual o motivo, quando o motivo é "Outros"', { maxLength: 255 }),
      descricao: texto('Descrição da demanda (só a assistente social vê)'),
      duvidas: texto('Dúvidas (só a assistente social vê)')
    }
  },
  Encaminhamento: {
    type: 'object',
    required: ['alunoId', 'titulo', 'categoria'],
    properties: {
      alunoId: inteiro('Aluno (precisa estar no escopo do usuário)'),
      turmaId: inteiro('Turma (omita para usar a turma do aluno)'),
      conselhoId: inteiro('Conselho de origem'),
      titulo: texto('Título', { maxLength: 255 }),
      categoria: texto('Categoria', { maxLength: 80 }),
      origem: texto('Origem', { maxLength: 80 }),
      servidorResponsavelId: inteiro('Servidor responsável'),
      descricaoInicial: texto('Descrição inicial'),
      status: texto('Situação', { enum: ['pendente', 'em-andamento', 'finalizado'] }),
      urgente: booleano('Urgente'),
      prazo: texto('Prazo (AAAA-MM-DD)', { format: 'date' })
    }
  },
  Acompanhamento: {
    type: 'object',
    required: ['relato'],
    properties: {
      tipo: texto('Tipo do registro', { enum: ['criacao', 'triagem', 'relato', 'conclusao'] }),
      relato: texto('Relato do acompanhamento')
    }
  }
};

// ── Filtros reutilizados ─────────────────────────────────────────────────────

const conselhoIdQuery = queryParam(
  'conselhoId',
  'Abre os dados das turmas deste conselho (exige conselhos.ver_todos ou vínculo com o conselho)',
  { type: 'integer', minimum: 1 }
);
const filtrosPainel = [
  queryParam('periodo', 'Período letivo (ex.: 2026.1)'),
  queryParam('curso', 'Curso'),
  queryParam('fase', 'Fase (ex.: 2ª Fase)'),
  queryParam('turma', 'Turma'),
  queryParam('disciplina', 'Disciplina')
];
const ESCOPO =
  'Sem `alunos.ver_todos`, só os dados das turmas do usuário: cursos que coordena, curso em que está lotado e turmas em que tem diário ou leciona a disciplina.';

// ── Caminhos ────────────────────────────────────────────────────────────────

const conselhoId = pathParam('conselhoId', 'ID do conselho');
const RELATORIO = 'Gerado no padrão visual da ata, com as mesmas regras de visibilidade da tela; a emissão fica no log de auditoria (ação RELATORIO).';
const SOCIAL = '`atendimento_social.registrar` (vem da função Assistente Social, não do perfil)';
const VINCULO = 'Sem `conselhos.ver_todos`, só conselhos aos quais o usuário está vinculado (convocado ou coordenador de um curso das turmas).';
const ESCRITA_CONSELHO = 'Leitura: `conselhos.ver`; escrita: `conselhos.registrar`. Depois do encerramento do conselho, só leitura.';

const paths = {
  // Raiz e saúde
  '/': { get: op({ tag: 'Sistema', publica: true, resumo: 'Identificação da API', respostas: { 200: { description: 'Nome e versão da API' } } }) },
  '/api/health': { get: op({ tag: 'Sistema', publica: true, resumo: 'Verifica se o backend está no ar', respostas: { 200: { description: 'Backend em execução' } } }) },

  // Autenticação
  '/api/auth/login': {
    post: op({
      tag: 'Autenticação',
      publica: true,
      resumo: 'Entra no sistema',
      descricao: 'Devolve o token JWT, que deve ir no cabeçalho `Authorization: Bearer <token>` das demais chamadas.',
      body: ref('Login'),
      respostas: { 200: respostaDados('Token e usuário', { type: 'object', properties: { token: { type: 'string' }, user: ref('UsuarioSessao') } }) },
      erros: [401]
    })
  },
  '/api/auth/otp': {
    post: op({ tag: 'Autenticação', publica: true, resumo: 'Envia o código de verificação do autocadastro', body: { type: 'object', required: ['email'], properties: { email: texto('E-mail @ifsc.edu.br', { format: 'email' }) } }, respostas: { 200: respostaMensagem('Código enviado por e-mail') }, erros: [409, 429] })
  },
  '/api/auth/otp/verify': {
    post: op({ tag: 'Autenticação', publica: true, resumo: 'Confere o código de verificação', body: { type: 'object', required: ['email', 'codigo'], properties: { email: texto('E-mail', { format: 'email' }), codigo: texto('Código de 6 dígitos', { pattern: '^\\d{6}$' }) } }, respostas: { 200: respostaMensagem('Código verificado') } })
  },
  '/api/auth/register': {
    post: op({ tag: 'Autenticação', publica: true, resumo: 'Autocadastro de servidor', descricao: 'Exige o e-mail verificado antes por /auth/otp.', body: ref('Cadastro'), respostas: { 201: respostaDados('Usuário criado') }, erros: [409] })
  },
  '/api/auth/forgot-password': {
    post: op({ tag: 'Autenticação', publica: true, resumo: 'Envia o código para redefinir a senha', body: { type: 'object', required: ['email'], properties: { email: texto('E-mail', { format: 'email' }) } }, respostas: { 200: respostaMensagem('Código enviado') }, erros: [429] })
  },
  '/api/auth/reset-password': {
    post: op({ tag: 'Autenticação', publica: true, resumo: 'Redefine a senha com o código recebido', body: { type: 'object', required: ['email', 'codigo', 'novaSenha'], properties: { email: texto('E-mail', { format: 'email' }), codigo: texto('Código de 6 dígitos'), novaSenha: texto('Ao menos 8 caracteres, 1 número e 1 caractere especial', { format: 'password' }) } }, respostas: { 200: respostaMensagem('Senha redefinida') } })
  },
  '/api/auth/logout': { post: op({ tag: 'Autenticação', resumo: 'Sai do sistema (registra no log)', respostas: { 204: { description: 'Sessão encerrada' } } }) },
  '/api/auth/me': { get: op({ tag: 'Autenticação', resumo: 'Usuário autenticado e suas permissões', respostas: { 200: respostaDados('Usuário', ref('UsuarioSessao')) } }) },
  '/api/auth/change-password': {
    post: op({ tag: 'Autenticação', resumo: 'Altera a própria senha', body: { type: 'object', required: ['senhaAtual', 'novaSenha'], properties: { senhaAtual: texto('Senha atual', { format: 'password' }), novaSenha: texto('Ao menos 8 caracteres, 1 número e 1 caractere especial', { format: 'password' }) } }, respostas: { 200: respostaMensagem('Senha alterada') } })
  },

  // Pré-Conselho público
  '/api/pre-conselho/{token}': {
    get: op({ tag: 'Pré-Conselho público', publica: true, resumo: 'Dados do formulário anônimo', params: [pathParam('token', 'Token do link público', { type: 'string' })], respostas: { 200: respostaDados('Nome do conselho, período e turmas') }, erros: [404] })
  },
  '/api/pre-conselho/{token}/respostas': {
    post: op({ tag: 'Pré-Conselho público', publica: true, resumo: 'Envia uma resposta anônima', descricao: 'Não grava identidade, matrícula nem IP do estudante.', params: [pathParam('token', 'Token do link público', { type: 'string' })], body: ref('RespostaPreConselho'), respostas: { 201: respostaMensagem('Resposta registrada') }, erros: [404, 409] })
  },

  // Cadastros com leitura pública (usados no autocadastro)
  ...crud({ tag: 'Perfis', base: '/api/perfis', nome: { plural: 'os perfis', de: 'do perfil', um: 'um perfil', singular: 'Perfil' }, publicaLeitura: true, escrita: '`permissoes.gerenciar`', criar: ref('Nome100') }),
  ...crud({ tag: 'Funções', base: '/api/funcoes', nome: { plural: 'as funções', de: 'da função', um: 'uma função', singular: 'Função' }, publicaLeitura: true, escrita: '`usuarios.gerenciar`', criar: ref('Nome150') }),
  ...crud({
    tag: 'Cursos',
    base: '/api/cursos',
    nome: { plural: 'os cursos', de: 'do curso', um: 'um curso', singular: 'Curso' },
    publicaLeitura: true,
    escrita: '`cadastros.gerenciar`',
    criar: ref('Curso'),
    extras: { listar: { descricao: `Leitura pública (autocadastro). Com token: ${ESCOPO}` } }
  }),
  '/api/cursos/equipe-pedagogica': {
    get: op({
      tag: 'Cursos',
      resumo: 'Equipe pedagógica vinculada a cada curso',
      descricao: 'Lista nome, SIAPE e e-mail dos servidores, por isso exige login.',
      params: [queryParam('periodoId', 'Período letivo', { type: 'integer', minimum: 1 }), queryParam('cursoId', 'Curso', { type: 'integer', minimum: 1 })],
      respostas: { 200: respostaDados('Vínculos curso × servidor', { type: 'array', items: { type: 'object' } }) }
    })
  },
  '/api/cursos/{id}/equipe-pedagogica': {
    put: op({ tag: 'Cursos', permissao: '`cadastros.gerenciar`', resumo: 'Define a equipe pedagógica do curso no período', params: [pathParam('id', 'ID do curso')], body: ref('EquipePedagogica'), respostas: { 200: respostaDados('Vínculos atualizados', { type: 'array', items: { type: 'object' } }) }, erros: [404] })
  },
  ...crud({ tag: 'Disciplinas', base: '/api/disciplinas', nome: { plural: 'as disciplinas', de: 'da disciplina', um: 'uma disciplina', singular: 'Disciplina' }, publicaLeitura: true, escrita: '`cadastros.gerenciar`', criar: ref('Disciplina'), extras: { listar: { descricao: `Leitura pública (autocadastro). Com token: ${ESCOPO}` } } }),

  // Permissões e notificações
  '/api/permissoes': {
    get: op({ tag: 'Permissões', permissao: '`permissoes.gerenciar`', resumo: 'Catálogo de permissões e a matriz por perfil', respostas: { 200: respostaDados('Permissões e perfis') } })
  },
  '/api/permissoes/perfis/{perfilId}': {
    put: op({
      tag: 'Permissões',
      permissao: '`permissoes.gerenciar`',
      resumo: 'Define as permissões de um perfil',
      descricao: '`atendimentos.ver` e `atendimentos.registrar` só podem ser dadas ao perfil Equipe Pedagógica/NAE.',
      params: [pathParam('perfilId', 'ID do perfil')],
      body: ref('Permissoes'),
      respostas: { 200: respostaDados('Permissões do perfil') },
      erros: [404]
    })
  },
  '/api/notificacoes': { get: op({ tag: 'Notificações', resumo: 'Notificações do usuário (as 30 mais recentes)', respostas: { 200: respostaDados('Notificações e total não lido') } }) },
  '/api/notificacoes/marcar-todas-lidas': { patch: op({ tag: 'Notificações', resumo: 'Marca todas como lidas', respostas: { 204: { description: 'Marcadas' } } }) },
  '/api/notificacoes/{id}/lida': { patch: op({ tag: 'Notificações', resumo: 'Marca uma notificação como lida', params: [pathParam('id', 'ID da notificação')], respostas: { 204: { description: 'Marcada' } }, erros: [404] }) },

  // Usuários
  ...crud({
    tag: 'Usuários',
    base: '/api/users',
    idParam: 'siape',
    idDescricao: 'SIAPE do usuário',
    idSchema: { type: 'string', maxLength: 7 },
    nome: { plural: 'os usuários', de: 'do usuário', um: 'um usuário', singular: 'Usuário' },
    escrita: '`usuarios.gerenciar` (sem ela, cada um altera os próprios dados, exceto perfil, funções e senha)',
    criar: ref('Usuario'),
    extras: { criar: { permissao: '`usuarios.gerenciar`' }, excluir: { permissao: '`usuarios.gerenciar`' } }
  }),
  '/api/users/{siape}/profile': {
    get: op({ tag: 'Usuários', resumo: 'Perfil completo do usuário (funções, cursos e disciplinas)', params: [pathParam('siape', 'SIAPE do usuário', { type: 'string' })], respostas: { 200: respostaDados('Perfil do usuário') }, erros: [404] })
  },

  // Cadastros acadêmicos: leitura autenticada (com escopo), escrita com cadastros.gerenciar
  ...crud({ tag: 'Períodos', base: '/api/periodos', nome: { plural: 'os períodos letivos', de: 'do período', um: 'um período letivo', singular: 'Período' }, escrita: '`cadastros.gerenciar`', criar: ref('Periodo') }),
  ...crud({ tag: 'Turmas', base: '/api/turmas', nome: { plural: 'as turmas', de: 'da turma', um: 'uma turma', singular: 'Turma' }, escrita: '`cadastros.gerenciar`', criar: ref('Turma'), extras: { listar: { descricao: ESCOPO } } }),
  ...crud({ tag: 'Diários', base: '/api/diarios', nome: { plural: 'os diários', de: 'do diário', um: 'um diário', singular: 'Diário' }, escrita: '`cadastros.gerenciar`', criar: ref('Diario'), extras: { listar: { descricao: ESCOPO } } }),
  ...crud({ tag: 'Alunos', base: '/api/alunos', nome: { plural: 'os alunos', de: 'do aluno', um: 'um aluno', singular: 'Aluno' }, escrita: '`cadastros.gerenciar`', criar: ref('Aluno'), filtros: [conselhoIdQuery], extras: { listar: { descricao: ESCOPO }, buscar: { params: [pathParam('id', 'ID do aluno'), conselhoIdQuery] } } }),
  ...crud({ tag: 'Matrículas', base: '/api/matriculas', nome: { plural: 'as matrículas', de: 'da matrícula', um: 'uma matrícula', singular: 'Matrícula' }, escrita: '`cadastros.gerenciar`', criar: ref('Matricula'), filtros: [conselhoIdQuery], extras: { listar: { descricao: ESCOPO } } }),
  ...crud({ tag: 'Notas e frequências', base: '/api/notas-frequencias', nome: { plural: 'as notas e frequências', de: 'do registro', um: 'um registro de nota e frequência', singular: 'Registro' }, escrita: '`cadastros.gerenciar`', criar: ref('NotaFrequencia'), filtros: [conselhoIdQuery], extras: { listar: { descricao: ESCOPO } } }),

  // Importação
  '/api/importacoes/conselho/previa': {
    post: op({ tag: 'Importação', permissao: '`importacao.executar`', resumo: 'Simula a importação da planilha do conselho', descricao: 'Valida e mostra o que seria criado ou alterado, sem gravar nada. Corpo de até 4 MB.', body: ref('Importacao'), respostas: { 200: respostaDados('Relatório da simulação') }, erros: [413] })
  },
  '/api/importacoes/conselho': {
    post: op({ tag: 'Importação', permissao: '`importacao.executar`', resumo: 'Importa a planilha do conselho', descricao: 'Grava alunos, matrículas, diários e notas. Corpo de até 4 MB.', body: ref('Importacao'), respostas: { 200: respostaDados('Relatório da importação') }, erros: [413] })
  },

  // Conselhos
  '/api/conselhos': {
    get: op({ tag: 'Conselhos', permissao: '`conselhos.ver`', resumo: 'Lista os conselhos', descricao: VINCULO, respostas: { 200: respostaDados('Conselhos', { type: 'array', items: { type: 'object' } }) } }),
    post: op({ tag: 'Conselhos', permissao: '`conselhos.gerenciar`', resumo: 'Cria um conselho', descricao: 'Só nas turmas dos cursos que o usuário coordena. Envia a convocação por e-mail aos participantes.', body: ref('Conselho'), respostas: { 201: respostaDados('Conselho criado') }, erros: [409] })
  },
  '/api/conselhos/{id}': {
    get: op({ tag: 'Conselhos', permissao: '`conselhos.ver`', resumo: 'Busca um conselho', descricao: VINCULO, params: [pathParam('id', 'ID do conselho')], respostas: { 200: respostaDados('Conselho') }, erros: [404] }),
    put: op({
      tag: 'Conselhos',
      permissao: '`conselhos.gerenciar` (com `conselhos.registrar`, só a lista de presença em `servidores`)',
      resumo: 'Atualiza um conselho',
      descricao: `Envie só os campos a alterar. ${VINCULO}`,
      params: [pathParam('id', 'ID do conselho')],
      body: semObrigatorios(ref('Conselho')),
      respostas: { 200: respostaDados('Conselho atualizado') },
      erros: [404, 409]
    }),
    delete: op({ tag: 'Conselhos', permissao: '`conselhos.gerenciar`', resumo: 'Exclui um conselho', params: [pathParam('id', 'ID do conselho')], respostas: { 204: { description: 'Excluído' } }, erros: [404] })
  },
  '/api/conselhos/{id}/ata': {
    get: op({ tag: 'Conselhos', permissao: '`conselhos.ver`', resumo: 'Baixa a ata do conselho em PDF', descricao: VINCULO, params: [pathParam('id', 'ID do conselho')], respostas: { 200: respostaPdf('Ata em PDF') }, erros: [404] })
  },

  // Demandas por turma
  '/api/conselhos/{conselhoId}/demandas': {
    get: op({ tag: 'Conselhos · demandas', permissao: '`conselhos.ver`', resumo: 'Demandas das turmas do conselho', descricao: VINCULO, params: [conselhoId], respostas: { 200: respostaDados('Demandas', { type: 'array', items: { type: 'object' } }) } }),
    post: op({ tag: 'Conselhos · demandas', permissao: '`conselhos.registrar`', resumo: 'Registra as demandas de uma turma', descricao: ESCRITA_CONSELHO, params: [conselhoId], body: ref('Demanda'), respostas: { 201: respostaDados('Demandas da turma') }, erros: [409] })
  },
  '/api/conselhos/{conselhoId}/demandas/{turmaId}': {
    get: op({ tag: 'Conselhos · demandas', permissao: '`conselhos.ver`', resumo: 'Demandas de uma turma', params: [conselhoId, pathParam('turmaId', 'ID da turma')], respostas: { 200: respostaDados('Demandas da turma') }, erros: [404] }),
    put: op({ tag: 'Conselhos · demandas', permissao: '`conselhos.registrar`', resumo: 'Atualiza as demandas de uma turma', descricao: ESCRITA_CONSELHO, params: [conselhoId, pathParam('turmaId', 'ID da turma')], body: semObrigatorios(ref('Demanda')), respostas: { 200: respostaDados('Demandas da turma') }, erros: [404, 409] }),
    delete: op({ tag: 'Conselhos · demandas', permissao: '`conselhos.registrar`', resumo: 'Exclui as demandas de uma turma', descricao: ESCRITA_CONSELHO, params: [conselhoId, pathParam('turmaId', 'ID da turma')], respostas: { 204: { description: 'Excluídas' } }, erros: [404, 409] })
  },

  // Registros, deliberações, abonos, retificações
  ...aninhado('/api/conselhos/{conselhoId}/registros-docentes', 'Conselhos · registros docentes', { plural: 'os registros docentes', um: 'um registro docente', singular: 'Registro' }, ref('RegistroDocente'), 'O autor é o usuário autenticado, salvo com `conselhos.gerenciar`. O aluno precisa estar numa turma do conselho.'),
  ...aninhado('/api/conselhos/{conselhoId}/deliberacoes', 'Conselhos · deliberações', { plural: 'as deliberações', um: 'uma deliberação', singular: 'Deliberação' }, ref('Deliberacao')),
  '/api/conselhos/{conselhoId}/abonos': {
    get: op({ tag: 'Conselhos · abonos', permissao: '`conselhos.ver`', resumo: 'Abonos de faltas do conselho', descricao: VINCULO, params: [conselhoId], respostas: { 200: respostaDados('Abonos', { type: 'array', items: { type: 'object' } }) } }),
    post: op({ tag: 'Conselhos · abonos', permissao: '`conselhos.registrar`', resumo: 'Registra um abono de faltas', descricao: ESCRITA_CONSELHO, params: [conselhoId], body: ref('Abono'), respostas: { 201: respostaDados('Abono registrado') }, erros: [404, 409] })
  },
  '/api/conselhos/{conselhoId}/abonos/{id}': {
    delete: op({ tag: 'Conselhos · abonos', permissao: '`conselhos.registrar`', resumo: 'Exclui um abono', descricao: ESCRITA_CONSELHO, params: [conselhoId, pathParam('id', 'ID do abono')], respostas: { 204: { description: 'Excluído' } }, erros: [404, 409] })
  },
  '/api/conselhos/{conselhoId}/retificacoes': {
    get: op({ tag: 'Conselhos · retificações', permissao: '`conselhos.ver`', resumo: 'Retificações de média do conselho', descricao: VINCULO, params: [conselhoId], respostas: { 200: respostaDados('Retificações', { type: 'array', items: { type: 'object' } }) } })
  },
  '/api/conselhos/{conselhoId}/retificacoes/{notaId}': {
    put: op({ tag: 'Conselhos · retificações', permissao: '`conselhos.registrar`', resumo: 'Retifica a média de uma nota', descricao: ESCRITA_CONSELHO, params: [conselhoId, pathParam('notaId', 'ID do registro de nota e frequência')], body: ref('Retificacao'), respostas: { 200: respostaDados('Retificação salva') }, erros: [404, 409] }),
    delete: op({ tag: 'Conselhos · retificações', permissao: '`conselhos.registrar`', resumo: 'Desfaz a retificação de uma nota', descricao: ESCRITA_CONSELHO, params: [conselhoId, pathParam('notaId', 'ID do registro de nota e frequência')], respostas: { 204: { description: 'Desfeita' } }, erros: [404, 409] })
  },

  // Assinaturas da ata
  '/api/conselhos/{conselhoId}/assinaturas': {
    get: op({ tag: 'Conselhos · assinaturas', permissao: '`conselhos.ver`', resumo: 'Assinaturas da ata', params: [conselhoId], respostas: { 200: respostaDados('Assinaturas', { type: 'array', items: { type: 'object' } }) } }),
    post: op({ tag: 'Conselhos · assinaturas', permissao: '`conselhos.ver`', resumo: 'Assina a ata eletronicamente', descricao: 'Só depois do encerramento e só para quem foi registrado como presente. Confirma com a senha do usuário.', params: [conselhoId], body: ref('Assinatura'), respostas: { 201: respostaDados('Assinatura registrada') }, erros: [409] })
  },

  // Pré-Conselho (área interna)
  '/api/conselhos/{conselhoId}/pre-conselho': {
    get: op({ tag: 'Conselhos · pré-conselho', permissao: '`conselhos.ver`', resumo: 'Resumo agregado das respostas anônimas', descricao: VINCULO, params: [conselhoId], respostas: { 200: respostaDados('Resumo por turma e geral') }, erros: [404] })
  },
  '/api/conselhos/{conselhoId}/pre-conselho/pdf': {
    get: op({ tag: 'Conselhos · pré-conselho', permissao: '`conselhos.ver`', resumo: 'Relatório do pré-conselho em PDF', params: [conselhoId], respostas: { 200: respostaPdf('Relatório em PDF') }, erros: [404] })
  },
  '/api/conselhos/{conselhoId}/pre-conselho/link': {
    patch: op({ tag: 'Conselhos · pré-conselho', permissao: '`conselhos.gerenciar`', resumo: 'Abre ou fecha o formulário público', params: [conselhoId], body: { type: 'object', required: ['ativo'], properties: { ativo: booleano('true abre o link; false fecha') } }, respostas: { 200: respostaDados('Link público', { type: 'object', properties: { token: { type: 'string' }, ativo: { type: 'boolean' } } }) }, erros: [404, 409] })
  },
  '/api/conselhos/{conselhoId}/pre-conselho/transferir': {
    post: op({ tag: 'Conselhos · pré-conselho', permissao: '`conselhos.gerenciar`', resumo: 'Transfere o resumo para um conselho intermediário ou final', descricao: 'O usuário também precisa ter acesso ao conselho de destino.', params: [conselhoId], body: { type: 'object', required: ['destinoConselhoId'], properties: { destinoConselhoId: inteiro('Conselho de destino (intermediário ou final)') } }, respostas: { 200: respostaDados('Transferência feita') }, erros: [404, 409] })
  },

  // Atendimentos
  ...crud({
    tag: 'Atendimentos',
    base: '/api/atendimentos',
    nome: { plural: 'os atendimentos', de: 'do atendimento', um: 'um atendimento', singular: 'Atendimento' },
    leitura: '`atendimentos.ver`',
    escrita: '`atendimentos.registrar`',
    criar: ref('Atendimento'),
    extras: { listar: { descricao: 'Dados sigilosos: as permissões de atendimento só podem ser dadas à Equipe Pedagógica/NAE.' } }
  }),

  // Atendimento Social
  '/api/atendimentos-sociais/alunos': {
    get: op({ tag: 'Atendimento Social', permissao: SOCIAL, resumo: 'Alunos para o formulário', descricao: 'Todos os alunos, com matrícula, curso e semestre da turma atual e o total de atendimentos sociais.', respostas: { 200: respostaDados('Alunos', { type: 'array', items: { type: 'object' } }) } })
  },
  ...crud({
    tag: 'Atendimento Social',
    base: '/api/atendimentos-sociais',
    nome: { plural: 'os atendimentos sociais', de: 'do atendimento social', um: 'um atendimento social', singular: 'Atendimento social' },
    leitura: SOCIAL,
    escrita: SOCIAL,
    criar: ref('AtendimentoSocial'),
    filtros: [queryParam('alunoId', 'Só os atendimentos deste aluno (histórico)', { type: 'integer', minimum: 1 })],
    extras: { listar: { descricao: 'Exclusivo de quem tem a função Assistente Social. Vários atendimentos por aluno formam o histórico de acompanhamento.' } }
  }),
  '/api/conselhos/{conselhoId}/atendimentos-sociais': {
    get: op({ tag: 'Conselhos · atendimento social', permissao: '`conselhos.ver`', resumo: 'Resumo do Atendimento Social dos alunos do conselho', descricao: `${VINCULO} Por aluno: total, datas, modalidade e motivo. A descrição da demanda e as dúvidas ficam só com a assistente social.`, params: [conselhoId], respostas: { 200: respostaDados('Resumo por aluno', { type: 'array', items: { type: 'object', properties: { alunoId: { type: 'integer' }, total: { type: 'integer' }, atendimentos: { type: 'array', items: { type: 'object', properties: { data: { type: 'string', format: 'date' }, modalidade: { type: 'string' }, motivo: { type: 'string' } } } } } } }) } })
  },

  // Acessibilidade
  '/api/acessibilidade/voz': {
    get: op({ tag: 'Acessibilidade', resumo: 'Informa se a voz neural está configurada', respostas: { 200: respostaDados('Disponibilidade', { type: 'object', properties: { vozNeural: { type: 'boolean' } } }) } }),
    post: op({ tag: 'Acessibilidade', resumo: 'Converte texto em fala (leitor de tela)', descricao: 'Voz neural da ElevenLabs em português; devolve MP3. Até 1.500 caracteres por pedido e 40 pedidos por minuto por usuário (trechos repetidos vêm do cache). Sem a chave configurada, responde 503 e o frontend usa a voz do navegador.', body: { type: 'object', required: ['texto'], properties: { texto: texto('Texto a ser lido', { maxLength: 1500 }) } }, respostas: { 200: { description: 'Áudio MP3', content: { 'audio/mpeg': { schema: { type: 'string', format: 'binary' } } } }, 429: erro('Muitas leituras em pouco tempo'), 502: erro('Serviço de voz indisponível'), 503: erro('Voz neural não configurada') } })
  },

  // Relatórios em PDF
  '/api/relatorios/dashboard': {
    get: op({ tag: 'Relatórios', permissao: '`dashboard.ver` ou `conselhos.ver`', resumo: 'Relatório do painel de risco', descricao: `Indicadores, distribuição de risco, turmas, disciplinas e alunos em atenção. ${RELATORIO}`, params: ['periodo', 'curso', 'fase', 'turma', 'disciplina'].map((f) => queryParam(f, `Filtro: ${f}`)), respostas: { 200: respostaPdf('Relatório em PDF') } })
  },
  '/api/relatorios/conselhos': {
    get: op({ tag: 'Relatórios', permissao: '`conselhos.ver`', resumo: 'Relatório dos conselhos de classe', descricao: `${VINCULO} ${RELATORIO}`, params: [queryParam('periodo', 'Período das turmas (ex.: 2026.1)'), queryParam('tipo', 'Tipo: 1 intermediário, 2 final, 3 pré-conselho'), queryParam('status', 'agendado, em_andamento ou encerrado')], respostas: { 200: respostaPdf('Relatório em PDF') } })
  },
  '/api/relatorios/encaminhamentos': {
    get: op({ tag: 'Relatórios', permissao: '`encaminhamentos.ver` ou `conselhos.ver`', resumo: 'Relatório dos encaminhamentos', descricao: `Sem \`encaminhamentos.ver_todos\`, só os encaminhamentos em que o usuário está envolvido. ${RELATORIO}`, params: [queryParam('alunoId', 'Todos os encaminhamentos deste aluno, com o histórico de cada um', { type: 'integer', minimum: 1 }), queryParam('status', 'pendente, em-andamento ou finalizado'), queryParam('categoria', 'Categoria'), queryParam('origem', 'Origem do encaminhamento'), queryParam('responsavel', 'Nome do servidor responsável'), queryParam('busca', 'Número, título, nome ou matrícula do aluno (sem diferenciar acentos)')], respostas: { 200: respostaPdf('Relatório em PDF') }, erros: [404] })
  },
  '/api/relatorios/encaminhamentos/{id}': {
    get: op({ tag: 'Relatórios', permissao: '`encaminhamentos.ver` ou `conselhos.ver`', resumo: 'Relatório de um encaminhamento com o histórico', descricao: `Sem \`encaminhamentos.ver_todos\`, só se o usuário estiver envolvido. ${RELATORIO}`, params: [pathParam('id', 'ID do encaminhamento')], respostas: { 200: respostaPdf('Relatório em PDF') }, erros: [404] })
  },
  '/api/relatorios/atendimentos': {
    get: op({ tag: 'Relatórios', permissao: '`atendimentos.ver`', resumo: 'Relatório dos atendimentos do NAE', descricao: `Sigiloso. A lista geral não imprime o relato; com \`alunoId\`, o histórico do aluno sai com o relato de cada atendimento. ${RELATORIO}`, erros: [404], params: [queryParam('alunoId', 'Histórico de atendimentos deste aluno', { type: 'integer', minimum: 1 }), queryParam('motivo', 'Motivo'), queryParam('busca', 'Nome ou matrícula do aluno')], respostas: { 200: respostaPdf('Relatório em PDF') } })
  },
  '/api/relatorios/atendimentos-sociais': {
    get: op({ tag: 'Relatórios', permissao: SOCIAL, resumo: 'Relatório do Atendimento Social', descricao: `Com \`alunoId\`, o histórico completo do aluno (com descrição e dúvidas); sem, a lista geral sem o conteúdo dos atendimentos. ${RELATORIO}`, params: [queryParam('alunoId', 'Histórico deste aluno', { type: 'integer', minimum: 1 }), queryParam('motivo', 'Motivo principal'), queryParam('modalidade', 'presencial, online ou telefonico'), queryParam('busca', 'Nome ou matrícula do aluno')], respostas: { 200: respostaPdf('Relatório em PDF') }, erros: [404] })
  },
  '/api/relatorios/logs-auditoria': {
    get: op({ tag: 'Relatórios', permissao: '`auditoria.ver`', resumo: 'Relatório do log de auditoria', descricao: `Mesmos filtros da consulta do log; lista até 2.000 registros, sem o conteúdo deles. ${RELATORIO}`, params: [queryParam('usuarioId', 'Usuário', { type: 'integer', minimum: 1 }), queryParam('acao', 'Ação'), queryParam('tabela', 'Tabela afetada'), queryParam('registroId', 'ID do registro'), queryParam('de', 'A partir de (AAAA-MM-DD)'), queryParam('ate', 'Até (AAAA-MM-DD)'), queryParam('busca', 'Texto livre')], respostas: { 200: respostaPdf('Relatório em PDF') } })
  },

  // Encaminhamentos e acompanhamentos
  ...crud({
    tag: 'Encaminhamentos',
    base: '/api/encaminhamentos',
    nome: { plural: 'os encaminhamentos', de: 'do encaminhamento', um: 'um encaminhamento', singular: 'Encaminhamento' },
    leitura: '`encaminhamentos.ver` ou `conselhos.ver`',
    escrita: '`encaminhamentos.registrar`',
    criar: ref('Encaminhamento'),
    extras: {
      listar: { descricao: 'Sem `encaminhamentos.ver_todos`, só os encaminhamentos em que o usuário está envolvido (abriu, é responsável, registrou acompanhamento, foi convocado no conselho de origem ou coordena o curso da turma).' }
    }
  }),
  '/api/encaminhamentos/acompanhamentos': {
    get: op({ tag: 'Encaminhamentos', permissao: '`encaminhamentos.ver` ou `conselhos.ver`', resumo: 'Acompanhamentos de todos os encaminhamentos visíveis ao usuário', respostas: { 200: respostaDados('Acompanhamentos', { type: 'array', items: { type: 'object' } }) } })
  },
  ...crud({
    tag: 'Encaminhamentos · acompanhamentos',
    base: '/api/encaminhamentos/{encaminhamentoId}/acompanhamentos',
    paramsBase: [pathParam('encaminhamentoId', 'ID do encaminhamento')],
    nome: { plural: 'os acompanhamentos do encaminhamento', de: 'do acompanhamento', um: 'um acompanhamento', singular: 'Acompanhamento' },
    leitura: '`encaminhamentos.ver` ou `conselhos.ver`',
    escrita: '`encaminhamentos.registrar`',
    criar: ref('Acompanhamento')
  }),

  // Auditoria
  '/api/logs-auditoria': {
    get: op({
      tag: 'Auditoria',
      permissao: '`auditoria.ver`',
      resumo: 'Consulta o log de auditoria',
      descricao: 'Paginado. Sem a permissão de "ver todos" de um módulo, o registro aparece sem o conteúdo (`conteudoRestrito: true`).',
      params: [
        queryParam('usuarioId', 'Usuário que fez a ação', { type: 'integer', minimum: 1 }),
        queryParam('acao', 'Ação (INSERT, UPDATE, DELETE, LOGIN...)'),
        queryParam('tabela', 'Tabela afetada'),
        queryParam('registroId', 'ID do registro afetado'),
        queryParam('de', 'A partir de (AAAA-MM-DD ou data e hora ISO)'),
        queryParam('ate', 'Até (AAAA-MM-DD ou data e hora ISO)'),
        queryParam('busca', 'Texto livre (até 100 caracteres)'),
        queryParam('pagina', 'Página (começa em 1)', { type: 'integer', minimum: 1, default: 1 }),
        queryParam('limite', 'Registros por página', { type: 'integer', minimum: 1, maximum: 200, default: 50 })
      ],
      respostas: { 200: respostaDados('Página de registros', { type: 'object', properties: { itens: { type: 'array', items: { type: 'object' } }, total: { type: 'integer' }, pagina: { type: 'integer' }, limite: { type: 'integer' } } }) }
    })
  },
  '/api/logs-auditoria/opcoes': {
    get: op({ tag: 'Auditoria', permissao: '`auditoria.ver`', resumo: 'Valores para os filtros (ações, tabelas e usuários)', respostas: { 200: respostaDados('Opções dos filtros') } })
  },
  '/api/logs-auditoria/{id}': {
    get: op({ tag: 'Auditoria', permissao: '`auditoria.ver`', resumo: 'Busca um registro do log', params: [pathParam('id', 'ID do registro')], respostas: { 200: respostaDados('Registro do log') }, erros: [404] })
  },

  // Dashboard
  '/api/dashboard/stats': {
    get: op({ tag: 'Dashboard', permissao: '`dashboard.ver` ou `conselhos.ver`', resumo: 'Indicadores do período', descricao: ESCOPO, params: [filtrosPainel[0]], respostas: { 200: respostaDados('Indicadores') } })
  },
  '/api/dashboard/filter-options': {
    get: op({ tag: 'Dashboard', permissao: '`dashboard.ver` ou `conselhos.ver`', resumo: 'Opções dos filtros (cursos, fases, turmas, disciplinas)', descricao: ESCOPO, params: [filtrosPainel[0]], respostas: { 200: respostaDados('Opções') } })
  },
  '/api/dashboard/risk-students': {
    get: op({ tag: 'Dashboard', permissao: '`dashboard.ver` ou `conselhos.ver`', resumo: 'Alunos em risco', descricao: `Média abaixo de 6 ou infrequência acima de 15%. ${ESCOPO}`, params: filtrosPainel, respostas: { 200: respostaDados('Alunos em risco', { type: 'array', items: { type: 'object' } }) } })
  },
  '/api/dashboard/estatisticas': {
    get: op({ tag: 'Dashboard', permissao: '`dashboard.ver` ou `conselhos.ver`', resumo: 'Estatísticas dos alunos', descricao: ESCOPO, params: filtrosPainel, respostas: { 200: respostaDados('Estatísticas') } })
  }
};

// Recurso aninhado ao conselho (registros docentes, deliberações): CRUD com as regras do conselho.
function aninhado(base, tag, nome, schema, observacao) {
  const id = pathParam('id', 'ID do registro');
  const desc = [ESCRITA_CONSELHO, observacao].filter(Boolean).join(' ');
  return {
    [base]: {
      get: op({ tag, permissao: '`conselhos.ver`', resumo: `Lista ${nome.plural}`, descricao: VINCULO, params: [conselhoId], respostas: { 200: respostaDados(nome.singular, { type: 'array', items: { type: 'object' } }) } }),
      post: op({ tag, permissao: '`conselhos.registrar`', resumo: `Cria ${nome.um}`, descricao: desc, params: [conselhoId], body: schema, respostas: { 201: respostaDados(`${nome.singular} criado(a)`) }, erros: [409] })
    },
    [`${base}/{id}`]: {
      get: op({ tag, permissao: '`conselhos.ver`', resumo: `Busca ${nome.um}`, params: [conselhoId, id], respostas: { 200: respostaDados(nome.singular) }, erros: [404] }),
      put: op({ tag, permissao: '`conselhos.registrar`', resumo: `Atualiza ${nome.um}`, descricao: desc, params: [conselhoId, id], body: semObrigatorios(schema), respostas: { 200: respostaDados(`${nome.singular} atualizado(a)`) }, erros: [404, 409] }),
      delete: op({ tag, permissao: '`conselhos.registrar`', resumo: `Exclui ${nome.um}`, descricao: ESCRITA_CONSELHO, params: [conselhoId, id], respostas: { 204: { description: 'Excluído' } }, erros: [404, 409] })
    }
  };
}

// Um $ref não aceita "required: undefined" ao lado; para atualizações de schemas referenciados,
// usa-se o schema sem obrigatórios.
function resolverSemObrigatorios(obj) {
  if (obj && typeof obj === 'object') {
    if (obj.$ref && 'required' in obj) {
      const nome = obj.$ref.split('/').pop();
      return { ...schemas[nome], required: undefined };
    }
    for (const chave of Object.keys(obj)) obj[chave] = resolverSemObrigatorios(obj[chave]);
  }
  return obj;
}

const spec = resolverSemObrigatorios({
  openapi: '3.0.3',
  info: {
    title: 'SIGEP – API',
    version: '1.0.0',
    description: [
      'API do Sistema de Gestão Estratégica Pedagógica do IFSC – Câmpus Lages.',
      '',
      '**Autenticação:** entre por `POST /api/auth/login` e use o token devolvido no botão **Authorize** (cabeçalho `Authorization: Bearer <token>`).',
      '',
      '**Permissões:** cada operação informa a permissão exigida (também na extensão `x-permissao`). As permissões de cada perfil são definidas em Perfis e Permissões.',
      '',
      '**Respostas:** sucesso em `{ "success": true, "data": ... }`; erro em `{ "success": false, "message": ..., "details": [...] }`.',
      '',
      '**Auditoria:** criações, alterações e exclusões ficam registradas no log de auditoria.'
    ].join('\n')
  },
  servers: [{ url: '/', description: 'Este servidor' }],
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas
  },
  paths
});

// operationId estável (método + caminho), útil para gerar clientes da API.
// Ex.: GET /api/conselhos/{conselhoId}/demandas -> getConselhosByConselhoIdDemandas
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
for (const [caminho, operacoes] of Object.entries(spec.paths)) {
  const partes = caminho
    .replace(/^\/api/, '')
    .split('/')
    .filter(Boolean)
    .map((parte) => (parte.startsWith('{') ? `By${maiuscula(parte.slice(1, -1))}` : parte.split('-').map(maiuscula).join('')));
  for (const [metodo, operacao] of Object.entries(operacoes)) {
    operacao.operationId = metodo + (partes.join('') || 'Raiz');
  }
}

// Remove "required: undefined" deixado pelas atualizações parciais (JSON.stringify já o ignora).
module.exports = JSON.parse(JSON.stringify(spec));
