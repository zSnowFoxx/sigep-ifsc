import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, RefreshCw, Save, ShieldAlert, Undo2 } from "lucide-react";

import {
  fetchMatrizPermissoes,
  salvarPermissoesDoPerfil,
  type MatrizPermissoes,
  type PermissaoCatalogo,
} from "../services/permissoesService";
import { StatusBanner } from "../components/ui/StatusBanner";

interface PerfisPermissoesProps {
  // Chamado depois de salvar, para a sessão recarregar as permissões do próprio usuário.
  onSalvo?: () => void;
}

const ADMIN = "permissoes.gerenciar";

const mesmoConjunto = (a: Set<string>, b: string[]) => a.size === b.length && b.every((p) => a.has(p));

export default function PerfisPermissoes({ onSalvo }: PerfisPermissoesProps) {
  const [matriz, setMatriz] = useState<MatrizPermissoes | null>(null);
  const [rascunho, setRascunho] = useState<Record<number, Set<string>>>({});
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const buscar = useCallback(
    () =>
      fetchMatrizPermissoes()
        .then((dados) => {
          setMatriz(dados);
          setRascunho(Object.fromEntries(dados.perfis.map((p) => [p.id, new Set(p.permissoes)])));
        })
        .catch((err) => setErro(err instanceof Error ? err.message : "Não foi possível carregar as permissões."))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    buscar();
  }, [buscar]);

  const carregar = () => {
    setLoading(true);
    setErro("");
    setAviso("");
    buscar();
  };

  const modulos = useMemo(() => {
    const grupos = new Map<string, PermissaoCatalogo[]>();
    for (const item of matriz?.catalogo ?? []) {
      grupos.set(item.modulo, [...(grupos.get(item.modulo) ?? []), item]);
    }
    return [...grupos.entries()];
  }, [matriz]);

  const alterados = useMemo(
    () => (matriz?.perfis ?? []).filter((p) => rascunho[p.id] && !mesmoConjunto(rascunho[p.id], p.permissoes)),
    [matriz, rascunho]
  );

  const alternar = (perfilId: number, chave: string) => {
    setAviso("");
    setRascunho((atual) => {
      const conjunto = new Set(atual[perfilId]);
      if (conjunto.has(chave)) conjunto.delete(chave);
      else conjunto.add(chave);
      return { ...atual, [perfilId]: conjunto };
    });
  };

  const descartar = () => {
    if (!matriz) return;
    setRascunho(Object.fromEntries(matriz.perfis.map((p) => [p.id, new Set(p.permissoes)])));
    setErro("");
    setAviso("");
  };

  const salvar = async () => {
    if (!matriz || alterados.length === 0) return;
    setSalvando(true);
    setErro("");
    setAviso("");

    // Quem ganha "Gerenciar perfis" é salvo antes de quem perde, para o backend não recusar
    // a troca de administrador por deixar o sistema, por um instante, sem nenhum.
    const ordem = [...alterados].sort(
      (a, b) => Number(rascunho[b.id].has(ADMIN)) - Number(rascunho[a.id].has(ADMIN))
    );
    let salvos = 0;
    try {
      for (const perfil of ordem) {
        await salvarPermissoesDoPerfil(perfil.id, [...rascunho[perfil.id]]);
        salvos += 1;
      }
      setAviso("Permissões salvas. Elas valem a partir da próxima requisição de cada usuário.");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar as permissões.");
    } finally {
      // Recarrega do servidor: mostra o que de fato ficou gravado, mesmo se parte falhou.
      const dados = await fetchMatrizPermissoes().catch(() => null);
      if (dados) {
        setMatriz(dados);
        if (salvos === ordem.length) {
          setRascunho(Object.fromEntries(dados.perfis.map((p) => [p.id, new Set(p.permissoes)])));
        }
      }
      setSalvando(false);
      if (salvos > 0) onSalvo?.();
    }
  };

  const perfis = matriz?.perfis ?? [];

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden relative">
      <div className="bg-card border-b border-border px-6 py-4 shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <KeyRound size={16} style={{ color: "var(--primary)" }} />
              <h1 className="text-base font-bold text-foreground">Perfis e Permissões</h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Defina o que cada perfil de usuário pode ver e fazer no sistema
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={carregar}
              disabled={loading || salvando}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Atualizar
            </button>
            <button
              onClick={descartar}
              disabled={alterados.length === 0 || salvando}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-60"
            >
              <Undo2 size={14} />
              Descartar
            </button>
            <button
              onClick={salvar}
              disabled={alterados.length === 0 || salvando}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-60"
              style={{ background: "var(--primary)" }}
            >
              <Save size={14} />
              {salvando
                ? "Salvando..."
                : alterados.length > 0
                  ? `Salvar (${alterados.length} perfil${alterados.length > 1 ? "s" : ""})`
                  : "Salvar"}
            </button>
          </div>
        </div>
      </div>

      {erro && <StatusBanner variant="error" message={erro} onClose={() => setErro("")} />}
      {aviso && <StatusBanner variant="success" message={aviso} onClose={() => setAviso("")} />}

      <div className="flex-1 overflow-auto p-6">
        {loading && !matriz ? (
          <p className="text-sm text-muted-foreground text-center py-16">Carregando permissões...</p>
        ) : !matriz ? null : (
          <>
            <div className="mb-4 flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldAlert size={14} className="text-amber-600 shrink-0 mt-0.5" />
              <p>
                Permissões marcadas como <strong className="text-amber-700">sensíveis</strong> dão acesso
                administrativo ou a dados sigilosos. Um perfil com qualquer uma delas sai do autocadastro: a conta
                passa a ser criada por quem gerencia usuários. Pelo menos um perfil em uso precisa manter
                "Gerenciar perfis e permissões".
              </p>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wide min-w-72">
                      Permissão
                    </th>
                    {perfis.map((perfil) => {
                      const alterado = alterados.some((p) => p.id === perfil.id);
                      return (
                        <th key={perfil.id} className="px-3 py-3 text-xs font-bold text-foreground text-center min-w-28">
                          {perfil.nome}
                          {alterado && (
                            <span className="block text-[10px] font-semibold text-amber-700 mt-0.5">alterado</span>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {modulos.map(([modulo, itens]) => (
                    <ModuloLinhas
                      key={modulo}
                      modulo={modulo}
                      itens={itens}
                      colunas={perfis.length}
                      perfis={perfis.map((p) => ({ id: p.id, nome: p.nome }))}
                      rascunho={rascunho}
                      desabilitado={salvando}
                      onAlternar={alternar}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface ModuloLinhasProps {
  modulo: string;
  itens: PermissaoCatalogo[];
  colunas: number;
  perfis: { id: number; nome: string }[];
  rascunho: Record<number, Set<string>>;
  desabilitado: boolean;
  onAlternar: (perfilId: number, chave: string) => void;
}

function ModuloLinhas({ modulo, itens, colunas, perfis, rascunho, desabilitado, onAlternar }: ModuloLinhasProps) {
  return (
    <>
      <tr className="bg-muted/20 border-b border-border">
        <td colSpan={colunas + 1} className="px-4 py-2 text-xs font-bold text-foreground">
          {modulo}
        </td>
      </tr>
      {itens.map((item) => (
        <tr key={item.chave} className="border-b border-border last:border-0 hover:bg-muted/30">
          <td className="px-4 py-2.5">
            <p className="text-xs text-foreground">
              {item.descricao}
              {item.somentePerfis && (
                <span className="ml-2 inline-block px-1.5 py-0.5 rounded-md bg-red-50 border border-red-200 text-[10px] font-semibold text-red-700">
                  sigiloso · só {item.somentePerfis.join(", ")}
                </span>
              )}
              {item.sensivel && (
                <span className="ml-2 inline-block px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-700">
                  sensível
                </span>
              )}
            </p>
            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{item.chave}</p>
          </td>
          {perfis.map(({ id: perfilId, nome }) => {
            const bloqueada = item.somentePerfis !== null && !item.somentePerfis.includes(nome);
            return (
              <td key={perfilId} className="px-3 py-2.5 text-center">
                <input
                  type="checkbox"
                  aria-label={`${item.descricao}`}
                  title={bloqueada ? `Conteúdo sigiloso: restrito a ${item.somentePerfis?.join(", ")}` : undefined}
                  checked={!bloqueada && (rascunho[perfilId]?.has(item.chave) ?? false)}
                  disabled={desabilitado || bloqueada}
                  onChange={() => onAlternar(perfilId, item.chave)}
                  className="w-4 h-4 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-40"
                />
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
