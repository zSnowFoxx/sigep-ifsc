import { useMemo, useState, type ReactNode } from "react";
import { Calendar, CheckCircle, HandHeart, Lock, Search, X } from "lucide-react";
import { Button } from "../ui/Button";
import {
  MODALIDADES,
  MOTIVOS_SOCIAIS,
  cursoSemestre,
  hojeIso,
  type AlunoSocial,
  type AtendimentoSocial,
  type AtendimentoSocialForm,
  type Modalidade,
} from "../../services/atendimentoSocialService";


import { useDialogo } from "../../hooks/useDialogo";
import { useCombobox } from "../../hooks/useCombobox";

import { navegarRadios } from "../../utils/teclado";
interface ModalAtendimentoSocialProps {
  alunos: AlunoSocial[];
  // Presente na edição.
  atendimento?: AtendimentoSocial | null;
  // Novo atendimento já com o aluno escolhido (a partir do histórico).
  alunoInicial?: AlunoSocial | null;
  salvando: boolean;
  erro: string;
  onClose: () => void;
  onSalvar: (dados: AtendimentoSocialForm) => void;
}

const campo =
  "w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all";

function Rotulo({
  children,
  obrigatorio,
  htmlFor,
  id,
}: {
  children: ReactNode;
  obrigatorio?: boolean;
  htmlFor?: string;
  id?: string;
}) {
  return (
    <label htmlFor={htmlFor} id={id} className="block text-xs font-semibold text-foreground mb-1.5">
      {children}
      {obrigatorio && (
        <span className="text-red-500">
          {" "}
          <span aria-hidden="true">*</span>
          <span className="sr-only">(obrigatório)</span>
        </span>
      )}
    </label>
  );
}

// Marcador de opção única desenhado em SVG (fica centrado em qualquer zoom).
function Radio({ marcado }: { marcado: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <circle cx="7" cy="7" r="6" fill="white" stroke={marcado ? "#15622f" : "#9ca3af"} strokeWidth="1.5" />
      {marcado && <circle cx="7" cy="7" r="3" fill="#15622f" />}
    </svg>
  );
}

