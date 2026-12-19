import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Send,
  Upload,
  Database,
  User,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import type { CommandActions, CommandItem } from "../types/header";

export const getCommandPalette = ({
  setActiveNav,
  setConselhoMode,
  setImportarOpen,
  setShowPerfil,
  permissoes,
}: CommandActions): CommandItem[] => ([
  {
    id: "dashboard",
    permissao: "dashboard.ver",
    icon: LayoutDashboard,
    title: "Painel de Risco Acadêmico",
    subtitle: "Visão geral de KPIs e alunos em atenção pedagógica",
    keywords: ["dashboard", "home", "início", "inicio", "risco", "alerta", "kpi", "monitoramento", "indicadores", "painel"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(0);
    },
  },
  {
    id: "conselhos",
    permissao: "conselhos.ver",
    icon: ClipboardList,
    title: "Conselho de Classe Intermediário",
    subtitle: "Registrar pareceres, pautas coletivas e emitir ata em PDF",
    keywords: ["conselho", "ata", "emitir ata", "parecer", "deliberação", "deliberacao", "pauta", "participantes", "avaliação discente", "risco de evasão", "conselhos", "avaliacao discente"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(1);
      setConselhoMode("list");
    },
  },
  {
    id: "nae",
    permissao: "atendimentos.ver",
    icon: Users,
    title: "Atendimentos e Acompanhamento Individual (NAE)",
    subtitle: "Registrar ou consultar intervenções pedagógicas e psicológicas",
    keywords: ["atendimento", "nae", "registrar atendimento", "psicologia", "pedagogia", "relato", "queixa", "escuta", "sigiloso", "atendimentos", "intervenção", "intervencao"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(2);
    },
  },
  {
    id: "encaminhamentos",
    permissao: "encaminhamentos.ver",
    icon: Send,
    title: "Monitoramento de Encaminhamentos",
    subtitle: "Acompanhar ciclo de vida dos encaminhamentos e desfechos",
    keywords: ["encaminhamento", "kanban", "triagem", "pendentes", "urgente", "evolução", "evolucao", "desfecho", "acompanhamento", "encaminhamentos"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(3);
    },
  },
  {
    id: "importar",
    permissao: "importacao.executar",
    icon: Upload,
    title: "Importação e Sincronização de Dados",
    subtitle: "Sincronizar via API do SIGAA ou enviar planilhas manuais",
    keywords: ["importar", "sincronizar", "sigaa", "planilha", "excel", "csv", "api", "sincronização", "sincronizacao", "importação", "importacao"],
    badge: "Abrir Modal",
    action: () => {
      setImportarOpen(true);
    },
  },
  {
    id: "cadastros",
    permissao: "cadastros.ver",
    icon: Database,
    title: "Cadastros Institucionais",
    subtitle: "Gerenciar alunos, servidores, turmas, cursos e diários",
    keywords: ["cadastrar", "aluno", "servidor", "usuário", "usuario", "turma", "curso", "disciplina", "diário", "diario", "editar", "novo aluno", "novo curso", "cadastros", "cadastrar aluno", "registrar"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(5);
    },
  },
  {
    id: "logs",
    permissao: "auditoria.ver",
    icon: ShieldCheck,
    title: "Logs de Auditoria",
    subtitle: "Consultar quem criou, alterou ou excluiu registros e os acessos ao sistema",
    keywords: ["log", "logs", "auditoria", "histórico", "historico", "rastreio", "alterações", "alteracoes", "exclusões", "exclusoes", "acessos", "login"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(6);
    },
  },
  {
    id: "permissoes",
    permissao: "permissoes.gerenciar",
    icon: KeyRound,
    title: "Perfis e Permissões",
    subtitle: "Definir o que cada perfil de usuário pode ver e fazer no sistema",
    keywords: ["permissão", "permissao", "permissões", "permissoes", "perfil", "perfis", "acesso", "rbac", "papel", "papéis"],
    badge: "Ir para Página",
    action: () => {
      setShowPerfil(false);
      setActiveNav(7);
    },
  },
  {
    id: "perfil",
    icon: User,
    title: "Meu Perfil e Configurações",
    subtitle: "Visualizar dados institucionais e alterar senha de acesso",
    keywords: ["perfil", "meu perfil", "senha", "alterar senha", "minha conta", "siape", "sair", "logout", "conta", "configurações", "configuracoes"],
    badge: "Meu Perfil",
    action: () => {
      setShowPerfil(true);
    },
  },
] satisfies CommandItem[]).filter((item: CommandItem) => !item.permissao || permissoes.includes(item.permissao));