import {
  GraduationCap,
  LayoutDashboard,
  Users,
  HeartHandshake,
  Send,
  FileSpreadsheet,
  ShieldCheck,
  Lock,
  FileSignature,
  BookOpen,
  LogIn,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import LoginBackground from "../components/Login/LoginBackground";

interface PaginaInicialProps {
  onEntrar: () => void;
}

const VERDE = "#0f4a23";

const FUNCIONALIDADES: { icone: LucideIcon; titulo: string; texto: string }[] = [
  {
    icone: LayoutDashboard,
    titulo: "Dashboard e painel de risco",
    texto:
      "Indicadores do período, estatísticas dos alunos e a lista de quem está em risco por nota ou infrequência, com filtros por curso, fase, turma e disciplina.",
  },
  {
    icone: Users,
    titulo: "Conselhos de classe",
    texto:
      "Pré-conselho com formulário anônimo, conselhos intermediário e final, convocação por e-mail com data, horário e local ou sala virtual, e registros dos docentes por aluno.",
  },
  {
    icone: FileSignature,
    titulo: "Ata gerada automaticamente",
    texto:
      "A ata é montada com os dados do próprio conselho: participantes, deliberações, demandas e encaminhamentos, pronta para imprimir ou salvar em PDF.",
  },
  {
    icone: HeartHandshake,
    titulo: "Atendimentos pedagógicos",
    texto:
      "Registro dos atendimentos da Equipe Pedagógica/NAE com campos sigilosos, visíveis só para a equipe.",
  },
  {
    icone: Send,
    titulo: "Encaminhamentos",
    texto:
      "Encaminhamentos abertos no conselho ou fora dele, com responsável, status e histórico de acompanhamento, visíveis só para quem está envolvido.",
  },
  {
    icone: FileSpreadsheet,
    titulo: "Cadastros e importação",
    texto:
      "Cursos, turmas, disciplinas, diários, alunos e notas, com importação de planilhas .xlsx ou CSV a partir de um modelo pronto.",
  },
  {
    icone: ShieldCheck,
    titulo: "Perfis e permissões",
    texto:
      "Cada perfil vê só as telas e os dados que lhe cabem. As permissões podem ser ajustadas por perfil sem mexer no sistema.",
  },
  {
    icone: Lock,
    titulo: "Auditoria",
    texto:
      "Toda criação, alteração e exclusão fica registrada com autor e data, respeitando o sigilo dos dados de cada perfil.",
  },
];

const PERFIS: { nome: string; texto: string }[] = [
  {
    nome: "Equipe Pedagógica/NAE",
    texto: "Acompanha todos os alunos, conduz os conselhos, registra atendimentos e gerencia os perfis.",
  },
  {
    nome: "Coordenador de Curso",
    texto: "Cria e agenda os conselhos do seu curso e acompanha os alunos das suas turmas.",
  },
  {
    nome: "Professor",
    texto: "Participa dos conselhos para os quais é convocado e registra observações sobre os alunos das suas turmas.",
  },
  {
    nome: "Servidor Geral",
    texto: "Participa dos conselhos e encaminhamentos em que está envolvido.",
  },
];

function BotaoEntrar({ onClick, grande = false }: { onClick: () => void; grande?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg font-semibold text-white shadow-sm transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-700 ${
        grande ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
      }`}
      style={{ background: `linear-gradient(135deg, ${VERDE} 0%, #15622f 100%)` }}
    >
      <LogIn size={grande ? 18 : 15} color="white" />
      Entrar no sistema
    </button>
  );
}

export default function PaginaInicial({ onEntrar }: PaginaInicialProps) {
  return (
    <div
      className="min-h-screen w-full relative overflow-x-hidden"
      style={{ background: "#f0f2f5", fontFamily: "'Inter', sans-serif" }}
    >
      <LoginBackground />

      <header className="relative z-10 border-b border-gray-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl shadow-sm"
              style={{ background: `linear-gradient(135deg, ${VERDE} 0%, #15622f 100%)` }}
            >
              <GraduationCap size={20} color="white" />
            </div>
            <div className="leading-tight">
              <p className="text-lg font-bold tracking-tight" style={{ color: VERDE }}>
                SIGEP
              </p>
              <p className="hidden text-xs text-gray-500 sm:block">IFSC – Câmpus Lages</p>
            </div>
          </div>
          <BotaoEntrar onClick={onEntrar} />
        </div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto max-w-6xl px-6 pb-14 pt-16 text-center sm:pt-20">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{ background: "#e8f0eb", color: VERDE }}
          >
            Sistema de Gestão Estratégica Pedagógica
          </span>
          <h1
            className="mx-auto mt-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl"
            style={{ color: "#10231a" }}
          >
            O acompanhamento pedagógico dos alunos em um só lugar
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg">
            O SIGEP reúne notas, frequência, conselhos de classe, atendimentos e encaminhamentos do IFSC –
            Câmpus Lages, para que a equipe pedagógica, os coordenadores e os professores identifiquem cedo
            os alunos que precisam de apoio e acompanhem cada caso até o fim.
          </p>
          <div className="mt-8 flex justify-center">
            <BotaoEntrar onClick={onEntrar} grande />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-16" aria-labelledby="titulo-funcionalidades">
          <h2 id="titulo-funcionalidades" className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
            Funcionalidades
          </h2>
          <p className="mt-1 text-sm text-gray-500">O que a plataforma oferece no dia a dia.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FUNCIONALIDADES.map(({ icone: Icone, titulo, texto }) => (
              <article
                key={titulo}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{ background: "#e8f0eb" }}
                >
                  <Icone size={18} color={VERDE} />
                </div>
                <h3 className="text-sm font-semibold text-gray-900">{titulo}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{texto}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-16" aria-labelledby="titulo-perfis">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 id="titulo-perfis" className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
              Quem usa
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              O acesso é por perfil: cada servidor vê as telas e os dados ligados ao seu trabalho.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {PERFIS.map((perfil) => (
                <div key={perfil.nome} className="flex gap-3">
                  <ArrowRight size={14} color={VERDE} className="mt-1 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{perfil.nome}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{perfil.texto}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div
            className="flex flex-col items-start justify-between gap-5 rounded-2xl p-6 text-white sm:flex-row sm:items-center sm:p-8"
            style={{ background: `linear-gradient(135deg, ${VERDE} 0%, #15622f 100%)` }}
          >
            <div className="flex gap-3">
              <BookOpen size={20} color="white" className="mt-0.5 shrink-0" />
              <div>
                <p className="text-lg font-semibold">Primeiro acesso?</p>
                <p className="mt-1 text-sm text-white/85">
                  Na tela de login, use "Cadastre sua conta" com seu e-mail @ifsc.edu.br. Dentro do
                  sistema, o Manual Interativo mostra o passo a passo de cada tela.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onEntrar}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors hover:bg-green-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-900"
              style={{ color: VERDE }}
            >
              <LogIn size={15} color={VERDE} />
              Ir para o login
            </button>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-gray-200 bg-white/80">
        <div className="mx-auto max-w-6xl px-6 py-5 text-center text-xs text-gray-500">
          SIGEP · Sistema de Gestão Estratégica Pedagógica · Instituto Federal de Santa Catarina, Câmpus Lages
        </div>
      </footer>
    </div>
  );
}
