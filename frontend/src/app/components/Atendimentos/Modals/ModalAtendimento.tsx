import {
  HeartHandshake,
  Lock,
  X,
  CheckCircle,
  Search,
  Calendar,
  User,
  AlertCircle,
  FileText,
} from "lucide-react";
import type { AlunoSugestao, ServidorOpcao } from "../../../types/atendimentos";
import { CustomSelect } from "../../ui/CustomSelect";


import { useDialogo } from "../../../hooks/useDialogo";
import { useCombobox } from "../../../hooks/useCombobox";
interface ModalAtendimentoProps {
  onClose: () => void;
  fSaved: boolean;
  fAlunoBusca: string;
  setFAlunoBusca: (value: string) => void;
  fAlunoSelecionado: AlunoSugestao | null;
  setFAlunoSelecionado: (aluno: AlunoSugestao | null) => void;
  showSugestoes: boolean;
  setShowSugestoes: (show: boolean) => void;
  sugestoesFiltradas: AlunoSugestao[];
  fData: string;
  setFData: (value: string) => void;
  fServidor: string;
  setFServidor: (value: string) => void;
  servidoresOptions: ServidorOpcao[];
  fMotivo: string;
  setFMotivo: (value: string) => void;
  motivoOptions: string[];
  fContato: string;
  setFContato: (value: string) => void;
  contatoOptions: string[];
  fRelato: string;
  setFRelato: (value: string) => void;
  handleSave: () => void;
  salvando: boolean;
  erro: string;
}