export default function ModalAtendimentoSocial({
  alunos,
  atendimento,
  alunoInicial,
  salvando,
  erro,
  onClose,
  onSalvar,
}: ModalAtendimentoSocialProps) {
  const dialogoRef = useDialogo(onClose);
  const alunoDoAtendimento = atendimento ? alunos.find((a) => a.id === atendimento.aluno_id) ?? null : null;
  const [aluno, setAluno] = useState<AlunoSocial | null>(alunoDoAtendimento ?? alunoInicial ?? null);
  const [busca, setBusca] = useState("");
  const [sugestoesAbertas, setSugestoesAbertas] = useState(false);
  const [data, setData] = useState(atendimento?.data_atendimento ?? hojeIso());
  const [modalidade, setModalidade] = useState<Modalidade | "">(atendimento?.modalidade ?? "");
  const [motivo, setMotivo] = useState(atendimento?.motivo ?? "");
  const [motivoOutro, setMotivoOutro] = useState(atendimento?.motivo_outro ?? "");
  const [descricao, setDescricao] = useState(atendimento?.descricao ?? "");
  const [duvidas, setDuvidas] = useState(atendimento?.duvidas ?? "");

  const sugestoes = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return alunos.slice(0, 30);
    return alunos
      .filter((a) => a.nome.toLowerCase().includes(termo) || a.matricula.toLowerCase().includes(termo))
      .slice(0, 30);
  }, [alunos, busca]);

  const escolherAluno = (s: AlunoSocial) => {
    setAluno(s);
    setBusca("");
    setSugestoesAbertas(false);
  };
  const cbAluno = useCombobox().configurar({
    itens: sugestoes,
    aberto: sugestoesAbertas && !aluno,
    setAberto: setSugestoesAbertas,
    escolher: escolherAluno,
  });

  // Curso, semestre e matrícula vêm do cadastro do aluno; na edição, o que foi gravado no atendimento.
  const cursoDoAluno = aluno
    ? atendimento && aluno.id === atendimento.aluno_id
      ? cursoSemestre(atendimento)
      : cursoSemestre(aluno)
    : "";

  const completo =
    aluno && data && modalidade && motivo && descricao.trim() && (motivo !== "Outros" || motivoOutro.trim());

  const salvar = () => {
    if (!completo || !aluno || !modalidade) return;
    onSalvar({
      alunoId: aluno.id,
      dataAtendimento: data,
      modalidade,
      motivo,
      motivoOutro: motivo === "Outros" ? motivoOutro.trim() : null,
      descricao: descricao.trim(),
      duvidas: duvidas.trim() || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-atendimento-social"
        className="relative z-10 w-full flex flex-col bg-card rounded-2xl shadow-2xl"
        style={{ maxWidth: "680px", maxHeight: "92vh" }}
        ref={dialogoRef} onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 rounded-t-2xl flex items-center justify-between shrink-0"
          style={{ background: "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <HandHeart size={18} color="white" />
            </div>
            <div>
              <p className="text-xs font-medium text-white/60 flex items-center gap-1">
                <Lock size={9} /> Serviço Social · Registro restrito
              </p>
              <h2 id="titulo-atendimento-social" className="text-sm font-bold text-white">
                {atendimento ? "Editar Atendimento Social" : "Formulário de Atendimento Social"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-all"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
          {/* 1. Data */}
          <div className="max-w-56">
            <Rotulo htmlFor="modal-atendimento-social-data-do-atendimento" obrigatorio>Data do atendimento</Rotulo>
            <div className="relative">
              <Calendar size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input id="modal-atendimento-social-data-do-atendimento"
                type="date"
                value={data}
                max={hojeIso()}
                onChange={(e) => setData(e.target.value)}
                className={`${campo} pl-9`}
              />
            </div>
          </div>

          {/* 2. Nome do aluno */}
          <div>
            <Rotulo htmlFor="modal-atendimento-social-nome-do-aluno" obrigatorio>Nome do aluno</Rotulo>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input id="modal-atendimento-social-nome-do-aluno"
                {...cbAluno.inputProps}
                type="text"
                placeholder="Digite o nome ou a matrícula do aluno..."
                value={aluno ? aluno.nome : busca}
                onChange={(e) => {
                  if (aluno) setAluno(null);
                  setBusca(e.target.value);
                  setSugestoesAbertas(true);
                }}
                onFocus={() => setSugestoesAbertas(true)}
                onBlur={() => setTimeout(() => setSugestoesAbertas(false), 150)}
                className={`${campo} pl-9 pr-8`}
              />
              {aluno && (
                <button
                  type="button"
                  aria-label="Trocar aluno"
                  onClick={() => {
                    setAluno(null);
                    setBusca("");
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={12} />
                </button>
              )}
              {sugestoesAbertas && !aluno && (
                <div
                  {...(sugestoes.length > 0 ? cbAluno.listaProps : {})}
                  className="absolute top-full left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 z-20 max-h-60 overflow-y-auto shadow-lg"
                >
                  {sugestoes.length === 0 ? (
                    <p role="status" className="px-3 py-2 text-xs text-muted-foreground">Nenhum aluno encontrado.</p>
                  ) : (
                    sugestoes.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        {...cbAluno.opcaoProps(i)}
                        className={`w-full text-left px-3 py-2 rounded-lg hover:bg-[#f0fdf4] transition-colors ${
                          cbAluno.ativo === i ? "bg-[#f0fdf4]" : ""
                        }`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          escolherAluno(s);
                        }}
                      >
                        <span className="block text-sm font-medium text-foreground">{s.nome}</span>
                        <span className="block text-xs text-muted-foreground">
                          {s.matricula} · {cursoSemestre(s)}
                          {s.total_atendimentos > 0 &&
                            ` · ${s.total_atendimentos} atendimento${s.total_atendimentos > 1 ? "s" : ""}`}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3 e 4. Curso e semestre, matrícula (do cadastro do aluno) */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
            <div>
              <Rotulo htmlFor="modal-atendimento-social-curso-e-semestre">Curso e semestre</Rotulo>
              <input id="modal-atendimento-social-curso-e-semestre" readOnly value={cursoDoAluno} placeholder="Preenchido ao escolher o aluno" className={`${campo} text-muted-foreground`} />
            </div>
            <div>
              <Rotulo htmlFor="modal-atendimento-social-matricula">Matrícula</Rotulo>
              <input id="modal-atendimento-social-matricula" readOnly value={aluno?.matricula ?? ""} placeholder="—" className={`${campo} text-muted-foreground font-mono`} />
            </div>
          </div>
          {aluno && !atendimento && aluno.total_atendimentos > 0 && (
            <p className="-mt-3 text-xs flex items-center gap-1.5" style={{ color: "var(--primary)" }}>
              <CheckCircle size={11} />
              Este aluno já tem {aluno.total_atendimentos} atendimento{aluno.total_atendimentos > 1 ? "s" : ""} no histórico;
              este será somado ao acompanhamento.
            </p>
          )}

          {/* 5. Modalidade */}
          <div>
            <Rotulo obrigatorio>Modalidade do atendimento</Rotulo>
            <div role="radiogroup" onKeyDown={navegarRadios} aria-label="Modalidade do atendimento" className="grid grid-cols-3 gap-2">
              {MODALIDADES.map((m) => {
                const ativo = modalidade === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    onClick={() => setModalidade(m.value)}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
                      ativo
                        ? "border-[#15622f] bg-[#e8f0eb] text-[#0f4a23]"
                        : "border-border bg-[#f7f8fa] text-muted-foreground hover:text-foreground hover:border-[#15622f]/40"
                    }`}
                  >
                    <Radio marcado={ativo} />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Motivo principal */}
          <div>
            <Rotulo obrigatorio>Motivo principal do atendimento</Rotulo>
            <div role="radiogroup" onKeyDown={navegarRadios} aria-label="Motivo principal do atendimento" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MOTIVOS_SOCIAIS.map((m) => {
                const ativo = motivo === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    onClick={() => setMotivo(m)}
                    className={`flex items-start gap-2 text-left px-3 py-2.5 rounded-xl border text-[13px] leading-snug transition-all ${
                      ativo
                        ? "border-[#15622f] bg-[#e8f0eb] text-[#0f4a23] font-semibold"
                        : "border-border bg-[#f7f8fa] text-foreground hover:border-[#15622f]/40"
                    }`}
                  >
                    <span className="h-[1lh] flex items-center shrink-0">
                      <Radio marcado={ativo} />
                    </span>
                    {m}
                  </button>
                );
              })}
            </div>
            {motivo === "Outros" && (
              <input
                aria-label="Qual o outro motivo? (obrigatório)"
                type="text"
                maxLength={255}
                value={motivoOutro}
                onChange={(e) => setMotivoOutro(e.target.value)}
                placeholder="Qual? (obrigatório)"
                className={`${campo} mt-2`}
                autoFocus
              />
            )}
          </div>

          {/* 7. Descrição */}
          <div>
            <Rotulo htmlFor="modal-atendimento-social-descricao-da-demanda" obrigatorio>Descrição da demanda</Rotulo>
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 flex items-center gap-1.5">
                <Lock size={10} className="text-amber-600" />
                <span className="text-xs text-amber-700 font-medium">
                  Sigiloso — visível só para a assistente social (o conselho vê apenas data, modalidade e motivo)
                </span>
              </div>
              <textarea id="modal-atendimento-social-descricao-da-demanda"
                rows={5}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva a demanda apresentada pelo aluno, o contexto e as orientações dadas..."
                className="w-full px-3 py-2.5 text-sm bg-[#f7f8fa] outline-none resize-y placeholder:text-muted-foreground leading-relaxed"
              />
            </div>
          </div>

          {/* 8. Dúvidas */}
          <div>
            <Rotulo htmlFor="modal-atendimento-social-duvidas">Dúvidas</Rotulo>
            <textarea id="modal-atendimento-social-duvidas"
              rows={3}
              value={duvidas}
              onChange={(e) => setDuvidas(e.target.value)}
              placeholder="Dúvidas trazidas pelo aluno ou pendências a esclarecer (opcional)"
              className={`${campo} resize-y leading-relaxed`}
            />
          </div>

          {erro && <p role="alert" className="text-xs font-semibold text-red-600">{erro}</p>}
          {!completo && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="text-red-500">*</span> Campos obrigatórios
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-border flex gap-2 shrink-0 rounded-b-2xl bg-[#fafbfc]">
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" fullWidth onClick={salvar} disabled={!completo} loading={salvando}>
            {atendimento ? "Salvar Alterações" : "Registrar Atendimento"}
          </Button>
        </div>
      </div>
    </div>
  );
}
