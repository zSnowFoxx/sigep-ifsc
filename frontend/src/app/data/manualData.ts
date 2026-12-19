import type { Permissao } from "../utils/permissoes";

export type PerfilManualKey =
  | "Coordenador de Curso"
  | "Equipe Pedagógica/NAE"
  | "Professor"
  | "Servidor Geral";

export interface ManualPasso {
  id: string;
  titulo: string;
  descricao: string;
  dica?: string;
  /** Índice em navItems (sideData.ts) ou "perfil" para abrir Meu Perfil. */
  destinoNav?: number | "perfil";
  destinoLabel?: string;
  permissaoNecessaria?: Permissao;
}

export interface ManualFase {
  id: string;
  titulo: string;
  subtitulo: string;
  passos: ManualPasso[];
}

export interface ManualPerfil {
  key: PerfilManualKey;
  titulo: string;
  resumo: string;
  corBadgeBg: string;
  corBadgeText: string;
  fases: ManualFase[];
}

export const MANUAIS_POR_PERFIL: ManualPerfil[] = [
  {
    key: "Coordenador de Curso",
    titulo: "Coordenador de Curso",
    resumo:
      "Responsável pela preparação do semestre, criação e agendamento dos conselhos de classe, condução das deliberações e assinatura da ata.",
    corBadgeBg: "#e8f0eb",
    corBadgeText: "#0f4a23",
    fases: [
      {
        id: "coord-prep",
        titulo: "1. Preparação do Semestre",
        subtitulo: "Garanta que os cadastros e vínculos obrigatórios estejam em dia antes de abrir conselhos.",
        passos: [
          {
            id: "coord-1",
            titulo: "Conferir curso, turmas e diários do período letivo",
            descricao:
              "Acesse Cadastros para verificar se as turmas, disciplinas e docentes do semestre vigente estão corretamente vinculados ao seu curso.",
            destinoNav: 5,
            destinoLabel: "Abrir Cadastros",
            permissaoNecessaria: "cadastros.ver",
          },
          {
            id: "coord-2",
            titulo: "Vincular a Equipe Pedagógica ao curso no semestre",
            descricao:
              "Em Cadastros → Cursos, edite o seu curso e associe um ou mais servidores da Equipe Pedagógica/NAE na seção 'Equipe Pedagógica por Semestre'.",
            dica: "Obrigatório: o sistema bloqueia a criação ou o agendamento de conselhos sem esse vínculo.",
            destinoNav: 5,
            destinoLabel: "Vincular em Cadastros",
            permissaoNecessaria: "cadastros.gerenciar",
          },
          {
            id: "coord-3",
            titulo: "Importar notas e frequências atualizadas",
            descricao:
              "Utilize Importar Dados para carregar as planilhas acadêmicas do SIGAA e manter o painel de risco e a avaliação discente atualizados.",
            destinoNav: 4,
            destinoLabel: "Importar Dados",
            permissaoNecessaria: "importacao.executar",
          },
        ],
      },
      {
        id: "coord-monitor",
        titulo: "2. Monitoramento de Risco e Encaminhamentos",
        subtitulo: "Identifique discentes em alerta antes mesmo da reunião do conselho.",
        passos: [
          {
            id: "coord-4",
            titulo: "Analisar o Painel de Monitoramento de Risco Acadêmico",
            descricao:
              "No Dashboard, filtre por curso, fase, turma ou componente e clique nos cabeçalhos das colunas para ordenar por média, % de infrequência ou nível de risco.",
            destinoNav: 0,
            destinoLabel: "Ir para o Dashboard",
            permissaoNecessaria: "dashboard.ver",
          },
          {
            id: "coord-5",
            titulo: "Abrir e acompanhar encaminhamentos preventivos",
            descricao:
              "Encaminhe alunos em situação crítica diretamente pelo Dashboard ou acompanhe os prazos e evoluções no quadro de Encaminhamentos.",
            destinoNav: 3,
            destinoLabel: "Abrir Encaminhamentos",
            permissaoNecessaria: "encaminhamentos.ver",
          },
        ],
      },
      {
        id: "coord-conselho",
        titulo: "3. Pré-Conselho, Conselho de Classe e Ata",
        subtitulo: "Fluxo completo desde a coleta anônima do Pré-Conselho até a assinatura da Ata Final.",
        passos: [
          {
            id: "coord-5b",
            titulo: "Criar o Pré-Conselho e divulgar o link anônimo aos estudantes",
            descricao:
              "Em Conselhos de Classe, clique em 'Criar Conselho', selecione 'Pré-Conselho', escolha as turmas e copie o link público na aba 'Formulário Público'. Acompanhe os gráficos, emita o Relatório (PDF) e transfira os dados para o Intermediário ou Final.",
            dica: "O formulário é 100% anônimo (sem login) e os dados transferidos ficam disponíveis também na aba Pré-Conselho dentro do Intermediário/Final.",
            destinoNav: 1,
            destinoLabel: "Abrir Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "coord-6",
            titulo: "Criar o Conselho Intermediário (ou Final direto)",
            descricao:
              "Em Conselhos de Classe, clique em 'Criar Conselho', selecione as turmas do seu curso, informe local/modalidade e convoque os docentes. Os membros da Equipe Pedagógica entram automaticamente.",
            dica: "Somente o coordenador do curso pode criar conselhos intermediários e agendar conselhos finais.",
            destinoNav: 1,
            destinoLabel: "Ir para Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "coord-7",
            titulo: "Registrar presença, demandas gerais e registros docentes",
            descricao:
              "Durante a reunião, marque a lista de presença dos participantes (inclusive a sua), preencha as demandas da turma e revise os registros docentes.",
            dica: "Apenas membros marcados como presentes poderão assinar a ata eletronicamente após o encerramento.",
            destinoNav: 1,
            destinoLabel: "Abrir Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "coord-8",
            titulo: "Preencher Avaliação Discente no Conselho Final",
            descricao:
              "No Conselho Final, registre o parecer individual de todos os alunos, lance abonos legais, retificações de média e sinalize risco de evasão quando aplicável.",
            dica: "O Conselho Final só pode ser encerrado quando todos os alunos tiverem parecer registrado.",
            destinoNav: 1,
            destinoLabel: "Abrir Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "coord-9",
            titulo: "Encerrar conselho, conferir o PDF e assinar a ata",
            descricao:
              "Ao encerrar, o sistema congela os dados da ata em documento oficial. Baixe o PDF na aba Histórico e clique em 'Assinar Ata', reconfirmando com a senha da sua conta.",
            destinoNav: 1,
            destinoLabel: "Ver Histórico de Atas",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "coord-10",
            titulo: "Agendar o Conselho Final a partir do Intermediário",
            descricao:
              "Após o Intermediário, use 'Agendar Final' definindo data, horário e modalidade para disparar as convocações por e-mail e no sistema.",
            destinoNav: 1,
            destinoLabel: "Agendar Final",
            permissaoNecessaria: "conselhos.ver",
          },
        ],
      },
      {
        id: "coord-gov",
        titulo: "4. Governança e Auditoria",
        subtitulo: "Controles administrativos disponíveis para a coordenação.",
        passos: [
          {
            id: "coord-11",
            titulo: "Revisar logs de auditoria e matriz de permissões",
            descricao:
              "Consulte o histórico de alterações sensíveis em Logs de Auditoria e ajuste acessos em Perfis e Permissões sempre que necessário.",
            destinoNav: 6,
            destinoLabel: "Abrir Logs de Auditoria",
            permissaoNecessaria: "auditoria.ver",
          },
        ],
      },
    ],
  },
  {
    key: "Equipe Pedagógica/NAE",
    titulo: "Equipe Pedagógica / NAE",
    resumo:
      "Acompanha alunos em risco, registra atendimentos sigilosos do NAE, gerencia encaminhamentos e atua nos conselhos dos cursos vinculados.",
    corBadgeBg: "#eff6ff",
    corBadgeText: "#1d4ed8",
    fases: [
      {
        id: "ped-triagem",
        titulo: "1. Triagem e Acompanhamento de Risco",
        subtitulo: "Visão panorâmica dos cursos, alertas e notificações recebidas.",
        passos: [
          {
            id: "ped-1",
            titulo: "Verificar cursos vinculados ao seu nome no semestre",
            descricao:
              "Em Cadastros → Cursos, confirme os cursos em que você está vinculado(a) na coluna 'Equipe Pedagógica' para o semestre ativo.",
            destinoNav: 5,
            destinoLabel: "Conferir Cursos",
            permissaoNecessaria: "cadastros.ver",
          },
          {
            id: "ped-2",
            titulo: "Monitorar o Dashboard, o Pré-Conselho e o sino de notificações",
            descricao:
              "Use o Painel de Risco Acadêmico para priorizar discentes com risco crítico/alto, consulte os resultados tabulados e o Relatório (PDF) dos Pré-Conselhos dos seus cursos e acompanhe alertas no sino do topo.",
            destinoNav: 0,
            destinoLabel: "Ir para o Dashboard",
            permissaoNecessaria: "dashboard.ver",
          },
        ],
      },
      {
        id: "ped-nae",
        titulo: "2. Atendimentos Individuais (NAE — Sigiloso)",
        subtitulo: "Área restrita à Equipe Pedagógica/NAE para registro confidencial.",
        passos: [
          {
            id: "ped-3",
            titulo: "Registrar atendimentos pedagógicos, psicológicos ou sociais",
            descricao:
              "Em Atendimentos (NAE), clique em 'Registrar Novo Atendimento', busque o discente, informe motivo, forma de contato e o relato detalhado.",
            dica: "O conteúdo do relato é sigiloso e visível somente para a Equipe Pedagógica/NAE.",
            destinoNav: 2,
            destinoLabel: "Abrir Atendimentos (NAE)",
            permissaoNecessaria: "atendimentos.ver",
          },
          {
            id: "ped-4",
            titulo: "Consultar o histórico sigiloso de atendimentos",
            descricao:
              "Filtre por motivo ou busque pelo nome/matrícula do aluno e clique em 'Ver Relato Completo' para acompanhar a evolução dos atendimentos.",
            destinoNav: 2,
            destinoLabel: "Consultar Atendimentos",
            permissaoNecessaria: "atendimentos.ver",
          },
        ],
      },
      {
        id: "ped-enc",
        titulo: "3. Gestão de Encaminhamentos",
        subtitulo: "Triagem, evolução e conclusão com parecer de desfecho.",
        passos: [
          {
            id: "ped-5",
            titulo: "Atribuir responsável e definir prazo nos encaminhamentos",
            descricao:
              "Abra um card em Encaminhamentos e clique em 'Editar' no topo do modal para selecionar o servidor responsável e o prazo de conclusão.",
            destinoNav: 3,
            destinoLabel: "Abrir Encaminhamentos",
            permissaoNecessaria: "encaminhamentos.ver",
          },
          {
            id: "ped-6",
            titulo: "Registrar relatos de evolução na linha do tempo",
            descricao:
              "Documente contatos com o aluno/família e intervenções realizadas para manter coordenadores e docentes atualizados.",
            destinoNav: 3,
            destinoLabel: "Ir para Encaminhamentos",
            permissaoNecessaria: "encaminhamentos.ver",
          },
          {
            id: "ped-7",
            titulo: "Finalizar encaminhamentos com parecer de desfecho",
            descricao:
              "Quando o caso for resolvido, clique em 'Finalizar Encaminhamento' e registre o parecer conclusivo obrigatório (registro permanente).",
            destinoNav: 3,
            destinoLabel: "Concluir Encaminhamentos",
            permissaoNecessaria: "encaminhamentos.ver",
          },
        ],
      },
      {
        id: "ped-conselho",
        titulo: "4. Atuação nos Conselhos de Classe",
        subtitulo: "Participação nas reuniões convocadas e assinatura eletrônica da ata.",
        passos: [
          {
            id: "ped-8",
            titulo: "Acompanhar os conselhos em que foi convocado(a)",
            descricao:
              "Na tela Conselhos de Classe, acompanhe os conselhos em andamento e contribua com demandas, registros e deliberações sobre os estudantes.",
            destinoNav: 1,
            destinoLabel: "Abrir Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "ped-9",
            titulo: "Conferir o PDF congelado e assinar a ata eletronicamente",
            descricao:
              "Após o encerramento do conselho, acesse a aba Histórico, baixe o PDF oficial para conferência e clique em 'Assinar Ata' com a senha da sua conta.",
            destinoNav: 1,
            destinoLabel: "Assinar Atas no Histórico",
            permissaoNecessaria: "conselhos.ver",
          },
        ],
      },
    ],
  },
  {
    key: "Professor",
    titulo: "Professor",
    resumo:
      "Acompanha o risco acadêmico das turmas, registra observações docentes no conselho, acompanha encaminhamentos e assina as atas.",
    corBadgeBg: "#faf5ff",
    corBadgeText: "#7e22ce",
    fases: [
      {
        id: "prof-acomp",
        titulo: "1. Acompanhamento das Turmas",
        subtitulo: "Visualize indicadores acadêmicos antes do conselho de classe.",
        passos: [
          {
            id: "prof-1",
            titulo: "Verificar alunos em situação de alerta no Dashboard",
            descricao:
              "Filtre por turma ou disciplina e clique nas colunas para ordenar rapidamente por menor média ou maior infrequência.",
            destinoNav: 0,
            destinoLabel: "Ir para o Dashboard",
            permissaoNecessaria: "dashboard.ver",
          },
          {
            id: "prof-2",
            titulo: "Consultar turmas, alunos e diários em Cadastros",
            descricao:
              "Acesse Cadastros para consultar sua lista de diários, disciplinas e alunos matriculados nas turmas do semestre.",
            destinoNav: 5,
            destinoLabel: "Abrir Cadastros",
            permissaoNecessaria: "cadastros.ver",
          },
        ],
      },
      {
        id: "prof-conselho",
        titulo: "2. Participação no Conselho de Classe",
        subtitulo: "Registre observações pedagógicas durante a reunião.",
        passos: [
          {
            id: "prof-3",
            titulo: "Acessar o conselho em que foi convocado(a)",
            descricao:
              "Abra Conselhos de Classe e entre na reunião ativa para visualizar a aba de turmas, notas e frequências consolidadas.",
            destinoNav: 1,
            destinoLabel: "Abrir Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "prof-4",
            titulo: "Lançar registros docentes sobre os estudantes",
            descricao:
              "Na aba 'Registros e Encaminhamentos', adicione observações por discente e vincule a um encaminhamento quando precisar de apoio pedagógico.",
            destinoNav: 1,
            destinoLabel: "Ir para Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
          {
            id: "prof-5",
            titulo: "Confirmar sua presença na lista de participantes",
            descricao:
              "Verifique na aba 'Participantes' se sua presença está marcada na reunião para habilitar a assinatura eletrônica da ata.",
            dica: "Sem presença confirmada antes do encerramento, a assinatura eletrônica não fica disponível.",
            destinoNav: 1,
            destinoLabel: "Conferir Participantes",
            permissaoNecessaria: "conselhos.ver",
          },
        ],
      },
      {
        id: "prof-pos",
        titulo: "3. Encaminhamentos e Assinatura da Ata",
        subtitulo: "Acompanhe os desdobramentos e valide o documento oficial.",
        passos: [
          {
            id: "prof-6",
            titulo: "Acompanhar encaminhamentos vinculados às suas turmas",
            descricao:
              "Em Encaminhamentos, consulte os relatos de evolução registrados pela Equipe Pedagógica e adicione novas observações quando necessário.",
            destinoNav: 3,
            destinoLabel: "Abrir Encaminhamentos",
            permissaoNecessaria: "encaminhamentos.ver",
          },
          {
            id: "prof-7",
            titulo: "Baixar a ata em PDF e assinar eletronicamente",
            descricao:
              "Assim que o conselho for encerrado, abra a aba Histórico em Conselhos de Classe, baixe a ata para conferência e assine com sua senha.",
            destinoNav: 1,
            destinoLabel: "Ir para Histórico de Atas",
            permissaoNecessaria: "conselhos.ver",
          },
        ],
      },
    ],
  },
  {
    key: "Servidor Geral",
    titulo: "Servidor Geral",
    resumo:
      "Acesso de consulta aos indicadores e cadastros institucionais, acompanhamento de encaminhamentos vinculados e assinatura quando convocado em conselhos.",
    corBadgeBg: "#fff7ed",
    corBadgeText: "#c2410c",
    fases: [
      {
        id: "serv-conta",
        titulo: "1. Conta e Notificações",
        subtitulo: "Configure sua conta e acompanhe avisos do sistema.",
        passos: [
          {
            id: "serv-1",
            titulo: "Conferir dados institucionais e atualizar senha",
            descricao:
              "Acesse Meu Perfil para conferir seu SIAPE, e-mail institucional, funções vinculadas e manter sua senha atualizada.",
            destinoNav: "perfil",
            destinoLabel: "Abrir Meu Perfil",
          },
          {
            id: "serv-2",
            titulo: "Acompanhar notificações no cabeçalho",
            descricao:
              "Clique no ícone de sino no canto superior direito para visualizar convocações, atualizações de encaminhamentos e atas pendentes de assinatura.",
          },
        ],
      },
      {
        id: "serv-rotina",
        titulo: "2. Consultas e Encaminhamentos",
        subtitulo: "Consulte informações liberadas para o seu perfil.",
        passos: [
          {
            id: "serv-3",
            titulo: "Consultar o Dashboard e os Cadastros Institucionais",
            descricao:
              "Acompanhe os indicadores gerais no Dashboard e consulte alunos, turmas, cursos e servidores em Cadastros (modo leitura).",
            destinoNav: 0,
            destinoLabel: "Ir para o Dashboard",
            permissaoNecessaria: "dashboard.ver",
          },
          {
            id: "serv-4",
            titulo: "Acompanhar encaminhamentos atribuídos ou relacionados",
            descricao:
              "Em Encaminhamentos, visualize os casos em que você está envolvido(a) e registre relatos de acompanhamento quando necessário.",
            destinoNav: 3,
            destinoLabel: "Abrir Encaminhamentos",
            permissaoNecessaria: "encaminhamentos.ver",
          },
        ],
      },
      {
        id: "serv-conselho",
        titulo: "3. Conselhos de Classe (quando convocado)",
        subtitulo: "Como agir caso participe de uma reunião de conselho.",
        passos: [
          {
            id: "serv-5",
            titulo: "Acessar conselhos em que foi convocado(a) e assinar a ata",
            descricao:
              "Caso seja convocado(a) para uma reunião, acesse Conselhos de Classe; após o encerramento, baixe o PDF oficial e assine eletronicamente se esteve presente.",
            destinoNav: 1,
            destinoLabel: "Abrir Conselhos",
            permissaoNecessaria: "conselhos.ver",
          },
        ],
      },
    ],
  },
];

export function resolverPerfilManual(role?: string | null): PerfilManualKey {
  const encontrado = MANUAIS_POR_PERFIL.find((m) => m.key === role);
  return encontrado ? encontrado.key : "Servidor Geral";
}
