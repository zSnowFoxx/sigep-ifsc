import type { ConselhoDeClasseProps } from "../types/conselho";
import { useConselhoData } from "../data/conselhoData";

// Importação de componentes
import ConselhoVisualizacao from "../components/Conselho/Abas/ConselhoVisualizacao";
import ConselhoParticipantes from "../components/Conselho/Abas/ConselhoParticipantes";
import ConselhoDemandas from "../components/Conselho/Abas/ConselhoDemandas";
import ConselhosRegistros from "../components/Conselho/Abas/ConselhoRegistros";
import ConselhoAvaliacao from "../components/Conselho/Abas/ConselhoAvaliacao";
import ConselhoHeader from "../components/Conselho/Abas/ConselhoHeader";

// Importação de Modals
import ModalRegistro from "../components/Conselho/Modals/ModalRegistro";
import ModalEncaminhamento from "../components/Conselho/Modals/ModalEncaminhamento";
import EncaminhamentosCard from "../components/Encaminhamentos/EncaminhamentosCard";
import ModalVizualizacao from "../components/Conselho/Modals/ModalVisualizacao";
import { StatusBanner } from "../components/ui/StatusBanner";

export default function ConselhoDeClasse({
  conselhoId,
  onBack,
  mode = "final",
  podeGerenciar = true,
  podeEncaminhar = true,
  onImportar,
}: ConselhoDeClasseProps) {
  const {
  // Base & Globais
  isInter, activeTab, setActiveTab, dados, loading, erro, setErro, salvando, executar,

  // Tab 0: Visualização das Turmas
  vizSearch, setVizSearch, vizTurmaFilter, setVizTurmaFilter, getDisciplinas,
  computeMedia, computeInfreq, vizAlunoDetail, setVizAlunoDetail,

  // Tab 1: Participantes
  participantes, togglePresenca, adicionarParticipante, removerParticipante,

  // Tab 2: Demandas
  activeTurmaIdx, setActiveTurmaIdx, editFields, toggleEditField, form, currentTurmaD,
  allPontos, togglePonto, allDific, toggleDific, removeDemanda, addDemanda, salvarDemandas, updateForm,

  // Tab 3: Registros & Encaminhamentos
  registros, encList, novoRegOpen, setNovoRegOpen, novoEncOpen, setNovoEncOpen,
  nrMatricula, setNrMatricula, nrDocenteId, setNrDocenteId, nrTitulo, setNrTitulo,
  nrCategoria, setNrCategoria, nrDescricao, setNrDescricao, nrEncOpcao, setNrEncOpcao,
  nrEncId, setNrEncId, submitNovoRegistro,
  neMatricula, setNeMatricula, neTitulo, setNeTitulo, neCategoria, setNeCategoria,
  neServidorId, setNeServidorId, neDescricao, setNeDescricao, submitNovoEnc,
  selectedEnc, openEncDetail, closeEncDetail, encNovoRelato, setEncNovoRelato,
  encSavedRelato, setEncSavedRelato, saveEncRelato, encFinalizando, setEncFinalizando,
  encParecerFinal, setEncParecerFinal, finalizarEncDetail,

  // Tab 4: Avaliação
  openTurmas, setOpenTurmas, selectedAluno, setSelectedAluno, avaliacoes,
  selectedDisc, setSelectedDisc, retificadas, setRetificadas, abonomat, setAbonomat,
  abonoText, setAbonoText, confirmarAbono, excluirAbono, salvarRetificada, updateEval, saveEval,

  // Ações & Computados
  salvarEVoltar, encerrar, totalAlunos, savedCount, presentCount, tab2HasContent, visibleTabs,
} = useConselhoData({ conselhoId, mode, onBack });

  if (loading || !dados) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <p className={`text-sm ${erro ? "font-semibold text-red-600" : "text-muted-foreground"}`}>
          {erro || "Carregando conselho..."}
        </p>
        {erro && (
          <button onClick={onBack} className="text-xs font-semibold" style={{ color: "var(--primary)" }}>
            Voltar para a Central de Conselhos
          </button>
        )}
      </div>
    );
  }

  const { conselho, turmas, alunos } = dados;

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      {/* ── Top Header Bar ─────────────────────────────────────────────────── */}
      <ConselhoHeader
        onBack={onBack}
        onSalvar={salvarEVoltar}
        onEncerrar={podeGerenciar ? encerrar : undefined}
        onImportar={onImportar}
        salvando={salvando}
        isInter={isInter}
        titulo={conselho.nome}
        dataRealizacao={conselho.data_realizacao}
        modalidade={conselho.modalidade}
        local={conselho.local}
        linkReuniao={conselho.link_reuniao}
        coordenadores={dados.coordenadores}
        savedCount={savedCount}
        totalAlunos={totalAlunos}
        presentCount={presentCount}
        totalParticipantes={participantes.length}
        visibleTabs={visibleTabs}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tab2HasContent={tab2HasContent}
      />

      {erro && <StatusBanner variant="error" message={erro} onClose={() => setErro("")} />}

      {/* ── Tab Content ────────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 overflow-hidden">

        {/* ── TAB 0: Visualização da Turma ─────────────────────────────────── */}
        {activeTab === 0 && (
          <ConselhoVisualizacao
            alunos={alunos}
            turmasData={turmas}
            vizSearch={vizSearch}
            setVizSearch={setVizSearch}
            vizTurmaFilter={vizTurmaFilter}
            setVizTurmaFilter={setVizTurmaFilter}
            getDisciplinas={getDisciplinas}
            computeMedia={computeMedia}
            computeInfreq={computeInfreq}
            setVizAlunoDetail={setVizAlunoDetail}
          />
        )}

        {/* TAB 1: Participantes */}
        {activeTab === 1 && (
          <ConselhoParticipantes
            professores={participantes}
            onTogglePresenca={togglePresenca}
            servidoresDisponiveis={podeGerenciar ? dados.servidores : undefined}
            onAdicionarParticipante={podeGerenciar ? adicionarParticipante : undefined}
            onRemoverParticipante={podeGerenciar ? removerParticipante : undefined}
            salvando={salvando}
          />
        )}

        {/* TAB 2: Demandas Gerais */}
        {activeTab === 2 && (
          currentTurmaD && form ? (
            <ConselhoDemandas
              turmasData={turmas}
              activeTurmaIdx={activeTurmaIdx}
              setActiveTurmaIdx={setActiveTurmaIdx}
              currentTurmaD={currentTurmaD}
              isInter={isInter}
              editFields={editFields}
              toggleEditField={toggleEditField}
              form={form}
              updateForm={updateForm}
              allPontos={allPontos}
              togglePonto={togglePonto}
              allDific={allDific}
              toggleDific={toggleDific}
              removeDemanda={removeDemanda}
              addDemanda={addDemanda}
              onCriarEncaminhamento={
                podeEncaminhar
                  ? (situacao) => {
                      setNeTitulo(situacao.slice(0, 120));
                      setNeDescricao(situacao);
                      setNovoEncOpen(true);
                    }
                  : undefined
              }
              salvando={salvando}
              onSalvar={() =>
                executar(async () => {
                  await salvarDemandas([activeTurmaIdx]);
                  toggleEditField(""); 
                })
              }
            />
          ) : (
            <p className="text-sm text-muted-foreground text-center py-16">Este conselho não tem turmas vinculadas.</p>
          )
        )}

        {/* TAB 3: Registros e Encaminhamentos */}
        {activeTab === 3 && (
          <ConselhosRegistros
            registros={registros}
            encList={encList}
            turmasData={turmas}
            setNovoRegOpen={setNovoRegOpen}
            setNovoEncOpen={podeEncaminhar ? setNovoEncOpen : undefined}
            openEncDetail={openEncDetail}
            onRelacionarEnc={(enc) => {
              setNrMatricula(enc.matricula);
              setNrEncOpcao("existente");
              setNrEncId(enc.id);
              setNovoRegOpen(true);
            }}
          />
        )}

        {/* TAB 4: Avaliação Discente */}
        {activeTab === 4 && (
          <ConselhoAvaliacao
            avaliacoes={avaliacoes}
            turmas={turmas}
            alunos={alunos}
            openTurmas={openTurmas}
            setOpenTurmas={setOpenTurmas}
            selectedAluno={selectedAluno}
            setSelectedAluno={setSelectedAluno}
            disciplinasData={dados.disciplinas}
            selectedDisc={selectedDisc}
            setSelectedDisc={setSelectedDisc}
            retificadas={retificadas}
            setRetificadas={setRetificadas}
            salvarRetificada={salvarRetificada}
            abonomat={abonomat}
            setAbonomat={setAbonomat}
            abonoText={abonoText}
            setAbonoText={setAbonoText}
            confirmarAbono={confirmarAbono}
            excluirAbono={excluirAbono}
            conselhoId={conselhoId}
            updateEval={updateEval}
            saveEval={saveEval}
            salvando={salvando}
          />
        )}
      </div>

      {/* ── Modal: Detalhes do Aluno (Tab 0) ──────────────────────────────── */}
      {vizAlunoDetail && (
        <ModalVizualizacao
          aluno={vizAlunoDetail}
          onClose={() => setVizAlunoDetail(null)}
          getDisciplinas={getDisciplinas}
          computeMedia={computeMedia}
          computeInfreq={computeInfreq}
          onAddRegistro={(matricula) => {
            setVizAlunoDetail(null);
            setNrMatricula(matricula);
            setNovoRegOpen(true);
            setActiveTab(3);
          }}
        />
      )}

      {/* ── Modal: Novo Registro Docente ────────────────────────────────────── */}
      {novoRegOpen && (
        <ModalRegistro
          setNovoRegOpen={setNovoRegOpen}
          alunos={alunos}
          servidores={dados.servidores}
          disciplinasData={dados.disciplinas}
          nrMatricula={nrMatricula}
          setNrMatricula={setNrMatricula}
          nrDocenteId={nrDocenteId}
          setNrDocenteId={setNrDocenteId}
          nrTitulo={nrTitulo}
          setNrTitulo={setNrTitulo}
          nrCategoria={nrCategoria}
          setNrCategoria={setNrCategoria}
          nrDescricao={nrDescricao}
          setNrDescricao={setNrDescricao}
          nrEncOpcao={nrEncOpcao}
          setNrEncOpcao={setNrEncOpcao}
          nrEncId={nrEncId}
          setNrEncId={setNrEncId}
          encList={encList}
          salvando={salvando}
          submitNovoRegistro={submitNovoRegistro}
        />
      )}

      {/* ── Modal: Novo Encaminhamento ──────────────────────────────────────── */}
      {novoEncOpen && podeEncaminhar && (
        <ModalEncaminhamento
          setNovoEncOpen={setNovoEncOpen}
          alunos={alunos}
          servidores={dados.servidores}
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
        />
      )}

      {/* ── Modal: Detalhes do Encaminhamento ──────────────────────────────── */}
      {selectedEnc && (
        <EncaminhamentosCard
          selected={selectedEnc}
          onClose={closeEncDetail}
          novoRelato={encNovoRelato}
          setNovoRelato={setEncNovoRelato}
          savedRelato={encSavedRelato}
          setSavedRelato={setEncSavedRelato}
          saveRelato={saveEncRelato}
          finalizando={encFinalizando}
          setFinalizando={setEncFinalizando}
          parecerFinal={encParecerFinal}
          setParecerFinal={setEncParecerFinal}
          finalizar={finalizarEncDetail}
          somenteLeitura={!podeEncaminhar}
        />
      )}
    </div>
  );
}