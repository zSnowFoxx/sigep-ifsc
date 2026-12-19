import React, { useState, useMemo, useCallback, useEffect } from "react";
import type {
  CategoryKey,
  ModalMode,
  Aluno,
  Servidor,
  Curso,
  Disciplina,
  Turma,
  Diario,
  PeriodoOption,
} from "../types/cadastros";
import { unique, stripPrefix } from "../utils/cadastrosUtils";
import { normalizar } from "../utils/busca";
import { CATEGORIES, fetchAllInitialData } from "../data/cadastrosData";
import { entityServices, cursoPedagogicoService } from "../services/cadastrosService";
import { getSessionSiape } from "../services/authService";

// Componentes da Página
import { CadastrosHeader } from "../components/Cadastros/CadastrosHeader";
import { showAlert, showConfirm } from "../components/ui/DialogProvider";
import { StatusBanner } from "../components/ui/StatusBanner";
import { CadastrosCards } from "../components/Cadastros/CadastrosCards";
import { CadastrosFilters } from "../components/Cadastros/CadastrosFilters";

// Tabelas
import { AlunosTable } from "../components/Cadastros/Tables/AlunosTable";
import { ServidoresTable } from "../components/Cadastros/Tables/ServidoresTable";
import { CursosTable } from "../components/Cadastros/Tables/CursosTable";
import { DisciplinasTable } from "../components/Cadastros/Tables/DisciplinasTable";
import { TurmasTable } from "../components/Cadastros/Tables/TurmasTable";
import { DiariosTable } from "../components/Cadastros/Tables/DiariosTable";

// Modal e Formulários
import { ModalShell } from "../components/Cadastros/ModalShell";
import { AlunoForm } from "../components/Cadastros/Forms/AlunoForm";
import { ServidorForm } from "../components/Cadastros/Forms/ServidorForm";
import { CursoForm } from "../components/Cadastros/Forms/CursoForm";
import { DisciplinaForm } from "../components/Cadastros/Forms/DisciplinaForm";
import { TurmaForm } from "../components/Cadastros/Forms/TurmaForm";
import { DiarioForm } from "../components/Cadastros/Forms/DiarioForm";

// Permissões (RBAC): cadastros.gerenciar edita alunos, cursos, disciplinas, turmas e diários;
// usuarios.gerenciar edita servidores. Sem a permissão da aba, ela fica só para leitura (o backend
// recusa a escrita do mesmo jeito).
interface CadastrosPageProps {
  podeEditarCadastros?: boolean;
  podeEditarUsuarios?: boolean;
  podeVerTodosCursos?: boolean;
  selectedPeriod?: string;
}

