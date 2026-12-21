import { useState, useEffect } from "react";
import type { FiltrosLogs, LogAuditoria, OpcoesLogs } from "../types/logs";
import { fetchLogs, fetchOpcoesLogs } from "../services/logsService";
import { DEFAULT_PAGE_SIZE } from "../utils/paginacao";

export const acaoLabels: Record<string, string> = {
  INSERT: "Criação",
  UPDATE: "Alteração",
  DELETE: "Exclusão",
  LOGIN: "Login",
  LOGIN_FALHA: "Login Recusado",
  LOGOUT: "Logout",
  ALTERAR_SENHA: "Alteração de Senha",
  REDEFINIR_SENHA: "Redefinição de Senha",
  IMPORTAR: "Importação",
  IMPORTAR_RECUSA: "Importação Recusada",
  ASSINAR_ATA: "Assinatura de Ata",
  ASSINAR_ATA_FALHA: "Assinatura Recusada",
  RELATORIO: "Relatório Emitido",
};

export const acaoColors: Record<string, { bg: string; text: string; border: string }> = {
  INSERT: { bg: "#f0fdf4", text: "#15803d", border: "#bbf7d0" },
  UPDATE: { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
  DELETE: { bg: "#fef2f2", text: "#b91c1c", border: "#fecaca" },
  LOGIN: { bg: "#f8fafc", text: "#475569", border: "#e2e8f0" },
  LOGOUT: { bg: "#f8fafc", text: "#475569", border: "#e2e8f0" },
  LOGIN_FALHA: { bg: "#fff7ed", text: "#c2410c", border: "#fed7aa" },
  ALTERAR_SENHA: { bg: "#faf5ff", text: "#7e22ce", border: "#e9d5ff" },
  REDEFINIR_SENHA: { bg: "#faf5ff", text: "#7e22ce", border: "#e9d5ff" },
  IMPORTAR: { bg: "#f0fdfa", text: "#0f766e", border: "#99f6e4" },
  IMPORTAR_RECUSA: { bg: "#fff7ed", text: "#c2410c", border: "#fed7aa" },
  ASSINAR_ATA: { bg: "#f0fdf4", text: "#15803d", border: "#bbf7d0" },
  ASSINAR_ATA_FALHA: { bg: "#fff7ed", text: "#c2410c", border: "#fed7aa" },
  RELATORIO: { bg: "#eef2ff", text: "#4338ca", border: "#c7d2fe" },
};

export const tabelaLabels: Record<string, string> = {
  usuarios: "Servidores",
  usuarios_funcoes: "Funções de Servidores",
  usuarios_disciplinas: "Disciplinas de Servidores",
  perfis: "Perfis",
  perfis_permissoes: "Perfis e Permissões",
  funcoes: "Funções",
  periodos: "Períodos",
  cursos: "Cursos",
  cursos_equipe_pedagogica: "Equipe Pedagógica por Curso",
  disciplinas: "Disciplinas",
  turmas: "Turmas",
  alunos: "Alunos",
  matriculas: "Matrículas",
  diarios: "Diários",
  notas_frequencias: "Notas e Frequências",
  conselhos_lista: "Conselhos de Classe",
  conselhos_turmas: "Turmas do Conselho",
  conselhos_servidores: "Participantes do Conselho",
  conselhos_atas: "Atas do Conselho",
  conselhos_assinaturas: "Assinaturas da Ata",
  conselhos_demandas: "Demandas do Conselho",
  conselhos_demandas_gerais: "Demandas Gerais do Conselho",
  conselhos_deliberacoes: "Deliberações do Conselho",
  conselhos_abonos: "Abonos de Faltas",
  conselhos_retificacoes: "Retificações de Média",
  pre_conselhos_links: "Links do Pré-Conselho",
  pre_conselhos_respostas: "Respostas do Pré-Conselho",
  registros_docentes: "Registros Docentes",
  encaminhamentos: "Encaminhamentos",
  encaminhamentos_acompanhamento: "Acompanhamentos",
  atendimentos: "Atendimentos (NAE)",
  notificacoes: "Notificações",
  importacoes: "Importações",
};

const PREPOSICOES = new Set(["de", "da", "do", "das", "dos", "e", "em", "por", "para"]);

function formatarIdentificador(valor: string): string {
  return valor
    .replace(/_/g, " ")
    .trim()
    .split(/\s+/)
    .map((palavra, idx) => {
      const lower = palavra.toLowerCase();
      if (idx > 0 && PREPOSICOES.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export const labelAcao = (acao: string) => acaoLabels[acao] ?? formatarIdentificador(acao);
export const labelTabela = (tabela: string) => tabelaLabels[tabela] ?? formatarIdentificador(tabela);

export const formatarData = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
export const formatarHora = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const filtrosVazios: FiltrosLogs = { busca: "", acao: "", tabela: "", usuarioId: "", de: "", ate: "" };

const ATRASO_BUSCA_MS = 400;

export function useLogsData() {
  const [logs, setLogs] = useState<LogAuditoria[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPaginaState] = useState<number>(DEFAULT_PAGE_SIZE);
  const [filtros, setFiltros] = useState<FiltrosLogs>(filtrosVazios);
  // A busca digitada só vai para a API depois de uma pausa na digitação.
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [opcoes, setOpcoes] = useState<OpcoesLogs>({ acoes: [], tabelas: [], usuarios: [] });
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [selecionado, setSelecionado] = useState<LogAuditoria | null>(null);
  const [recarregar, setRecarregar] = useState(0);

  useEffect(() => {
    fetchOpcoesLogs()
      .then(setOpcoes)
      .catch((err) => console.error("Erro ao carregar os filtros dos logs:", err));
  }, [recarregar]);

  useEffect(() => {
    const id = setTimeout(() => setBuscaAplicada(filtros.busca), ATRASO_BUSCA_MS);
    return () => clearTimeout(id);
  }, [filtros.busca]);

  // Ignora respostas de buscas já substituídas por outra.
  const { acao, tabela, usuarioId, de, ate } = filtros;
  useEffect(() => {
    let ativo = true;
    setLoading(true);
    fetchLogs({ busca: buscaAplicada, acao, tabela, usuarioId, de, ate }, pagina, porPagina)
      .then((res) => {
        if (!ativo) return;
        setLogs(res.itens);
        setTotal(res.total);
        setErro("");
      })
      .catch((err) => {
        if (!ativo) return;
        setLogs([]);
        setTotal(0);
        setErro(err instanceof Error ? err.message : "Erro ao carregar os logs.");
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, [buscaAplicada, acao, tabela, usuarioId, de, ate, pagina, porPagina, recarregar]);

  // Mudar um filtro volta para a primeira página.
  const setFiltro = (campo: keyof FiltrosLogs, valor: string) => {
    setFiltros((atual) => ({ ...atual, [campo]: valor }));
    setPagina(1);
  };

  const limparFiltros = () => {
    setFiltros(filtrosVazios);
    setBuscaAplicada("");
    setPagina(1);
  };

  const setPorPagina = (tamanho: number) => {
    setPorPaginaState(tamanho);
    setPagina(1);
  };

  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));

  return {
    logs,
    total,
    pagina,
    setPagina,
    porPagina,
    setPorPagina,
    totalPaginas,
    filtros,
    setFiltro,
    limparFiltros,
    temFiltro: Object.values(filtros).some(Boolean),
    opcoes,
    loading,
    erro,
    setErro,
    selecionado,
    setSelecionado,
    atualizar: () => setRecarregar((n) => n + 1),
  };
}
