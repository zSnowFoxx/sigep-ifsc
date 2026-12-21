import { useLogsData } from "../data/logsData";

import LogsHeader from "../components/Logs/LogsHeader";
import LogsFiltros from "../components/Logs/LogsFiltros";
import LogsTabela from "../components/Logs/LogsTabela";
import ModalLogDetalhes from "../components/Logs/Modals/ModalLogDetalhes";
import { StatusBanner } from "../components/ui/StatusBanner";
import { parametrosLogs } from "../services/logsService";

export default function Logs() {
  const {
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
    temFiltro,
    opcoes,
    loading,
    erro,
    setErro,
    selecionado,
    setSelecionado,
    atualizar,
  } = useLogsData();

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden relative">
      <LogsHeader onAtualizar={atualizar} loading={loading} filtrosRelatorio={parametrosLogs(filtros)} />

      {erro && <StatusBanner variant="error" message={erro} onClose={() => setErro("")} />}

      <LogsFiltros
        filtros={filtros}
        setFiltro={setFiltro}
        limparFiltros={limparFiltros}
        temFiltro={temFiltro}
        opcoes={opcoes}
        total={total}
      />

      {loading && logs.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-16">Carregando logs...</p>
      ) : (
        <LogsTabela
          logs={logs}
          total={total}
          pagina={pagina}
          totalPaginas={totalPaginas}
          porPagina={porPagina}
          setPagina={setPagina}
          setPorPagina={setPorPagina}
          onVerDetalhes={setSelecionado}
        />
      )}

      {selecionado && <ModalLogDetalhes log={selecionado} onClose={() => setSelecionado(null)} />}
    </div>
  );
}
