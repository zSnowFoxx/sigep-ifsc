import { useCallback, useEffect, useMemo, useState } from "react";
import { HandHeart, History, Lock, Plus, Search, X } from "lucide-react";

import { Button } from "../components/ui/Button";
import { CustomSelect } from "../components/ui/CustomSelect";
import { StatusBanner } from "../components/ui/StatusBanner";
import { Th } from "../components/ui/TablePrimitives";
import { PaginationBar, usePagination } from "../components/ui/Pagination";
import { showConfirm } from "../components/ui/DialogProvider";
import ModalAtendimentoSocial from "../components/AtendimentoSocial/ModalAtendimentoSocial";
import ModalHistoricoSocial from "../components/AtendimentoSocial/ModalHistoricoSocial";
import { BotaoRelatorioPdf } from "../components/ui/BotaoRelatorioPdf";
import {
  MODALIDADES,
  MOTIVOS_SOCIAIS,
  atualizarAtendimentoSocial,
  criarAtendimentoSocial,
  cursoSemestre,
  dataBr,
  excluirAtendimentoSocial,
  listarAlunosSociais,
  listarAtendimentosSociais,
  rotuloModalidade,
  type AlunoSocial,
  type AtendimentoSocial as Atendimento,
  type AtendimentoSocialForm,
} from "../services/atendimentoSocialService";

type Formulario = { atendimento: Atendimento | null; aluno: AlunoSocial | null } | null;
type Historico = { alunoId: number; destaqueId: number | null } | null;

const iniciais = (nome: string) =>
  nome
    .split(" ")
    .filter((n) => n.length > 1)
    .slice(0, 2)
    .map((n) => n[0])
    .join("");