export const CadastrosPage: React.FC<CadastrosPageProps> = ({
  podeEditarCadastros = false,
  podeEditarUsuarios = false,
  podeVerTodosCursos = false,
  selectedPeriod,
}) => {
  // Estados de Dados
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [servidores, setServidores] = useState<Servidor[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [diarios, setDiarios] = useState<Diario[]>([]);
  const [perfisOptions, setPerfisOptions] = useState<string[]>([]);
  const [funcoesOptions, setFuncoesOptions] = useState<string[]>([]);
  const [periodosOptions, setPeriodosOptions] = useState<string[]>([]);
  const [periodosList, setPeriodosList] = useState<PeriodoOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>("");

  // Navegação e Filtros
  const [activeTab, setActiveTab] = useState<CategoryKey>("alunos");
  const [searchQuery, setSearchQuery] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fCargo, setFCargo] = useState("");
  const [fFuncao, setFFuncao] = useState("");
  const [fTipo, setFTipo] = useState("");
  const [fGrau, setFGrau] = useState("");
  const [fModalidade, setFModalidade] = useState("");
  const [fDiscCurso, setFDiscCurso] = useState("");
  const [fFase, setFFase] = useState("");
  const [fTurmaPer, setFTurmaPer] = useState("");
  const [fTurmaCurso, setFTurmaCurso] = useState("");
  const [fDiarioTurma, setFDiarioTurma] = useState("");
  const [fDiarioProf, setFDiarioProf] = useState("");

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});

  // Carregamento dos dados via REST API
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError("");
      const data = await fetchAllInitialData();
      setAlunos(data.alunos);
      setServidores(data.servidores);
      setCursos(data.cursos);
      setDisciplinas(data.disciplinas);
      setTurmas(data.turmas);
      setDiarios(data.diarios);
      setPerfisOptions(data.perfis);
      setFuncoesOptions(data.funcoes);
      setPeriodosOptions(data.periodos);
      setPeriodosList(data.periodosList);
    } catch (error) {
      console.error("Erro ao carregar dados do servidor:", error);
      setLoadError(
        error instanceof Error ? error.message : "Não foi possível carregar os cadastros do servidor."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const currentCategory = useMemo(() => CATEGORIES.find((c) => c.key === activeTab)!, [activeTab]);

  // Listas para Selects
  const usuarioLogadoId = useMemo(() => {
    const siape = getSessionSiape();
    if (!siape) return null;
    return servidores.find((s) => s.siape === siape)?.id ?? null;
  }, [servidores]);

  const turmasList = useMemo(() => turmas.map((t) => t.nome), [turmas]);
  const cursosList = useMemo(() => cursos.map((c) => c.nome), [cursos]);
  // Ao cadastrar/editar turma (e disciplina), o coordenador só escolhe cursos que ele coordena.
  const cursosCoordenadosList = useMemo(() => {
    if (podeVerTodosCursos) return cursosList;
    if (usuarioLogadoId === null) return [];
    return cursos
      .filter((c) => Number(c.coordenador_id) === Number(usuarioLogadoId))
      .map((c) => c.nome);
  }, [cursos, cursosList, podeVerTodosCursos, usuarioLogadoId]);
  const fasesPorCurso = useMemo(() => Object.fromEntries(cursos.map((c) => [c.nome, c.fases ?? null])), [cursos]);
  const disciplinasList = useMemo(() => disciplinas.map((d) => d.nome), [disciplinas]);
  const professoresList = useMemo(() => servidores.filter((s) => s.cargo === "Professor").map((s) => s.nome), [servidores]);
  const pedagogicosList = useMemo(
    () => servidores.filter((s) => s.cargo === "Equipe Pedagógica/NAE").map((s) => s.nome),
    [servidores]
  );
  const servidoresList = useMemo(() => servidores.map((s) => s.nome), [servidores]);
  const allFuncoes = useMemo(() => unique(servidores.flatMap((s) => s.funcoes || [])).sort(), [servidores]);
  const discCursos = useMemo(() => unique(disciplinas.map((d) => d.curso || "")).filter(Boolean), [disciplinas]);
  const discFases = useMemo(() => unique(disciplinas.map((d) => d.faseOferta || "")).filter(Boolean).sort(), [disciplinas]);
  const turmaPers = useMemo(() => unique(turmas.map((t) => t.periodo || "")).filter(Boolean).sort(), [turmas]);
  const turmaCursos = useMemo(() => unique(turmas.map((t) => t.curso || "")).filter(Boolean), [turmas]);
  const diarioTurmas = useMemo(() => unique(diarios.map((d) => d.turma || "")).filter(Boolean).sort(), [diarios]);

  const handleTabChange = (tab: CategoryKey) => {
    setActiveTab(tab);
    setSearchQuery("");
    setFStatus(""); setFCargo(""); setFFuncao(""); setFTipo(""); setFGrau(""); setFModalidade("");
    setFDiscCurso(""); setFFase(""); setFTurmaPer(""); setFTurmaCurso(""); setFDiarioTurma(""); setFDiarioProf("");
  };

  const matchQ = useCallback(
    (...fields: (string | undefined)[]) => {
      const cleanQuery = normalizar(stripPrefix(searchQuery.trim().toLowerCase()));
      if (!cleanQuery) return true;

      return fields.some((f) => {
        if (!f) return false;
        return normalizar(stripPrefix(f.toLowerCase())).includes(cleanQuery);
      });
    },
    [searchQuery]
  );

  // Filtragem
  const filteredAlunos = useMemo(
    () => alunos.filter((a) => matchQ(a.nome, a.matricula, a.email) && (!fStatus || (a.status && a.status.toLowerCase() === fStatus.toLowerCase()))),
    [alunos, matchQ, fStatus]
  );

  const filteredServidores = useMemo(
    () =>
      servidores.filter(
        (s) =>
          matchQ(s.nome, s.siape, s.email) &&
          (!fCargo || s.cargo === fCargo) &&
          (!fFuncao || (s.funcoes ?? []).includes(fFuncao))
      ),
    [servidores, matchQ, fCargo, fFuncao]
  );

  const selectedPeriodoId = useMemo(
    () =>
      (selectedPeriod
        ? periodosList.find((p) => p.label === selectedPeriod)?.id
        : periodosList.find((p) => p.ativo)?.id) ??
      periodosList[0]?.id ??
      null,
    [periodosList, selectedPeriod]
  );

  // Na aba Cursos, a coluna "Equipe Pedagógica" acompanha o período selecionado no cabeçalho.
  const cursosNoPeriodo = useMemo(
    () =>
      cursos.map((c) => ({
        ...c,
        equipePedagogica:
          selectedPeriodoId !== null
            ? (c.pedagogicoPorPeriodo?.[selectedPeriodoId] ?? [])
            : (c.equipePedagogica ?? []),
      })),
    [cursos, selectedPeriodoId]
  );

  const filteredCursos = useMemo(
    () =>
      cursosNoPeriodo.filter(
        (c) =>
          matchQ(c.nome, c.tipo, c.grau, c.coordenador) &&
          (!fTipo || c.tipo === fTipo) &&
          (!fGrau || c.grau === fGrau) &&
          (!fModalidade || c.modalidade === fModalidade)
      ),
    [cursosNoPeriodo, matchQ, fTipo, fGrau, fModalidade]
  );

  const filteredDisciplinas = useMemo(
    () => disciplinas.filter((d) => matchQ(d.sigla, d.nome, d.curso) && (!fDiscCurso || d.curso === fDiscCurso) && (!fFase || d.faseOferta === fFase)),
    [disciplinas, matchQ, fDiscCurso, fFase]
  );

  const periodoEfetivoTurma = fTurmaPer || selectedPeriod || "";

  const filteredTurmas = useMemo(
    () =>
      turmas.filter(
        (t) =>
          matchQ(t.nome, t.curso) &&
          (!periodoEfetivoTurma || t.periodo === periodoEfetivoTurma) &&
          (!fTurmaCurso || t.curso === fTurmaCurso)
      ),
    [turmas, matchQ, periodoEfetivoTurma, fTurmaCurso]
  );

  const turmasDoPeriodoIds = useMemo(() => {
    if (!selectedPeriod) return null;
    return new Set(turmas.filter((t) => t.periodo === selectedPeriod).map((t) => t.id));
  }, [turmas, selectedPeriod]);

  const filteredDiarios = useMemo(
    () =>
      diarios.filter(
        (d) =>
          (!turmasDoPeriodoIds || (d.turma_id !== undefined && turmasDoPeriodoIds.has(d.turma_id))) &&
          matchQ(d.codigo, d.disciplina, d.turma, d.professor) &&
          (!fDiarioTurma || d.turma === fDiarioTurma) &&
          (!fDiarioProf || d.professor === fDiarioProf)
      ),
    [diarios, turmasDoPeriodoIds, matchQ, fDiarioTurma, fDiarioProf]
  );

  const rowCount = {
    alunos: filteredAlunos.length,
    servidores: filteredServidores.length,
    cursos: filteredCursos.length,
    disciplinas: filteredDisciplinas.length,
    turmas: filteredTurmas.length,
    diarios: filteredDiarios.length,
  }[activeTab];

  const countLabel = useMemo(() => {
    const labels: Record<CategoryKey, [string, string]> = {
      alunos: ["aluno", "alunos"],
      servidores: ["servidor", "servidores"],
      cursos: ["curso", "cursos"],
      disciplinas: ["disciplina", "disciplinas"],
      turmas: ["turma", "turmas"],
      diarios: ["diário", "diários"],
    };
    const [sing, plur] = labels[activeTab];
    return `${rowCount} ${rowCount === 1 ? sing : plur}`;
  }, [activeTab, rowCount]);

  // Handlers
  const handleOpenCreate = () => {
    setModalMode("create");
    setEditingItem(null);
    setFormData({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: any) => {
    setModalMode("edit");
    setEditingItem(item);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setFormData({});
    setModalMode(null);
  };

  // Usuários são identificados pelo SIAPE no backend; as demais entidades pelo id.
  const recordKey = (item: any) => (activeTab === "servidores" ? item?.siape : item?.id);

  const handleSave = async () => {
    try {
      const service = entityServices[activeTab];
      let savedRecord: any = null;
      if (modalMode === "create") {
        savedRecord = await service.create(formData);
      } else if (modalMode === "edit" && recordKey(editingItem)) {
        savedRecord = await service.update(recordKey(editingItem), formData);
      }

      if (activeTab === "cursos" && formData.pedagogicoPorPeriodo) {
        const cursoId = Number(savedRecord?.id ?? editingItem?.id);
        if (cursoId) {
          const idPorNome = new Map(servidores.map((s) => [s.nome, Number(s.id)]));
          const entries = Object.entries(formData.pedagogicoPorPeriodo as Record<string, string[]>);
          await Promise.all(
            entries.map(([periodoIdStr, nomes]) => {
              const usuarioIds = nomes
                .map((n) => idPorNome.get(n))
                .filter((id): id is number => Boolean(id));
              return cursoPedagogicoService.replace(cursoId, Number(periodoIdStr), usuarioIds);
            })
          );
        }
      }

      await loadInitialData();
      handleCloseModal();
    } catch (error) {
      console.error("Erro ao salvar os dados:", error);
      await showAlert({
        title: "Erro ao salvar cadastro",
        message: `Não foi possível salvar os dados no servidor.\n${error instanceof Error ? error.message : ""}`.trim(),
        variant: "error",
      });
    }
  };

  const handleDelete = async () => {
    if (!recordKey(editingItem)) return;
    const confirmado = await showConfirm({
      title: `Excluir ${currentCategory.entity.toLowerCase()}`,
      message: "Tem certeza que deseja remover este cadastro? Esta ação não poderá ser desfeita.",
      variant: "danger",
      confirmLabel: "Excluir cadastro",
      cancelLabel: "Cancelar",
    });
    if (!confirmado) return;

    try {
      const service = entityServices[activeTab];
      await service.delete(recordKey(editingItem));
      await loadInitialData();
      handleCloseModal();
    } catch (error) {
      console.error("Erro ao excluir o registro:", error);
      await showAlert({
        title: "Erro ao excluir cadastro",
        message: `Não foi possível excluir o registro no servidor.\n${error instanceof Error ? error.message : ""}`.trim(),
        variant: "error",
      });
    }
  };

  const podeEditar = activeTab === "servidores" ? podeEditarUsuarios : podeEditarCadastros;
  const editar = podeEditar ? handleOpenEdit : undefined;

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <CadastrosHeader entityName={currentCategory.entity} onOpenCreate={podeEditar ? handleOpenCreate : undefined} />

      {loadError && (
        <StatusBanner variant="error" message={loadError} onClose={() => setLoadError("")} />
      )}

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        <CadastrosCards activeTab={activeTab} onTabChange={handleTabChange} />

        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-[#fafbfc]">
            <h2 className="text-sm font-bold text-foreground">{currentCategory.entityPlural}</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e8f0eb] text-[#0f4a23]">
              {loading ? "Carregando..." : countLabel}
            </span>
          </div>

          <CadastrosFilters
            activeTab={activeTab}
            searchQuery={searchQuery} setSearchQuery={setSearchQuery}
            fStatus={fStatus} setFStatus={setFStatus}
            fCargo={fCargo} setFCargo={setFCargo}
            fFuncao={fFuncao} setFFuncao={setFFuncao}
            fTipo={fTipo} setFTipo={setFTipo}
            fGrau={fGrau} setFGrau={setFGrau}
            fModalidade={fModalidade} setFModalidade={setFModalidade}
            fDiscCurso={fDiscCurso} setFDiscCurso={setFDiscCurso}
            fFase={fFase} setFFase={setFFase}
            fTurmaPer={fTurmaPer} setFTurmaPer={setFTurmaPer}
            fTurmaCurso={fTurmaCurso} setFTurmaCurso={setFTurmaCurso}
            fDiarioTurma={fDiarioTurma} setFDiarioTurma={setFDiarioTurma}
            fDiarioProf={fDiarioProf} setFDiarioProf={setFDiarioProf}
            allFuncoes={allFuncoes} discCursos={discCursos} discFases={discFases}
            turmaPers={turmaPers} turmaCursos={turmaCursos} diarioTurmas={diarioTurmas}
            professoresList={professoresList}
          />

          {activeTab === "alunos" && <AlunosTable data={filteredAlunos} onEdit={editar} onDelete={editar} />}
          {activeTab === "servidores" && <ServidoresTable data={filteredServidores} onEdit={editar} onDelete={editar} />}
          {activeTab === "cursos" && <CursosTable data={filteredCursos} onEdit={editar} onDelete={editar} />}
          {activeTab === "disciplinas" && <DisciplinasTable data={filteredDisciplinas} onEdit={editar} onDelete={editar} />}
          {activeTab === "turmas" && <TurmasTable data={filteredTurmas} onEdit={editar} onDelete={editar} />}
          {activeTab === "diarios" && <DiariosTable data={filteredDiarios} onEdit={editar} onDelete={editar} />}
        </div>
      </div>

      <ModalShell
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={`${modalMode === "create" ? "Cadastrar Novo" : "Editar"} ${currentCategory.entity}`}
        subtitle={`Preencha as informações abaixo para ${modalMode === "create" ? "criar um novo cadastro" : "atualizar o registro existente"}.`}
        onSave={handleSave}
        saveLabel={modalMode === "create" ? "Salvar Cadastro" : "Atualizar Dados"}
        onDelete={modalMode === "edit" ? handleDelete : undefined}
      >
        {activeTab === "alunos" && <AlunoForm formData={formData} onChange={setFormData} turmasOptions={turmasList} />}
        {activeTab === "servidores" && (
          <ServidorForm
            formData={formData}
            onChange={setFormData}
            isEdit={modalMode === "edit"}
            cargosOptions={perfisOptions}
            cursosOptions={cursosList}
            disciplinasOptions={disciplinasList}
            allFuncoesOptions={funcoesOptions}
          />
        )}
        {activeTab === "cursos" && (
          <CursoForm
            formData={formData}
            onChange={setFormData}
            servidoresOptions={servidoresList}
            pedagogicosOptions={pedagogicosList}
            periodosList={periodosList}
            initialPeriodoId={selectedPeriodoId}
          />
        )}
        {activeTab === "disciplinas" && <DisciplinaForm formData={formData} onChange={setFormData} cursosOptions={cursosCoordenadosList} />}
        {activeTab === "turmas" && <TurmaForm formData={formData} onChange={setFormData} cursosOptions={cursosCoordenadosList} periodosOptions={periodosOptions} fasesPorCurso={fasesPorCurso} />}
        {activeTab === "diarios" && <DiarioForm formData={formData} onChange={setFormData} disciplinasOptions={disciplinasList} turmasOptions={turmasList} professoresOptions={professoresList} />}
      </ModalShell>
    </div>
  );
};

export default CadastrosPage;