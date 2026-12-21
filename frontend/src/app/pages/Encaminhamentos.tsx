import { useCallback, useEffect, useState } from "react";
import type { Encaminhamento } from "../types/encaminhamentos";
import type { Aluno } from "../types/conselho";
import {
  carregarEncaminhamentos,
  criarEncaminhamento,
  finalizarEncaminhamento,
  registrarRelato,
  carregarServidores
} from "../services/encaminhamentosService";
import type { ServidorRef } from "../services/conselhoService";
import { normalizar } from "../utils/busca";

import EncaminhamentosHeader from "../components/Encaminhamentos/EncaminhamentosHeader";
import EncaminhamentosFiltros from "../components/Encaminhamentos/EncaminhamentosFiltros";
import EncaminhamentosQuadros from "../components/Encaminhamentos/EncaminhamentosQuadros";
import EncaminhamentosCard from "../components/Encaminhamentos/EncaminhamentosCard";
import ModalEncaminhamento from "../components/Conselho/Modals/ModalEncaminhamento";
import { StatusBanner } from "../components/ui/StatusBanner";

// Prazo a partir do qual um encaminhamento em aberto conta como "vencendo" (inclui os vencidos).
const DIAS_ALERTA_PRAZO = 7;

function estaVencendo(card: Encaminhamento) {
  if (card.status === "concluido" || !card.prazo) return false;
  const [dia, mes, ano] = card.prazo.split("/").map(Number);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dias = (new Date(ano, mes - 1, dia).getTime() - hoje.getTime()) / 86_400_000;
  return dias <= DIAS_ALERTA_PRAZO;
}

interface EncaminhamentosProps {
  // encaminhamentos.registrar: registrar relatos e alterar responsável, prazo e situação.
  podeRegistrar: boolean;
  // encaminhamentos.ver_todos: sem ela, a API devolve só os encaminhamentos em que o usuário está envolvido.
  veTodos: boolean;
}

