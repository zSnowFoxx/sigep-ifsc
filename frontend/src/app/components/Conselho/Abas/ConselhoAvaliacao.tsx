import type React from "react";
import { useEffect, useState } from "react";
import type { Aluno, AlunoEval, Disciplina, TurmaData } from "../../../types/conselho";

import { ListaAlunos } from "./Avaliacao/ListaAlunos";
import { AvaliacaoHeader } from "./Avaliacao/AvaliacaoHeader";
import { AvaliacaoDesempenho } from "./Avaliacao/AvaliacaoDesempenho";
import { ModalAbono } from "../Modals/ModalAbono";
import { ParecerQualitativo } from "./Avaliacao/ParecerQualitativo";
import { ResumoAtendimentoSocial } from "./Avaliacao/ResumoAtendimentoSocial";
import { resumoSocialDoConselho, type ResumoSocialAluno } from "../../../services/atendimentoSocialService";

interface ConselhoAvaliacaoProps {
  avaliacoes: Record<string, AlunoEval>;
  turmas: TurmaData[];
  alunos: Aluno[];
  openTurmas: Record<number, boolean>;
  setOpenTurmas: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  selectedAluno: string;
  setSelectedAluno: (matricula: string) => void;
  disciplinasData: Record<string, Disciplina[]>;
  selectedDisc: Record<string, number>;
  setSelectedDisc: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  retificadas: Record<string, string>;
  setRetificadas: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  salvarRetificada: (matricula: string, disc: Disciplina) => void;
  abonomat: string | null;
  setAbonomat: React.Dispatch<React.SetStateAction<string | null>>;
  abonoText: string;
  setAbonoText: React.Dispatch<React.SetStateAction<string>>;
  confirmarAbono: (notaFrequenciaId: number, horas: number, tipo: string) => Promise<void>;
  excluirAbono: (abonoId: number) => Promise<void>;
  conselhoId: number;
  updateEval: (matricula: string, field: keyof AlunoEval, value: any) => void;
  saveEval: (matricula: string) => void;
  salvando: boolean;
}

export default function ConselhoAvaliacao({
  avaliacoes,
  turmas,
  alunos,
  openTurmas,
  setOpenTurmas,
  selectedAluno,
  setSelectedAluno,
  disciplinasData,
  selectedDisc,
  setSelectedDisc,
  retificadas,
  setRetificadas,
  salvarRetificada,
  abonomat,
  setAbonomat,
  abonoText,
  setAbonoText,
  confirmarAbono,
  excluirAbono,
  conselhoId,
  updateEval,
  saveEval,
  salvando,
}: ConselhoAvaliacaoProps) {
  // Resumo do Atendimento Social por aluno (sem descrição nem dúvidas). Falha na carga só oculta o quadro.
  const [social, setSocial] = useState<Record<number, ResumoSocialAluno>>({});
  useEffect(() => {
    let ativo = true;
    resumoSocialDoConselho(conselhoId)
      .then((lista) => ativo && setSocial(Object.fromEntries(lista.map((r) => [r.alunoId, r]))))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [conselhoId]);

  const current = alunos.find((a) => a.matricula === selectedAluno) ?? alunos[0];
  const currentEval = avaliacoes[current?.matricula] ?? { saved: false, risco: false, obs: "", encaminhamento: "", acao: "", servidor: "" };

  if (!current) {
    return (
      <p className="text-sm text-muted-foreground text-center py-16">
        Nenhum aluno matriculado nas turmas deste conselho.
      </p>
    );
  }

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* Sidebar - Lista de Alunos */}
      <ListaAlunos
        turmas={turmas}
        totalAlunos={alunos.length}
        avaliacoes={avaliacoes}
        openTurmas={openTurmas}
        setOpenTurmas={setOpenTurmas}
        selectedAluno={current.matricula}
        setSelectedAluno={setSelectedAluno}
        disciplinasData={disciplinasData}
        atendimentosSociais={social}
      />

      {/* Painel de Avaliação Principal */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Cabeçalho do Aluno */}
        <AvaliacaoHeader current={current} currentEval={currentEval} />

        {social[current.id] && <ResumoAtendimentoSocial resumo={social[current.id]} />}

        {/* Desempenho e Disciplinas */}
        <AvaliacaoDesempenho
          selectedAluno={current.matricula}
          disciplinasData={disciplinasData}
          selectedDisc={selectedDisc}
          setSelectedDisc={setSelectedDisc}
          retificadas={retificadas}
          setRetificadas={setRetificadas}
          salvarRetificada={salvarRetificada}
          setAbonomat={setAbonomat}
          setAbonoText={setAbonoText}
        />

        {/* Modal de Abono (disciplina selecionada no painel do aluno) */}
        <ModalAbono
          abonomat={abonomat}
          setAbonomat={setAbonomat}
          abonoText={abonoText}
          setAbonoText={setAbonoText}
          alunos={alunos}
          disciplina={
            abonomat
              ? disciplinasData[abonomat]?.[selectedDisc[abonomat] ?? 0] ?? disciplinasData[abonomat]?.[0]
              : undefined
          }
          conselhoId={conselhoId}
          onConfirmar={confirmarAbono}
          onRemover={excluirAbono}
        />

        {/* Parecer Qualitativo, Encaminhamentos e Deliberações */}
        <ParecerQualitativo
          current={current}
          currentEval={currentEval}
          updateEval={updateEval}
          saveEval={saveEval}
          salvando={salvando}
          alunos={alunos}
          setSelectedAluno={setSelectedAluno}
        />
      </div>
    </div>
  );
}
