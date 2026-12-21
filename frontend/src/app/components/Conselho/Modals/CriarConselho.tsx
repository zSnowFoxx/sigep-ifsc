import { useEffect, useState } from "react";
import { CalendarDays, ClipboardList, Clock, Flag, Layers, Link2, Play, ShieldCheck, X, Tag, UserCheck } from "lucide-react";
import {
  coordenadoresDasTurmas,
  pedagogicosDasTurmas,
  toDataRealizacao,
  type ConselhoRefs,
  type ServidorRef,
  type TurmaRef,
} from "../../../services/conselhoService";
import { LocalConselhoCampos } from "./LocalConselhoCampos";
import { StatusBanner } from "../../ui/StatusBanner";
import { Button } from "../../ui/Button";
import {
  erroDoLocal,
  localParaPayload,
  localVazio,
  type LocalConselho,
} from "../../../utils/localConselho";


import { useDialogo } from "../../../hooks/useDialogo";
import { navegarRadios } from "../../../utils/teclado";
import { useCombobox } from "../../../hooks/useCombobox";
export interface CriarConselhoInitialValues {
  tipo: 1 | 2;
  nome: string;
  turmaIds: number[];
  servidorIds?: number[];
  origemLabel?: string;
}

interface CriarConselhoProps {
  isOpen: boolean;
  refs: ConselhoRefs;
  cursosCoordenadosIds: Set<number>;
  initialValues?: CriarConselhoInitialValues | null;
  onClose: () => void;
  onConfirm: (dados: {
    nome: string;
    turmaIds: number[];
    servidorIds: number[];
    local: ReturnType<typeof localParaPayload> | null;
    // 1 = intermediário; 2 = final; 3 = pré-conselho (formulário anônimo para alunos).
    tipo: 1 | 2 | 3;
    // Só no final agendado; sem data, o conselho começa em andamento.
    dataRealizacao?: string;
  }) => Promise<void>;
}

