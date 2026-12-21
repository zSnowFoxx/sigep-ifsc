import RelatorioImportacao from "../components/RelatorioImportacao";
import DadosHeader from "../components/ImportarDados/DadosHeader";
import DadosFooter from "../components/ImportarDados/DadosFooter";
import SincronizacaoCard from "../components/ImportarDados/SincronizacaoCard";
import ImportacaoCard from "../components/ImportarDados/ImportacaoCard";
import { useImportacaoPlanilha } from "../hooks/useImportacaoPlanilha";
import type { ImportarDadosProps } from "../types/importarDados";

import { useDialogo } from "../hooks/useDialogo";
export default function ImportarDados({
  onClose,
  onDadosAtualizados,
}: ImportarDadosProps) {
  const dialogoRef = useDialogo(onClose);
  const {
    etapa,
    relatorio,
    recusa,
    importState,
    setImportState,
    importProgress,
    droppedFile,
    modeloImport,
    alterarModeloImport,
    fileInputRef,
    handleDrop,
    handleFileInput,
    runImport,
    confirmImport,
    resetImport,
    syncState,
    syncProgress,
    syncStep,
    syncErro,
    ultimaSync,
    runSync,
    overallProgress,
    showProgress,
  } = useImportacaoPlanilha(onDadosAtualizados);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
    >
      <div
        className="bg-card rounded-2xl shadow-2xl w-full flex flex-col overflow-hidden"
        style={{ maxWidth: "780px", maxHeight: "90vh", margin: "16px" }}
        ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby="modal-importar-titulo" onClick={(e) => e.stopPropagation()}
      >
        <DadosHeader onClose={onClose} />

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 h-full">
            <SincronizacaoCard
              syncState={syncState}
              syncProgress={syncProgress}
              syncStep={syncStep}
              syncErro={syncErro}
              ultimaSync={ultimaSync}
              onSync={runSync}
            />

            <ImportacaoCard
              importState={importState}
              setImportState={setImportState}
              importProgress={importProgress}
              droppedFile={droppedFile}
              modeloImport={modeloImport}
              onChangeModelo={alterarModeloImport}
              fileInputRef={fileInputRef}
              onDrop={handleDrop}
              onFileInput={handleFileInput}
              onRunImport={runImport}
              onResetImport={resetImport}
              recusa={recusa}
            />
          </div>

          {(relatorio || recusa) && (
            <div className="mt-5">
              <RelatorioImportacao
                relatorio={relatorio}
                recusa={recusa}
                onConfirmar={confirmImport}
                onCancelar={resetImport}
                confirmando={etapa === "confirmando"}
              />
            </div>
          )}
        </div>

        <DadosFooter
          showProgress={showProgress}
          overallProgress={overallProgress}
          syncState={syncState}
          importState={importState}
          onClose={onClose}
        />
      </div>
    </div>
  );
}