export default function Encaminhamentos({ podeRegistrar, veTodos }: EncaminhamentosProps) {
  const [cards, setCards] = useState<Encaminhamento[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [selected, setSelected] = useState<Encaminhamento | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState("");

  // Novo encaminhamento modal state
  const [novoEncOpen, setNovoEncOpen] = useState(false);
  const [neMatricula, setNeMatricula] = useState("");
  const [neTitulo, setNeTitulo] = useState("");
  const [neCategoria, setNeCategoria] = useState("");
  const [neServidorId, setNeServidorId] = useState("");
  const [neDescricao, setNeDescricao] = useState("");
  const [erroNovoEnc, setErroNovoEnc] = useState("");

  // Filter toolbar state
  const [filterSearch, setFilterSearch] = useState("");
  const [filterCategoria, setFilterCategoria] = useState("");
  const [filterSetor, setFilterSetor] = useState("");
  const [filterOrigem, setFilterOrigem] = useState("");
  const [filterUrgentes, setFilterUrgentes] = useState(false);

  // Details modal state
  const [novoRelato, setNovoRelato] = useState("");
  const [parecerFinal, setParecerFinal] = useState("");
  const [finalizando, setFinalizando] = useState(false);
  const [savedRelato, setSavedRelato] = useState(false);

  const [servidores, setServidores] = useState<ServidorRef[]>([]);
  useEffect(() => {
    carregarServidores().then(setServidores).catch(console.error);
  }, []);

  // Retorna a lista atualizada para o modal aberto acompanhar as mudanças.
  const load = useCallback(async () => {
    try {
      const dados = await carregarEncaminhamentos();
      setCards(dados.encaminhamentos);
      setAlunos(dados.alunos);
      setError("");
      return dados.encaminhamentos;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar os encaminhamentos.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // O valor selecionado continua na lista mesmo que nenhum card o tenha mais após recarregar;
  // senão o select mostraria "(Todos)" com o filtro ainda ativo.
  const opcoes = (valores: string[], selecionado: string) =>
    [...new Set([...valores, selecionado].filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const categorias = opcoes(cards.map((c) => c.categoria), filterCategoria);
  const setores = opcoes(cards.map((c) => c.responsavel), filterSetor);
  const origens = opcoes(cards.map((c) => c.origem), filterOrigem);

  const busca = normalizar(filterSearch).replace(/^#/, "");

  const matchesFilter = (card: Encaminhamento) => {
    if (
      busca &&
      !normalizar(card.aluno).includes(busca) &&
      !card.matricula.includes(busca) &&
      !String(card.id).includes(busca)
    )
      return false;
    if (filterCategoria && card.categoria !== filterCategoria) return false;
    if (filterSetor && card.responsavel !== filterSetor) return false;
    if (filterOrigem && card.origem !== filterOrigem) return false;
    if (filterUrgentes && !card.urgente && !estaVencendo(card)) return false;
    return true;
  };

  const anyFilter =
    Boolean(filterSearch || filterCategoria || filterSetor || filterOrigem || filterUrgentes);

  const clearFilters = () => {
    setFilterSearch("");
    setFilterCategoria("");
    setFilterSetor("");
    setFilterOrigem("");
    setFilterUrgentes(false);
  };

  const openModal = (card: Encaminhamento) => {
    setSelected(card);
    setNovoRelato("");
    setParecerFinal(card.parecer);
    setFinalizando(false);
    setSavedRelato(false);
    setErroModal("");
  };

  const closeModal = () => {
    if (salvando) return;
    setSelected(null);
    setFinalizando(false);
  };

  // Executa uma alteração no backend e recarrega o quadro, mantendo o modal sincronizado.
  const executar = async (acao: (card: Encaminhamento) => Promise<void>) => {
    if (!selected || salvando) return false;
    setSalvando(true);
    setErroModal("");
    try {
      await acao(selected);
      const atualizados = await load();
      setSelected(atualizados?.find((c) => c.id === selected.id) ?? null);
      return true;
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : "Erro ao salvar o encaminhamento.");
      return false;
    } finally {
      setSalvando(false);
    }
  };

  const saveRelato = async () => {
    const texto = novoRelato.trim();
    if (!texto) return;
    const ok = await executar((card) => registrarRelato(card, texto));
    if (!ok) return;
    setNovoRelato("");
    setSavedRelato(true);
    setTimeout(() => setSavedRelato(false), 2500);
  };

  const finalizar = async () => {
    const parecer = parecerFinal.trim();
    if (!parecer) return;
    const ok = await executar((card) => finalizarEncaminhamento(card.id, parecer));
    if (!ok) return;
    setSelected(null);
    setFinalizando(false);
  };

  const abrirNovoEnc = () => {
    setNeMatricula("");
    setNeTitulo("");
    setNeCategoria("");
    setNeServidorId("");
    setNeDescricao("");
    setErroNovoEnc("");
    setNovoEncOpen(true);
  };

  const submitNovoEnc = async () => {
    const aluno = alunos.find((a) => a.matricula === neMatricula);
    if (!aluno || !neTitulo.trim() || !neCategoria || salvando) return;
    setSalvando(true);
    setErroNovoEnc("");
    try {
      await criarEncaminhamento({
        alunoId: aluno.id,
        titulo: neTitulo,
        categoria: neCategoria,
        descricao: neDescricao,
        servidorResponsavelId: neServidorId ? Number(neServidorId) : null,
      });
      setNovoEncOpen(false);
      await load();
    } catch (err) {
      setErroNovoEnc(err instanceof Error ? err.message : "Erro ao criar o encaminhamento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <EncaminhamentosHeader
        cards={cards}
        onNovoEncaminhamento={podeRegistrar ? abrirNovoEnc : undefined}
        filtrosRelatorio={{
          busca: filterSearch,
          categoria: filterCategoria,
          responsavel: filterSetor,
          origem: filterOrigem,
        }}
      />

      {error && <StatusBanner variant="error" message={error} onClose={() => setError("")} />}
      {!veTodos && (
        <StatusBanner
          variant="info"
          message="Você vê apenas os encaminhamentos em que está envolvido: abertos por você, sob sua responsabilidade, com registros seus, de conselhos em que foi convocado ou de turmas do curso que coordena."
        />
      )}

      <EncaminhamentosFiltros
        filterSearch={filterSearch}
        setFilterSearch={setFilterSearch}
        filterCategoria={filterCategoria}
        setFilterCategoria={setFilterCategoria}
        filterSetor={filterSetor}
        setFilterSetor={setFilterSetor}
        filterOrigem={filterOrigem}
        setFilterOrigem={setFilterOrigem}
        filterUrgentes={filterUrgentes}
        setFilterUrgentes={setFilterUrgentes}
        categorias={categorias}
        setores={setores}
        origens={origens}
        anyFilter={anyFilter}
        onClearFilters={clearFilters}
      />

      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-16">
          Carregando encaminhamentos...
        </p>
      ) : (
        <EncaminhamentosQuadros
          cards={cards}
          matchesFilter={matchesFilter}
          onOpenModal={openModal}
        />
      )}

      <EncaminhamentosCard
        selected={selected}
        onClose={closeModal}
        novoRelato={novoRelato}
        setNovoRelato={setNovoRelato}
        savedRelato={savedRelato}
        setSavedRelato={setSavedRelato}
        saveRelato={saveRelato}
        finalizando={finalizando}
        setFinalizando={setFinalizando}
        parecerFinal={parecerFinal}
        setParecerFinal={setParecerFinal}
        finalizar={finalizar}
        salvando={salvando}
        erro={erroModal}
        servidores={servidores}
        somenteLeitura={!podeRegistrar}
      />

      {novoEncOpen && (
        <ModalEncaminhamento
          setNovoEncOpen={setNovoEncOpen}
          alunos={alunos}
          servidores={servidores}
          neMatricula={neMatricula}
          setNeMatricula={setNeMatricula}
          neTitulo={neTitulo}
          setNeTitulo={setNeTitulo}
          neCategoria={neCategoria}
          setNeCategoria={setNeCategoria}
          neServidorId={neServidorId}
          setNeServidorId={setNeServidorId}
          neDescricao={neDescricao}
          setNeDescricao={setNeDescricao}
          salvando={salvando}
          submitNovoEnc={submitNovoEnc}
          erro={erroNovoEnc}
        />
      )}
    </div>
  );
}