export function CriarConselho({
  isOpen,
  refs,
  cursosCoordenadosIds,
  initialValues = null,
  onClose,
  onConfirm,
}: CriarConselhoProps) {
  const dialogoRef = useDialogo(onClose);
  const [fNome, setFNome] = useState("");
  const [fTurmas, setFTurmas] = useState<TurmaRef[]>([]);
  const [fTurmaInput, setFTurmaInput] = useState("");
  const [fTurmaOpen, setFTurmaOpen] = useState(false);
  const [fPartBusca, setFPartBusca] = useState("");
  const [fPartOpen, setFPartOpen] = useState(false);
  const [fParticipantesExtras, setFParticipantesExtras] = useState<ServidorRef[]>([]);
  const [fLocal, setFLocal] = useState<LocalConselho>(localVazio);
  const [fTipo, setFTipo] = useState<1 | 2 | 3>(1);
  const [fQuando, setFQuando] = useState<"agora" | "agendar">("agora");
  const [fData, setFData] = useState("");
  const [fHora, setFHora] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !initialValues) return;
    setFTipo(initialValues.tipo);
    setFNome(initialValues.nome);
    const turmasIniciais = refs.turmas.filter((t) => initialValues.turmaIds.includes(t.id));
    setFTurmas(turmasIniciais);
    const servidoresIniciais = (initialValues.servidorIds ?? [])
      .map((id) => refs.servidores.find((s) => s.id === id))
      .filter((s): s is ServidorRef => Boolean(s));
    setFParticipantesExtras(servidoresIniciais);
    setFLocal(localVazio());
    setFQuando("agora");
    setFData("");
    setFHora("");
    setFPartBusca("");
    setFTurmaInput("");
    setError("");
  }, [isOpen, initialValues, refs.turmas, refs.servidores]);

  const comboTurma = useCombobox();
  const comboParticipante = useCombobox();
  if (!isOpen) return null;

  const removeTurma = (id: number) =>
    setFTurmas((prev) => prev.filter((x) => x.id !== id));

  const addTurma = (t: TurmaRef) => {
    if (!fTurmas.some((x) => x.id === t.id)) setFTurmas((prev) => [...prev, t]);
    setFTurmaInput("");
    setFTurmaOpen(false);
  };

  const periodosPorId = new Map(refs.periodos.map((p) => [p.id, `${p.ano}.${p.semestre}`]));
  const rotuloTurma = (t: TurmaRef) => {
    const per = periodosPorId.get(t.periodo_id);
    return per ? `${t.nome} · ${per}` : t.nome;
  };

  const turmasSugeridas = refs.turmas
    .filter(
      (t) =>
        cursosCoordenadosIds.has(t.curso_id) &&
        !fTurmas.some((x) => x.id === t.id) &&
        rotuloTurma(t).toLowerCase().includes(fTurmaInput.toLowerCase())
    )
    .sort((a, b) => {
      const pa = periodosPorId.get(a.periodo_id) ?? "";
      const pb = periodosPorId.get(b.periodo_id) ?? "";
      return pb.localeCompare(pa) || a.nome.localeCompare(b.nome, "pt-BR");
    });

  const turmaIds = fTurmas.map((t) => t.id);
  const coordenadores = coordenadoresDasTurmas(turmaIds, refs);
  const coordenadorIds = new Set(coordenadores.map((c) => c.id));
  const { servidores: pedagogicos, faltantes: pendenciasPedagogicas } = pedagogicosDasTurmas(turmaIds, refs);
  const pedagogicoIds = new Set(pedagogicos.map((p) => p.id));

  // Participantes convocados: coordenadores + equipe pedagógica vinculada ao curso/semestre + extras.
  const participantes = [
    ...coordenadores,
    ...pedagogicos.filter((p) => !coordenadorIds.has(p.id)),
    ...fParticipantesExtras.filter((s) => !coordenadorIds.has(s.id) && !pedagogicoIds.has(s.id)),
  ];

  const servidoresSugeridos = refs.servidores.filter(
    (s) =>
      !participantes.some((p) => p.id === s.id) &&
      s.nome.toLowerCase().includes(fPartBusca.toLowerCase())
  );

  const addParticipante = (servidor: ServidorRef) => {
    if (participantes.some((p) => p.id === servidor.id)) return;
    setFParticipantesExtras((prev) => [...prev, servidor]);
    setFPartBusca("");
    setFPartOpen(false);
  };

  const removeParticipante = (id: number) =>
    setFParticipantesExtras((prev) => prev.filter((p) => p.id !== id));

  // Tanto o Intermediário quanto o Final podem começar agora ou ser agendados; o Pré-Conselho começa ao ser criado.
  const agendando = fTipo !== 3 && fQuando === "agendar";
  const faltaData = agendando && (!fData || !fHora);
  const erroLocalAtual = fTipo === 3 ? null : erroDoLocal(fLocal);

  const handleConfirm = async () => {
    setSaving(true);
    setError("");
    try {
      await onConfirm({
        nome: fNome.trim(),
        turmaIds,
        servidorIds: participantes.map((p) => p.id),
        local: fTipo === 3 ? null : localParaPayload(fLocal),
        tipo: fTipo,
        dataRealizacao: agendando ? toDataRealizacao(fData, fHora) : undefined,
      });
      setFNome("");
      setFLocal(localVazio());
      setFTipo(1);
      setFQuando("agora");
      setFData("");
      setFHora("");
      setFTurmas([]);
      setFParticipantesExtras([]);
      setFPartBusca("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar o conselho.");
    } finally {
      setSaving(false);
    }
  };

  const cbTurma = comboTurma.configurar({ itens: turmasSugeridas, aberto: fTurmaOpen, setAberto: setFTurmaOpen, escolher: addTurma });
  const cbParticipante = comboParticipante.configurar({ itens: servidoresSugeridos, aberto: fPartOpen, setAberto: setFPartOpen, escolher: addParticipante });
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full flex flex-col bg-card rounded-2xl shadow-2xl"
        style={{ maxWidth: "560px", maxHeight: "92vh" }}
        ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby="modal-criar-conselho-titulo" onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-4 rounded-t-2xl flex items-center justify-between shrink-0"
          style={{
            background:
              "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <ClipboardList size={18} color="white" />
            </div>
            <div>
              <p className="text-xs font-medium text-white/60">
                Conselho de Classe · Novo Conselho
              </p>
              <h2 id="modal-criar-conselho-titulo" className="text-sm font-bold text-white">
                Criar novo conselho de classe
              </h2>
            </div>
          </div>
          <button aria-label="Fechar"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-all shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
          {initialValues?.origemLabel && (
            <div className="rounded-xl bg-[#f0f9f4] border border-primary/25 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-foreground">
              <ShieldCheck size={15} className="text-primary shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Os dados anônimos coletados em <strong>{initialValues.origemLabel}</strong> serão transferidos automaticamente para este conselho. Preencha abaixo o local, modalidade, data e convocações.
              </p>
            </div>
          )}

          {/* Campo: Etapa do conselho */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Etapa do conselho <span className="text-red-500">*</span>
            </label>
            <div
              role="radiogroup" onKeyDown={navegarRadios}
              aria-label="Etapa do conselho"
              className={`grid grid-cols-1 gap-2 ${initialValues ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}
            >
              {([
                ...(!initialValues
                  ? [{ valor: 3 as const, rotulo: "Pré-Conselho", descricao: "Gera link externo anônimo para os estudantes responderem antes da reunião.", Icone: Link2 }]
                  : []),
                { valor: 1 as const, rotulo: "Intermediário", descricao: "Acompanhamento no meio do período; o final é agendado depois.", Icone: Layers },
                { valor: 2 as const, rotulo: "Conselho Final", descricao: "Deliberação final do período (pode iniciar agora ou agendar).", Icone: Flag },
              ]).map(({ valor, rotulo, descricao, Icone }) => {
                const ativo = fTipo === valor;
                return (
                  <button
                    key={valor}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    onClick={() => setFTipo(valor)}
                    className={`flex items-start gap-2.5 text-left px-3 py-2.5 rounded-xl border-2 transition-all ${
                      ativo ? "border-primary bg-[#f0f9f4]" : "border-border hover:border-primary/40 bg-card"
                    }`}
                  >
                    <Icone size={16} className={`mt-0.5 shrink-0 ${ativo ? "text-primary" : "text-muted-foreground"}`} />
                    <span>
                      <span className={`block text-xs font-bold ${ativo ? "text-primary" : "text-foreground"}`}>{rotulo}</span>
                      <span className="block text-[11px] text-muted-foreground leading-snug mt-0.5">{descricao}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Realização do conselho (Intermediário ou Final): agora ou em data marcada */}
          {fTipo !== 3 && (
            <div className="space-y-3">
              <div role="radiogroup" onKeyDown={navegarRadios} aria-label="Realização" className="grid grid-cols-2 gap-2">
                {([
                  { valor: "agora", rotulo: "Iniciar agora", Icone: Play },
                  { valor: "agendar", rotulo: "Agendar data", Icone: CalendarDays },
                ] as const).map(({ valor, rotulo, Icone }) => {
                  const ativo = fQuando === valor;
                  return (
                    <button
                      key={valor}
                      type="button"
                      role="radio"
                      aria-checked={ativo}
                      onClick={() => setFQuando(valor)}
                      className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-bold transition-all ${
                        ativo ? "border-primary bg-[#f0f9f4] text-primary" : "border-border text-foreground hover:border-primary/40"
                      }`}
                    >
                      <Icone size={13} />
                      {rotulo}
                    </button>
                  );
                })}
              </div>
              {agendando && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="criar-conselho-data" className="block text-xs font-semibold text-foreground mb-1.5">
                      Data <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <CalendarDays size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input id="criar-conselho-data"
                        type="date"
                        value={fData}
                        onChange={(e) => setFData(e.target.value)}
                        className="w-full text-sm pl-9 pr-3 py-2.5 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 text-foreground transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="criar-conselho-horario" className="block text-xs font-semibold text-foreground mb-1.5">
                      Horário <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Clock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input id="criar-conselho-horario"
                        type="time"
                        value={fHora}
                        onChange={(e) => setFHora(e.target.value)}
                        className="w-full text-sm pl-9 pr-3 py-2.5 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 text-foreground transition-all"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Campo: Nome de Identificação */}
          <div>
            <label htmlFor="criar-conselho-nome-de-identificacao" className="block text-xs font-semibold text-foreground mb-1">
              Nome de Identificação <span className="text-red-500">*</span>
            </label>
            <p className="text-xs text-muted-foreground mb-1.5">
              Use um nome fácil para identificar este conselho depois, ex:{" "}
              {fTipo === 3
                ? '"Pré-Conselho TDS 2026.2"'
                : fTipo === 2
                  ? '"Final TDS 2026.2"'
                  : '"Intermediário TDS 2026.2"'}
            </p>
            <input id="criar-conselho-nome-de-identificacao"
              type="text"
              value={fNome}
              onChange={(e) => setFNome(e.target.value)}
              placeholder={
                fTipo === 3
                  ? "Ex: Pré-Conselho — TDS 2026.2"
                  : fTipo === 2
                    ? "Ex: Conselho Final — TDS 2026.2"
                    : "Ex: Conselho Intermediário — TDS 2026.2"
              }
              className="w-full text-sm px-3 py-2.5 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all"
            />
          </div>

          {/* Campo: Turmas Vinculadas */}
          <div>
            <label htmlFor="criar-conselho-turma-s-vinculada-s" className="block text-xs font-semibold text-foreground mb-1.5">
              Turma(s) Vinculada(s) <span className="text-red-500">*</span>
              <span className="font-normal text-muted-foreground ml-1">
                (suporta múltiplas turmas)
              </span>
            </label>
            <div
              className="min-h-11 flex flex-wrap gap-1.5 px-3 py-2 rounded-lg border border-border bg-[#f7f8fa] cursor-text transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10"
              onClick={() => setFTurmaOpen(true)}
            >
              {fTurmas.map((t) => (
                <span
                  key={t.id}
                  className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    background: "var(--secondary)",
                    color: "var(--primary)",
                  }}
                >
                  {rotuloTurma(t)}
                  <button aria-label={`Remover turma ${rotuloTurma(t)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeTurma(t.id);
                    }}
                    className="hover:text-red-500 transition-colors"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
              <input {...cbTurma.inputProps} id="criar-conselho-turma-s-vinculada-s"
                type="text"
                value={fTurmaInput}
                onChange={(e) => {
                  setFTurmaInput(e.target.value);
                  setFTurmaOpen(true);
                }}
                onFocus={() => setFTurmaOpen(true)}
                onBlur={() => setTimeout(() => setFTurmaOpen(false), 150)}
                placeholder={fTurmas.length === 0 ? "Buscar turma..." : ""}
                className="flex-1 min-w-25 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
              />
            </div>
            {fTurmaOpen && turmasSugeridas.length > 0 && (
              <div {...cbTurma.listaProps}
                className="mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 z-10 relative max-h-52 overflow-y-auto"
                style={{
                  boxShadow:
                    "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)",
                }}
              >
                {turmasSugeridas.map((t, i) => (
                  <button {...cbTurma.opcaoProps(i)}
                    key={t.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTurma(t);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm text-foreground hover:bg-[#f0fdf4] hover:text-[#0f4a23] transition-colors flex items-center justify-between gap-2 ${cbTurma.ativo === i ? "bg-[#f0fdf4]" : ""}`}
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      <Tag size={11} className="text-muted-foreground shrink-0" />
                      <span className="truncate">{t.nome}</span>
                    </span>
                    {periodosPorId.get(t.periodo_id) && (
                      <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                        {periodosPorId.get(t.periodo_id)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Local da Reunião (não se aplica ao Pré-Conselho online) */}
          {fTipo !== 3 && <LocalConselhoCampos valor={fLocal} onChange={setFLocal} />}

          {/* Participantes Convocados */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div
              className="px-4 py-3 border-b border-border flex items-center justify-between"
              style={{ background: "#f7f8fa" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-1 h-4 rounded-full shrink-0"
                  style={{ background: "var(--primary)" }}
                />
                <span className="text-xs font-bold text-foreground">
                  Participantes Convocados
                </span>
              </div>
              <span
                className="text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center"
                style={{
                  background: "var(--primary)",
                  color: "white",
                }}
              >
                {participantes.length}
              </span>
            </div>
            <div className="px-4 py-3 space-y-3 bg-card">
              <p className="text-xs text-muted-foreground leading-relaxed">
                O coordenador do curso e os membros da Equipe Pedagógica vinculados ao curso/semestre são incluídos
                automaticamente. Adicione os demais servidores que participarão da reunião para registrar presença e
                habilitar a assinatura da ata.
              </p>
              {pendenciasPedagogicas.length > 0 && (
                <StatusBanner
                  variant="warning"
                  layout="card"
                  message={`Vincule ao menos um servidor da Equipe Pedagógica em Cadastros → Cursos antes de criar o conselho: ${pendenciasPedagogicas
                    .map((p) => `${p.cursoNome} (${p.periodoLabel})`)
                    .join(", ")}.`}
                />
              )}
              <div className="relative">
                <UserCheck
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input aria-label="Buscar servidor por nome" {...cbParticipante.inputProps}
                  type="text"
                  value={fPartBusca}
                  onChange={(e) => {
                    setFPartBusca(e.target.value);
                    setFPartOpen(true);
                  }}
                  onFocus={() => setFPartOpen(true)}
                  onBlur={() => setTimeout(() => setFPartOpen(false), 150)}
                  placeholder="Buscar servidor por nome..."
                  className="w-full text-sm pl-9 pr-3 py-2 rounded-lg border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all"
                />
                {fPartOpen && servidoresSugeridos.length > 0 && (
                  <div {...cbParticipante.listaProps}
                    className="absolute top-full left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 z-10 max-h-52 overflow-y-auto"
                    style={{
                      boxShadow:
                        "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)",
                    }}
                  >
                    {servidoresSugeridos.map((s, i) => (
                      <button {...cbParticipante.opcaoProps(i)}
                        key={s.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          addParticipante(s);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm text-foreground hover:bg-[#f0fdf4] hover:text-[#0f4a23] flex items-center gap-2 transition-colors ${cbParticipante.ativo === i ? "bg-[#f0fdf4]" : ""}`}
                      >
                        <UserCheck size={11} className="text-muted-foreground shrink-0" />
                        {s.nome}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="min-h-12 flex flex-wrap gap-1.5 p-3 rounded-lg border border-border bg-[#f7f8fa]">
                {participantes.map((p) => {
                  const isCoord = coordenadorIds.has(p.id);
                  const isPed = pedagogicoIds.has(p.id);
                  return (
                    <span
                      key={p.id}
                      className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border"
                      style={{
                        background: "var(--secondary)",
                        color: "var(--primary)",
                        borderColor: "var(--accent)",
                      }}
                    >
                      {p.nome}
                      {isCoord ? (
                        <span className="text-[10px] opacity-75">(Coord.)</span>
                      ) : isPed ? (
                        <span className="text-[10px] opacity-75">(Pedagógico)</span>
                      ) : (
                        <button aria-label={`Remover ${p.nome}`}
                          type="button"
                          onClick={() => removeParticipante(p.id)}
                          className="hover:opacity-60 transition-opacity ml-0.5"
                        >
                          <X size={10} />
                        </button>
                      )}
                    </span>
                  );
                })}
                {participantes.length === 0 && (
                  <p className="text-xs text-muted-foreground italic">
                    Selecione turmas ou adicione servidores participantes.
                  </p>
                )}
              </div>
            </div>
          </div>

          {error && <StatusBanner variant="error" layout="card" message={error} />}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-4 border-t border-border flex gap-2 shrink-0 rounded-b-2xl"
          style={{ background: "#fafbfc" }}
        >
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            fullWidth
            loading={saving}
            disabled={
              !fNome.trim() ||
              fTurmas.length === 0 ||
              pendenciasPedagogicas.length > 0 ||
              faltaData ||
              erroLocalAtual !== null
            }
            title={erroLocalAtual ?? undefined}
            onClick={handleConfirm}
          >
            {saving
              ? agendando ? "Agendando..." : "Criando..."
              : agendando ? "Agendar e convocar participantes" : "Criar e visualizar conselho"}
          </Button>
        </div>
      </div>
    </div>
  );
}