// Atendimento Social: formulário e histórico de acompanhamento, exclusivos da assistente social.
export default function AtendimentoSocial() {
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [alunos, setAlunos] = useState<AlunoSocial[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [busca, setBusca] = useState("");
  const [filtroMotivo, setFiltroMotivo] = useState("");
  const [filtroModalidade, setFiltroModalidade] = useState("");

  const [formulario, setFormulario] = useState<Formulario>(null);
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [historico, setHistorico] = useState<Historico>(null);

  const carregar = useCallback(async () => {
    const [lista, alunosApi] = await Promise.all([listarAtendimentosSociais(), listarAlunosSociais()]);
    setAtendimentos(lista);
    setAlunos(alunosApi);
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarAtendimentosSociais(), listarAlunosSociais()])
      .then(([lista, alunosApi]) => {
        if (!ativo) return;
        setAtendimentos(lista);
        setAlunos(alunosApi);
      })
      .catch((e: Error) => ativo && setErro(e.message || "Não foi possível carregar os atendimentos sociais."))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return atendimentos.filter(
      (a) =>
        (!termo || a.aluno_nome.toLowerCase().includes(termo) || a.aluno_matricula.toLowerCase().includes(termo)) &&
        (!filtroMotivo || a.motivo === filtroMotivo) &&
        (!filtroModalidade || a.modalidade === filtroModalidade)
    );
  }, [atendimentos, busca, filtroMotivo, filtroModalidade]);

  const pag = usePagination(filtrados);
  const alunosAtendidos = useMemo(() => new Set(atendimentos.map((a) => a.aluno_id)).size, [atendimentos]);
  const totalPorAluno = useMemo(() => {
    const mapa = new Map<number, number>();
    for (const a of atendimentos) mapa.set(a.aluno_id, (mapa.get(a.aluno_id) ?? 0) + 1);
    return mapa;
  }, [atendimentos]);

  const abrirNovo = (aluno: AlunoSocial | null = null) => {
    setErroForm("");
    setSucesso("");
    setFormulario({ atendimento: null, aluno });
  };

  const salvar = async (dados: AtendimentoSocialForm) => {
    setSalvando(true);
    setErroForm("");
    try {
      if (formulario?.atendimento) {
        await atualizarAtendimentoSocial(formulario.atendimento.id, dados);
        setSucesso("Atendimento social atualizado.");
      } else {
        await criarAtendimentoSocial(dados);
        setSucesso("Atendimento social registrado no histórico do aluno.");
      }
      await carregar();
      setFormulario(null);
    } catch (e) {
      setErroForm((e as Error).message || "Não foi possível salvar o atendimento.");
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async (a: Atendimento) => {
    const ok = await showConfirm({
      variant: "danger",
      title: "Excluir atendimento social",
      message: `Excluir o atendimento de ${dataBr(a.data_atendimento)} de ${a.aluno_nome}? Ele sai do histórico do aluno e do resumo dos conselhos.`,
    });
    if (!ok) return;
    try {
      await excluirAtendimentoSocial(a.id);
      await carregar();
      setSucesso("Atendimento social excluído.");
    } catch (e) {
      setErro((e as Error).message || "Não foi possível excluir o atendimento.");
    }
  };

  const alunoDoHistorico = historico
    ? alunos.find((al) => al.id === historico.alunoId) ??
      (() => {
        const a = atendimentos.find((x) => x.aluno_id === historico.alunoId);
        return a ? { id: a.aluno_id, nome: a.aluno_nome, matricula: a.aluno_matricula } : null;
      })()
    : null;

  const filtrando = Boolean(busca || filtroMotivo || filtroModalidade);

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden relative">
      {/* Cabeçalho */}
      <div className="bg-card border-b border-border px-6 py-4 shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <HandHeart size={16} style={{ color: "var(--primary)" }} />
              <h1 className="text-base font-bold text-foreground">Atendimento Social</h1>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Lock size={10} />
              Restrito à assistente social. Os conselhos de classe veem só a data, a modalidade e o motivo de cada
              atendimento do aluno.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <BotaoRelatorioPdf
              caminho="atendimentos-sociais"
              params={{ motivo: filtroMotivo, modalidade: filtroModalidade, busca }}
              nomeArquivo="relatorio-atendimentos-sociais.pdf"
              titulo="Emitir a lista de atendimentos em PDF (sem o conteúdo dos registros)"
            />
            <Button variant="primary" onClick={() => abrirNovo()} className="shrink-0">
              <Plus size={15} />
              Novo Atendimento
            </Button>
          </div>
        </div>
      </div>

      {erro && <StatusBanner variant="error" message={erro} onClose={() => setErro("")} />}
      {sucesso && <StatusBanner variant="success" message={sucesso} onClose={() => setSucesso("")} />}

      {/* Filtros */}
      <div className="bg-card border-b border-border px-6 py-3 shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-56 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Buscar aluno por nome ou matrícula"
              type="text"
              placeholder="Buscar aluno por nome ou matrícula..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all"
            />
            {busca && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setBusca("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X size={12} />
              </button>
            )}
          </div>
          <CustomSelect
            value={filtroMotivo}
            onChange={setFiltroMotivo}
            placeholder="Motivo principal"
            className="min-w-64"
            triggerClassName="px-3 py-2 text-sm rounded-lg bg-[#f7f8fa]"
            options={[{ value: "", label: "Motivo principal" }, ...MOTIVOS_SOCIAIS.map((m) => ({ value: m, label: m }))]}
          />
          <CustomSelect
            value={filtroModalidade}
            onChange={setFiltroModalidade}
            placeholder="Modalidade"
            className="min-w-40"
            triggerClassName="px-3 py-2 text-sm rounded-lg bg-[#f7f8fa]"
            options={[{ value: "", label: "Modalidade" }, ...MODALIDADES]}
          />
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setFiltroMotivo("");
                setFiltroModalidade("");
              }}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <X size={11} /> Limpar
            </button>
          )}
          <span className="ml-auto text-xs text-muted-foreground">
            {atendimentos.length} atendimento{atendimentos.length !== 1 ? "s" : ""} · {alunosAtendidos} aluno
            {alunosAtendidos !== 1 ? "s" : ""} acompanhado{alunosAtendidos !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Lista */}
      <div className="flex-1 overflow-y-auto">
        {carregando ? (
          <p className="text-sm text-muted-foreground text-center py-16">Carregando atendimentos sociais...</p>
        ) : (
          <div className="mx-6 my-5 bg-card rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#f7f8fa] border-b border-border">
                    <Th>Data</Th>
                    <Th>Aluno</Th>
                    <Th>Curso e Semestre</Th>
                    <Th>Modalidade</Th>
                    <Th>Motivo Principal</Th>
                    <Th>Histórico</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <HandHeart size={20} className="text-muted-foreground/40" />
                          <p className="text-sm text-muted-foreground">
                            {filtrando ? "Nenhum atendimento encontrado com esses filtros." : "Nenhum atendimento social registrado ainda."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    pag.pageItems.map((a) => {
                      const total = totalPorAluno.get(a.aluno_id) ?? 1;
                      return (
                        <tr key={a.id} className="border-b border-border last:border-0 hover:bg-[#f7f8fa] transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-foreground">
                            {dataBr(a.data_atendimento)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                                style={{ background: "var(--secondary)", color: "var(--primary)" }}
                              >
                                {iniciais(a.aluno_nome)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-foreground">{a.aluno_nome}</p>
                                <p className="text-xs text-muted-foreground font-mono">{a.aluno_matricula}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-foreground">{cursoSemestre(a)}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs bg-[#f0f2f5] text-foreground px-2 py-1 rounded-md font-medium whitespace-nowrap">
                              {rotuloModalidade(a.modalidade)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-foreground max-w-64">
                            {a.motivo === "Outros" && a.motivo_outro ? `Outros: ${a.motivo_outro}` : a.motivo}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setHistorico({ alunoId: a.aluno_id, destaqueId: a.id })}
                              className="flex items-center gap-1.5 text-xs font-semibold transition-colors hover:underline whitespace-nowrap"
                              style={{ color: "var(--primary)" }}
                            >
                              <History size={12} />
                              Ver histórico ({total})
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={pag.page}
              totalPages={pag.totalPages}
              totalItems={pag.totalItems}
              startIndex={pag.startIndex}
              endIndex={pag.endIndex}
              pageSize={pag.pageSize}
              onPageChange={pag.setPage}
              onPageSizeChange={pag.setPageSize}
              itemLabel={filtrados.length < atendimentos.length ? `de ${atendimentos.length} atendimentos` : "atendimentos"}
            />
          </div>
        )}
      </div>

      {historico && alunoDoHistorico && (
        <ModalHistoricoSocial
          aluno={alunoDoHistorico}
          atendimentos={atendimentos.filter((a) => a.aluno_id === historico.alunoId)}
          destaqueId={historico.destaqueId}
          onClose={() => setHistorico(null)}
          onNovo={() => {
            const aluno = alunos.find((al) => al.id === historico.alunoId) ?? null;
            setHistorico(null);
            abrirNovo(aluno);
          }}
          onEditar={(a) => {
            setHistorico(null);
            setErroForm("");
            setSucesso("");
            setFormulario({ atendimento: a, aluno: null });
          }}
          onExcluir={excluir}
        />
      )}

      {formulario && (
        <ModalAtendimentoSocial
          key={formulario.atendimento?.id ?? `novo-${formulario.aluno?.id ?? 0}`}
          alunos={alunos}
          atendimento={formulario.atendimento}
          alunoInicial={formulario.aluno}
          salvando={salvando}
          erro={erroForm}
          onClose={() => setFormulario(null)}
          onSalvar={salvar}
        />
      )}
    </div>
  );
}