export default function ModalAtendimento({
  onClose,
  fSaved,
  fAlunoBusca,
  setFAlunoBusca,
  fAlunoSelecionado,
  setFAlunoSelecionado,
  showSugestoes,
  setShowSugestoes,
  sugestoesFiltradas,
  fData,
  setFData,
  fServidor,
  setFServidor,
  servidoresOptions,
  fMotivo,
  setFMotivo,
  motivoOptions,
  fContato,
  setFContato,
  contatoOptions,
  fRelato,
  setFRelato,
  handleSave,
  salvando,
  erro,
}: ModalAtendimentoProps) {
  const dialogoRef = useDialogo(onClose);
  const escolherAluno = (s: (typeof sugestoesFiltradas)[number]) => {
    setFAlunoSelecionado(s);
    setFAlunoBusca("");
    setShowSugestoes(false);
  };
  const cbAluno = useCombobox().configurar({
    itens: sugestoesFiltradas,
    aberto: showSugestoes && !fAlunoSelecionado,
    setAberto: setShowSugestoes,
    escolher: escolherAluno,
  });
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full flex flex-col bg-card rounded-2xl shadow-2xl"
        style={{ maxWidth: "600px", maxHeight: "90vh" }}
        ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby="modal-atendimento-titulo" onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="px-6 py-4 rounded-t-2xl flex items-center justify-between shrink-0"
          style={{
            background: "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <HeartHandshake size={18} color="white" />
            </div>
            <div>
              <p className="text-xs font-medium text-white/60 flex items-center gap-1">
                <Lock size={9} /> NAE · Registro Sigiloso
              </p>
              <h2 id="modal-atendimento-titulo" className="text-sm font-bold text-white">
                Registrar Novo Atendimento
              </h2>
            </div>
          </div>
          <button aria-label="Fechar"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 min-h-0">
          {fSaved ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center"
                style={{ background: "var(--secondary)" }}
              >
                <CheckCircle
                  size={28}
                  style={{ color: "var(--primary)" }}
                />
              </div>
              <p className="text-sm font-bold text-foreground">
                Atendimento registrado!
              </p>
              <p className="text-xs text-muted-foreground">
                O registro foi salvo com sucesso no sistema.
              </p>
            </div>
          ) : (
            <>
              {/* Student search */}
              <div>
                <label htmlFor="modal-atendimento-discente-atendido" className="block text-xs font-semibold text-foreground mb-1.5">
                  Discente Atendido <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <input id="modal-atendimento-discente-atendido"
                    {...cbAluno.inputProps}
                    type="text"
                    placeholder="Digite a matrícula ou nome do discente..."
                    value={
                      fAlunoSelecionado
                        ? `${fAlunoSelecionado.nome} (${fAlunoSelecionado.matricula})`
                        : fAlunoBusca
                    }
                    onChange={(e) => {
                      if (fAlunoSelecionado) setFAlunoSelecionado(null);
                      setFAlunoBusca(e.target.value);
                      setShowSugestoes(true);
                    }}
                    onFocus={() => setShowSugestoes(true)}
                    onBlur={() => setTimeout(() => setShowSugestoes(false), 150)}
                    className="w-full pl-9 pr-8 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground transition-all"
                  />
                  {fAlunoSelecionado && (
                    <button
                      type="button"
                      onClick={() => {
                        setFAlunoSelecionado(null);
                        setFAlunoBusca("");
                      }}
                      aria-label="Limpar discente selecionado"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X size={12} />
                    </button>
                  )}
                  {showSugestoes &&
                    sugestoesFiltradas.length > 0 &&
                    !fAlunoSelecionado && (
                      <div
                        {...cbAluno.listaProps}
                        className="absolute top-full left-0 right-0 mt-1.5 bg-card border border-border rounded-xl p-1.5 space-y-0.5 z-20 max-h-56 overflow-y-auto"
                        style={{
                          boxShadow:
                            "0 12px 32px -4px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)",
                        }}
                      >
                        {sugestoesFiltradas.map((s, i) => (
                          <button
                            key={s.matricula}
                            type="button"
                            {...cbAluno.opcaoProps(i)}
                            className={`w-full text-left px-3 py-2 rounded-lg hover:bg-[#f0fdf4] transition-colors group ${
                              cbAluno.ativo === i ? "bg-[#f0fdf4]" : ""
                            }`}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              escolherAluno(s);
                            }}
                          >
                            <span className="block text-sm font-medium text-foreground group-hover:text-[#0f4a23]">
                              {s.nome}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {s.matricula} · {s.turma}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                </div>
                {fAlunoSelecionado && (
                  <div
                    className="mt-1.5 flex items-center gap-1.5 text-xs"
                    style={{ color: "var(--primary)" }}
                  >
                    <CheckCircle size={11} />
                    {fAlunoSelecionado.turma}
                  </div>
                )}
              </div>

              {/* Date + Servidor (2-col) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="modal-atendimento-data-do-atendimento" className="block text-xs font-semibold text-foreground mb-1.5">
                    Data do Atendimento <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input id="modal-atendimento-data-do-atendimento"
                      type="date"
                      value={fData}
                      onChange={(e) => setFData(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 text-foreground transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="modal-atendimento-servidor-responsavel" className="block text-xs font-semibold text-foreground mb-1.5">
                    Servidor Responsável <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none z-10"
                    />
                    <CustomSelect id="modal-atendimento-servidor-responsavel"
                      value={fServidor}
                      onChange={setFServidor}
                      placeholder="Selecione..."
                      className="w-full"
                      triggerClassName="pl-9 pr-3 py-2.5 text-sm rounded-xl bg-[#f7f8fa]"
                      options={[
                        { value: "", label: "Selecione..." },
                        ...servidoresOptions.map((o) => ({
                          value: String(o.id),
                          label: o.cargo ? `${o.nome} (${o.cargo})` : o.nome,
                        })),
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Motivo + Contato (2-col) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="modal-atendimento-motivo-queixa-inicial" className="block text-xs font-semibold text-foreground mb-1.5">
                    Motivo / Queixa Inicial{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <AlertCircle
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none z-10"
                    />
                    <CustomSelect id="modal-atendimento-motivo-queixa-inicial"
                      value={fMotivo}
                      onChange={setFMotivo}
                      placeholder="Selecione..."
                      className="w-full"
                      triggerClassName="pl-9 pr-3 py-2.5 text-sm rounded-xl bg-[#f7f8fa]"
                      options={[
                        { value: "", label: "Selecione..." },
                        ...motivoOptions.map((o) => ({ value: o, label: o })),
                      ]}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="modal-atendimento-motivo-do-contato" className="block text-xs font-semibold text-foreground mb-1.5">
                    Motivo do Contato
                  </label>
                  <div className="relative">
                    <FileText
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none z-10"
                    />
                    <CustomSelect id="modal-atendimento-motivo-do-contato"
                      value={fContato}
                      onChange={setFContato}
                      placeholder="Selecione..."
                      className="w-full"
                      triggerClassName="pl-9 pr-3 py-2.5 text-sm rounded-xl bg-[#f7f8fa]"
                      options={[
                        { value: "", label: "Selecione..." },
                        ...contatoOptions.map((o) => ({ value: o, label: o })),
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Relato */}
              <div>
                <label htmlFor="modal-atendimento-relato-detalhado-do-atendimento" className="block text-xs font-semibold text-foreground mb-1.5 items-center gap-1.5">
                  <Lock size={11} className="text-muted-foreground" />
                  Relato Detalhado do Atendimento
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <div
                  className="rounded-xl border overflow-hidden transition-all"
                  style={{
                    borderColor: fRelato ? "var(--primary)" : "var(--border)",
                    boxShadow: fRelato
                      ? "0 0 0 3px rgba(21,98,47,0.08)"
                      : undefined,
                  }}
                >
                  <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 flex items-center gap-1.5">
                    <Lock size={10} className="text-amber-600" />
                    <span className="text-xs text-amber-700 font-medium">
                      Sigiloso — Restrito à Equipe Pedagógica
                    </span>
                  </div>
                  <textarea id="modal-atendimento-relato-detalhado-do-atendimento"
                    rows={5}
                    value={fRelato}
                    onChange={(e) => setFRelato(e.target.value)}
                    placeholder="Descreva detalhadamente o conteúdo do atendimento: contexto, intervenções realizadas, encaminhamentos e próximos passos..."
                    className="w-full px-3 py-2.5 text-sm bg-[#f7f8fa] outline-none resize-none placeholder:text-muted-foreground leading-relaxed"
                  />
                  <div className="px-3 py-1.5 bg-[#f7f8fa] border-t border-border flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {fRelato.length} caracteres
                    </span>
                  </div>
                </div>
              </div>

              {erro && <p role="alert" className="text-xs font-semibold text-red-600">{erro}</p>}

              {(!fAlunoSelecionado || !fMotivo || !fRelato) && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <span className="text-red-500">*</span> Campos obrigatórios
                </p>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        {!fSaved && (
          <div
            className="px-6 py-4 border-t border-gray-100 flex gap-2 shrink-0 rounded-b-2xl"
            style={{ background: "#fafbfc" }}
          >
            <button
              onClick={onClose}
              className="flex-1 py-2.5 text-sm font-semibold rounded-xl border text-gray-700 hover:bg-gray-100 transition-colors"
              style={{ borderColor: "#e5e7eb" }}
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={!fAlunoSelecionado || !fMotivo || !fRelato || salvando}
              className="flex-1 py-2.5 text-sm font-bold rounded-xl text-white transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background:
                  "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)",
                boxShadow: "0 4px 12px rgba(15,74,35,0.25)",
              }}
            >
              Salvar Registro
            </button>
          </div>
        )}
      </div>
    </div>
  );
}