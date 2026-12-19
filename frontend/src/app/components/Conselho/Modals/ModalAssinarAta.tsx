import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSignature,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { AtaAssinaturasStatus, ReuniaoRealizada } from "../../../types/conselho";
import {
  assinarAta,
  baixarAta,
  buscarAssinaturasAta,
  formatData,
  formatHora,
} from "../../../services/conselhoService";

interface ModalAssinarAtaProps {
  reuniao: ReuniaoRealizada;
  onClose: () => void;
  onAssinado: () => Promise<void> | void;
}

export function ModalAssinarAta({
  reuniao,
  onClose,
  onAssinado,
}: ModalAssinarAtaProps) {
  const [status, setStatus] = useState<AtaAssinaturasStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const [aceite, setAceite] = useState(false);
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [assinando, setAssinando] = useState(false);
  const [erroAssinar, setErroAssinar] = useState("");
  const [sucesso, setSucesso] = useState("");

  const carregar = useCallback(async (conselhoId: number) => {
    setLoading(true);
    setErroCarga("");
    try {
      const dados = await buscarAssinaturasAta(conselhoId);
      setStatus(dados);
    } catch (err) {
      setErroCarga(
        err instanceof Error ? err.message : "Não foi possível carregar as assinaturas da ata."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    buscarAssinaturasAta(reuniao.id)
      .then((dados) => {
        if (ativo) {
          setStatus(dados);
          setErroCarga("");
        }
      })
      .catch((err) => {
        if (ativo) {
          setErroCarga(
            err instanceof Error ? err.message : "Não foi possível carregar as assinaturas da ata."
          );
        }
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, [reuniao.id]);

  const handleAssinar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aceite || !senha) return;
    setAssinando(true);
    setErroAssinar("");
    setSucesso("");
    try {
      const criada = await assinarAta(reuniao.id, senha);
      setSenha("");
      setAceite(false);
      setSucesso(`Ata assinada eletronicamente. Código verificador: ${criada.codigoVerificacao}`);
      await carregar(reuniao.id);
      await onAssinado();
    } catch (err) {
      setErroAssinar(err instanceof Error ? err.message : "Erro ao registrar assinatura.");
    } finally {
      setAssinando(false);
    }
  };

  const progresso =
    status && status.totalPresentes > 0
      ? Math.round((status.totalAssinadas / status.totalPresentes) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full flex flex-col bg-card rounded-2xl shadow-2xl"
        style={{ maxWidth: "600px", maxHeight: "92vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-4 rounded-t-2xl flex items-center justify-between shrink-0"
          style={{
            background: "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <FileSignature size={18} color="white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/65">
                Conselho {reuniao.etapa} · {reuniao.data}
              </p>
              <h2 className="text-sm font-bold text-white truncate">
                Assinaturas da Ata — {reuniao.titulo}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-all shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
          {/* Ações para ler a ata antes de assinar */}
          <div className="rounded-xl border border-border bg-[#f7f8fa] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                Documento oficial congelado no encerramento
              </p>
              {status?.hashDocumento ? (
                <p
                  className="text-[11px] text-muted-foreground font-mono truncate"
                  title={status.hashDocumento}
                >
                  SHA-256: {status.hashDocumento.slice(0, 24)}…
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Baixe o PDF para conferir o conteúdo antes de assinar.
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => baixarAta(reuniao.id).catch((err) => setErroAssinar(err.message))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                <Download size={12} />
                Ata (PDF)
              </button>
              <button
                type="button"
                onClick={() =>
                  baixarAta(reuniao.id).catch((err) => setErroAssinar(err.message))
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                <Sparkles size={12} />
                Ata Moderna
              </button>
            </div>
          </div>

          {loading && !status ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Carregando assinaturas...
            </p>
          ) : erroCarga ? (
            <p className="text-xs font-semibold text-red-600 text-center py-6">
              {erroCarga}
            </p>
          ) : status ? (
            <>
              {/* Barra de progresso */}
              <div className="rounded-xl border border-border p-4 bg-card space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    Progresso das assinaturas
                  </span>
                  <span className="font-bold" style={{ color: "var(--primary)" }}>
                    {status.totalAssinadas} de {status.totalPresentes} presentes
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{ width: `${progresso}%`, background: "var(--primary)" }}
                  />
                </div>
              </div>

              {/* Lista de membros presentes */}
              <div className="rounded-xl border border-border overflow-hidden">
                <div className="px-4 py-2.5 bg-[#f7f8fa] border-b border-border flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">
                    Membros presentes aptos a assinar
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {status.totalPresentes} membro(s)
                  </span>
                </div>
                {status.membros.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-muted-foreground text-center">
                    Nenhum membro foi registrado como presente neste conselho.
                  </p>
                ) : (
                  <div className="divide-y divide-border max-h-56 overflow-y-auto">
                    {status.membros.map((m) => (
                      <div
                        key={m.usuarioId}
                        className="px-4 py-3 flex items-center justify-between gap-3 bg-card"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {m.nome}
                            </p>
                            {m.coordenador && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Coordenação
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {[m.siape ? `SIAPE ${m.siape}` : null, m.cargo]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>

                        {m.assinado && m.assinadoEm ? (
                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <CheckCircle2 size={11} />
                              Assinado
                            </span>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {formatData(m.assinadoEm)} {formatHora(m.assinadoEm)}
                              {m.codigoVerificacao ? ` · ${m.codigoVerificacao}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                            <Clock size={11} />
                            Pendente
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {sucesso && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 flex items-start gap-2.5">
                  <ShieldCheck size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-emerald-800">{sucesso}</p>
                </div>
              )}

              {/* Área de assinatura do usuário autenticado */}
              {status.usuarioJaAssinou ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
                  <p className="text-xs font-semibold text-emerald-800">
                    Sua assinatura eletrônica já foi registrada nesta ata. Ao baixar o PDF, ela já aparecerá no documento.
                  </p>
                </div>
              ) : status.usuarioPodeAssinar ? (
                <form
                  onSubmit={handleAssinar}
                  className="rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] p-4 space-y-3.5"
                >
                  <div className="flex items-center gap-2">
                    <Lock size={14} style={{ color: "var(--primary)" }} />
                    <h3 className="text-xs font-bold text-foreground">
                      Assinar ata eletronicamente
                    </h3>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={aceite}
                      onChange={(e) => setAceite(e.target.checked)}
                      className="mt-0.5 accent-emerald-700"
                    />
                    <span className="text-xs text-foreground leading-relaxed">
                      Declaro que li a ata deste conselho e confirmo minha assinatura eletrônica sobre o documento congelado.
                    </span>
                  </label>

                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">
                      Confirme a senha da sua conta <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={mostrarSenha ? "text" : "password"}
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        placeholder="Digite sua senha atual"
                        autoComplete="current-password"
                        className="w-full text-sm pl-3 pr-10 py-2.5 rounded-lg border border-border bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarSenha((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                        tabIndex={-1}
                      >
                        {mostrarSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  {erroAssinar && (
                    <p className="text-xs font-semibold text-red-600">{erroAssinar}</p>
                  )}

                  <button
                    type="submit"
                    disabled={!aceite || !senha || assinando}
                    className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    style={{
                      background: "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)",
                    }}
                  >
                    <FileSignature size={15} />
                    {assinando ? "Registrando assinatura..." : "Confirmar assinatura eletrônica"}
                  </button>
                </form>
              ) : (
                <div className="rounded-xl border border-border bg-[#f7f8fa] px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Apenas membros registrados como presentes neste conselho podem assinar esta ata.
                  </p>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-3.5 border-t border-border flex justify-end shrink-0 rounded-b-2xl"
          style={{ background: "#fafbfc" }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold rounded-xl border border-border text-foreground hover:bg-muted transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
