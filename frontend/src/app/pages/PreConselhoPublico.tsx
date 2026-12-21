import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Lock,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  enviarRespostaPreConselho,
  fetchFormularioPublico,
  type FormularioPublicoPreConselho,
} from "../services/preConselhoService";
import { CustomSelect } from "../components/ui/CustomSelect";
import { StatusBanner } from "../components/ui/StatusBanner";

import { navegarRadios } from "../utils/teclado";
const OPCOES_IR_AULAS = ["Sim, na maioria dos dias", "Sim, poucas vezes", "Não"];

const OPCOES_DIFICULDADES = [
  "Não consigo fazer listas de exercícios sozinho(a)",
  "Não tenho tempo para estudar",
  "Tenho dificuldades com transporte, trabalho, saúde ou outras responsabilidades",
  "Tenho dificuldades para compreender os conteúdos explicados em aula",
  "Tenho dificuldades para acessar os conteúdos nas plataformas (Sigaa, Classroom etc.)",
  "As disciplinas são difíceis ou exigem mais tempo de estudo",
  "Os materiais (livros, laboratórios etc.) são insuficientes",
  "Não tenho enfrentado dificuldades",
];

const OPCOES_DEDICACAO = [
  "Dedicado(a) – participo regularmente e entrego a maioria das atividades",
  "Disperso(a) – venho às aulas, mas o celular ou outras atividades tiram a minha atenção",
  "Preciso me esforçar mais – não estou conseguindo acompanhar as aulas e entregar as atividades",
];

const OPCOES_DUVIDAS = [
  "Pergunto ao professor em sala de aula",
  "Converso com colegas",
  "Busco sozinho(a), em livros ou na internet",
  "Utilizo os horários de atendimento individual (extra-classe)",
  "Não costumo resolver, eu continuo com as dúvidas",
];

const OPCOES_AVALIACOES = [
  "Sim, totalmente – consegui compreender bem os conteúdos e expressar meu aprendizado nas avaliações",
  "Sim, mas parcialmente – em geral, consigo demonstrar o que aprendi, mas senti dificuldades",
  "Não, não consegui demonstrar meu conhecimento – as avaliações não refletiram o que aprendi ou não consegui me expressar",
];

const OPCOES_POSITIVOS = [
  "Atuação dos professores – aulas com explicações claras, boa sequência dos conteúdos e disponibilidade para tirar dúvidas",
  "Meu próprio envolvimento com a disciplina – interesse pelo conteúdo, dedicação aos estudos e realização das atividades",
  "Apoio recebido fora da sala de aula – acesso a monitorias, atendimentos e materiais de apoio",
  "Boa convivência com a turma – rendimento em trabalhos em grupo e colaboração entre os colegas",
];

const OPCOES_PARTICIPACAO = [
  "Minha turma faz perguntas e participa ativamente",
  "Minha turma não costuma participar ou interagir",
  "Na minha turma há muita conversa, o que atrapalha as aulas",
  "Minha turma se distrai com frequência, o que prejudica o aprendizado",
];

const OPCOES_INFRA = [
  "Excelente – os espaços são adequados, bem estruturados e atendem plenamente às minhas necessidades",
  "Boa – de modo geral os espaços são satisfatórios, embora possam melhorar em alguns aspectos",
  "Regular – existem limitações que impactam parcialmente meu aproveitamento",
  "Ruim – a infraestrutura é insuficiente e compromete a qualidade das minhas atividades acadêmicas",
  "Não sei dizer – não utilizo ou não tenho condições de avaliar a infraestrutura do câmpus",
];

const OPCOES_ATENDIMENTO = [
  "Excelente – sou bem atendido(a) e recebo todas as informações necessárias",
  "Bom – geralmente sou bem atendido(a)",
  "Regular – nem sempre recebo as informações de forma clara",
  "Não se aplica – ainda não precisei/solicitei atendimento da coordenação de curso",
];

const SECOES = [
  "1. Aprendizagem e Turma",
  "2. Infraestrutura",
  "3. Atendimentos",
  "4. Relato de Atendimento",
  "5. Considerações Finais",
];

interface PreConselhoPublicoProps {
  token: string;
}

export default function PreConselhoPublico({ token }: PreConselhoPublicoProps) {
  const [formMeta, setFormMeta] = useState<FormularioPublicoPreConselho | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErro, setLoadErro] = useState("");

  const [secao, setSecao] = useState(0);
  const [turmaId, setTurmaId] = useState("");
  const [anoIngresso, setAnoIngresso] = useState("");
  const [dificuldadeIrAulas, setDificuldadeIrAulas] = useState("");
  const [dificuldadesSemestre, setDificuldadesSemestre] = useState<string[]>([]);
  const [dificuldadesOutro, setDificuldadesOutro] = useState("");
  const [dedicacao, setDedicacao] = useState("");
  const [resolucaoDuvidas, setResolucaoDuvidas] = useState<string[]>([]);
  const [resolucaoDuvidasOutro, setResolucaoDuvidasOutro] = useState("");
  const [avaliacoesRefletem, setAvaliacoesRefletem] = useState("");
  const [fatoresPositivos, setFatoresPositivos] = useState<string[]>([]);
  const [destaquePositivo, setDestaquePositivo] = useState("");
  const [participacaoTurma, setParticipacaoTurma] = useState("");
  const [infraestruturaNota, setInfraestruturaNota] = useState("");
  const [infraestruturaDetalhes, setInfraestruturaDetalhes] = useState("");
  const [atendimentoNota, setAtendimentoNota] = useState("");
  const [atendimentoDetalhes, setAtendimentoDetalhes] = useState("");
  const [observacoesFinais, setObservacoesFinais] = useState("");

  const [erroForm, setErroForm] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    let ativo = true;
    fetchFormularioPublico(token)
      .then((dados) => {
        if (!ativo) return;
        setFormMeta(dados);
        if (dados.turmas.length === 1) {
          setTurmaId(String(dados.turmas[0].id));
        }
      })
      .catch((err) => {
        if (!ativo) return;
        setLoadErro(err instanceof Error ? err.message : "Formulário não encontrado.");
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, [token]);

  // Atualização funcional: cliques rápidos seguidos não perdem a marcação anterior.
  const toggleMulti = (
    _lista: string[],
    setLista: (atualizar: (atual: string[]) => string[]) => void,
    item: string
  ) => {
    setLista((atual) => (atual.includes(item) ? atual.filter((x) => x !== item) : [...atual, item]));
  };

  const validarSecao = (idx: number): string | null => {
    if (idx === 0) {
      if (!turmaId) return "Selecione a sua turma.";
      if (!anoIngresso.trim()) return "Informe o seu ano de ingresso no curso.";
      if (!dificuldadeIrAulas) return "Responda se tem enfrentado dificuldades para vir às aulas.";
      if (dificuldadesSemestre.length === 0 && !dificuldadesOutro.trim()) {
        return "Selecione ao menos uma dificuldade enfrentada neste semestre.";
      }
      if (!dedicacao) return "Avalie sua dedicação ao curso neste semestre.";
      if (resolucaoDuvidas.length === 0 && !resolucaoDuvidasOutro.trim()) {
        return "Selecione ao menos uma forma de resolver dúvidas.";
      }
      if (!avaliacoesRefletem) return "Informe se as avaliações refletem o que você aprendeu.";
      if (fatoresPositivos.length === 0) return "Selecione ao menos um fator positivo.";
      if (!participacaoTurma) return "Avalie a participação da sua turma nas aulas.";
      if (!infraestruturaNota) return "Avalie a infraestrutura dos espaços utilizados.";
    }
    if (idx === 2) {
      if (!atendimentoNota) return "Avalie o atendimento da coordenação e equipe pedagógica.";
    }
    return null;
  };

  const avancar = () => {
    const erro = validarSecao(secao);
    if (erro) {
      setErroForm(erro);
      return;
    }
    setErroForm("");
    setSecao((s) => Math.min(s + 1, SECOES.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const voltar = () => {
    setErroForm("");
    setSecao((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    const erro = validarSecao(0) ?? validarSecao(2);
    if (erro) {
      setErroForm(erro);
      return;
    }
    const turmaObj = formMeta?.turmas.find((t) => String(t.id) === turmaId);
    setEnviando(true);
    setErroForm("");
    try {
      await enviarRespostaPreConselho(token, {
        turmaId: Number(turmaId),
        anoIngresso: anoIngresso.trim(),
        faseAtual: turmaObj?.fase ?? undefined,
        dificuldadeIrAulas,
        dificuldadesSemestre:
          dificuldadesSemestre.length > 0 ? dificuldadesSemestre : ["Outro"],
        dificuldadesOutro: dificuldadesOutro.trim() || undefined,
        dedicacao,
        resolucaoDuvidas: resolucaoDuvidas.length > 0 ? resolucaoDuvidas : ["Outro"],
        resolucaoDuvidasOutro: resolucaoDuvidasOutro.trim() || undefined,
        avaliacoesRefletem,
        fatoresPositivos,
        destaquePositivo: destaquePositivo.trim() || undefined,
        participacaoTurma,
        infraestruturaNota,
        infraestruturaDetalhes: infraestruturaDetalhes.trim() || undefined,
        atendimentoNota,
        atendimentoDetalhes: atendimentoDetalhes.trim() || undefined,
        observacoesFinais: observacoesFinais.trim() || undefined,
      });
      setEnviado(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErroForm(err instanceof Error ? err.message : "Erro ao enviar resposta.");
    } finally {
      setEnviando(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">Carregando formulário de Pré-Conselho...</p>
      </div>
    );
  }

  if (loadErro || !formMeta) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-border shadow-md max-w-md w-full p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 mx-auto flex items-center justify-center">
            <Lock size={22} />
          </div>
          <h1 className="text-base font-bold text-foreground">Formulário indisponível</h1>
          <p className="text-sm text-muted-foreground">
            {loadErro || "Este link de Pré-Conselho não foi encontrado."}
          </p>
        </div>
      </div>
    );
  }

  if (!formMeta.aceitandoRespostas) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-border shadow-md max-w-md w-full p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
            <Lock size={22} />
          </div>
          <h1 className="text-base font-bold text-foreground">{formMeta.nome}</h1>
          <p className="text-sm text-muted-foreground">
            Este formulário de Pré-Conselho não está mais aceitando respostas. Obrigado pela sua participação!
          </p>
        </div>
      </div>
    );
  }

  if (enviado) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-border shadow-lg max-w-lg w-full overflow-hidden">
          <div
            className="px-6 py-5 text-white"
            style={{ background: "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)" }}
          >
            <div className="flex items-center gap-2 text-xs text-white/80 font-medium">
              <GraduationCap size={15} /> SIGEP · IFSC
            </div>
            <h1 className="text-lg font-bold mt-1">{formMeta.nome}</h1>
          </div>
          <div className="p-8 text-center space-y-4">
            <div
              className="w-14 h-14 rounded-full mx-auto flex items-center justify-center"
              style={{ background: "#e8f0eb", color: "#15622f" }}
            >
              <CheckCircle2 size={30} />
            </div>
            <h2 className="text-base font-bold text-foreground">
              Resposta enviada com sucesso!
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Obrigado por participar! Sua resposta foi registrada de forma <strong>100% anônima</strong> e
              será utilizada pela coordenação e docentes para melhorar a experiência da sua turma no Conselho de Classe.
            </p>
            <p className="text-xs text-muted-foreground">Você já pode fechar esta aba.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f0f2f5] py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Banner institucional */}
        <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
          <div
            className="px-6 py-6 text-white"
            style={{ background: "linear-gradient(135deg, #0b3d1e 0%, #15622f 100%)" }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <GraduationCap size={20} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                    IFSC · Pré-Conselho de Classe{formMeta.periodo ? ` · ${formMeta.periodo}` : ""}
                  </p>
                  <h1 className="text-lg font-bold leading-tight">{formMeta.nome}</h1>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <ShieldCheck size={13} /> 100% Anônimo
              </span>
            </div>
          </div>

          <div className="px-6 py-4 space-y-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Olá, estudante! Este formulário é um espaço para você compartilhar sua opinião sobre as aulas,
              sua aprendizagem, as dificuldades enfrentadas e os aspectos positivos da sua turma.{" "}
              <strong className="text-foreground">
                A resposta é anônima e não coleta identidade, matrícula ou endereço IP.
              </strong>
            </p>

            {/* Barra de progresso das 5 seções */}
            <div className="flex items-center gap-1.5 pt-1">
              {SECOES.map((label, idx) => (
                <div key={label} className="flex-1">
                  <div
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      background: idx <= secao ? "#15622f" : "#e5e7eb",
                    }}
                  />
                  <p
                    className={`text-[10px] mt-1 truncate ${
                      idx === secao ? "font-bold text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {erroForm && <StatusBanner variant="error" layout="card" message={erroForm} onClose={() => setErroForm("")} />}

        {/* Seção 1 */}
        {secao === 0 && (
          <div className="space-y-4">
            <CardPergunta titulo="Identificação da Turma" obrigatoria>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pre-conselho-publico-turma-curso-e-fase" className="block text-xs font-semibold text-foreground mb-1.5">
                    Turma / Curso e Fase <span className="text-red-500">*</span>
                  </label>
                  <CustomSelect id="pre-conselho-publico-turma-curso-e-fase"
                    value={turmaId}
                    onChange={setTurmaId}
                    placeholder="Selecione sua turma..."
                    className="w-full"
                    triggerClassName="px-3 py-2.5 text-sm rounded-xl bg-[#f7f8fa]"
                    options={[
                      { value: "", label: "Selecione sua turma..." },
                      ...formMeta.turmas.map((t) => ({
                        value: String(t.id),
                        label: `${t.nome}${t.fase ? ` (${t.fase})` : ""} — ${t.cursoNome}`,
                      })),
                    ]}
                  />
                </div>
                <div>
                  <label htmlFor="pre-conselho-publico-qual-foi-o-seu" className="block text-xs font-semibold text-foreground mb-1.5">
                    Qual foi o seu ano de ingresso no curso? <span className="text-red-500">*</span>
                  </label>
                  <input id="pre-conselho-publico-qual-foi-o-seu"
                    type="text"
                    value={anoIngresso}
                    onChange={(e) => setAnoIngresso(e.target.value)}
                    placeholder="Ex: 2025 ou 2026"
                    maxLength={10}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
              </div>
            </CardPergunta>

            <RadioCard
              titulo="Você tem enfrentado dificuldades para vir às aulas?"
              opcoes={OPCOES_IR_AULAS}
              valor={dificuldadeIrAulas}
              onChange={setDificuldadeIrAulas}
            />

            <CheckboxCard
              titulo="Quais dificuldades você tem enfrentado neste semestre? (pode marcar mais de uma opção)"
              opcoes={OPCOES_DIFICULDADES}
              valores={dificuldadesSemestre}
              onToggle={(item) => toggleMulti(dificuldadesSemestre, setDificuldadesSemestre, item)}
              outro={dificuldadesOutro}
              onOutroChange={setDificuldadesOutro}
            />

            <RadioCard
              titulo="Como você avalia sua dedicação ao curso neste semestre?"
              opcoes={OPCOES_DEDICACAO}
              valor={dedicacao}
              onChange={setDedicacao}
            />

            <CheckboxCard
              titulo="Quando você tem dúvidas sobre os conteúdos, como costuma resolver a situação? (pode marcar mais de uma opção)"
              opcoes={OPCOES_DUVIDAS}
              valores={resolucaoDuvidas}
              onToggle={(item) => toggleMulti(resolucaoDuvidas, setResolucaoDuvidas, item)}
              outro={resolucaoDuvidasOutro}
              onOutroChange={setResolucaoDuvidasOutro}
            />

            <RadioCard
              titulo="Você considera que as suas respostas nas avaliações (provas, trabalhos, etc.) mostram o que você aprendeu?"
              opcoes={OPCOES_AVALIACOES}
              valor={avaliacoesRefletem}
              onChange={setAvaliacoesRefletem}
            />

            <CheckboxCard
              titulo="Considerando as disciplinas em que você sente mais facilidade ou está com melhor rendimento, quais fatores você acredita que contribuíram para isso? (pode marcar mais de uma opção)"
              opcoes={OPCOES_POSITIVOS}
              valores={fatoresPositivos}
              onToggle={(item) => toggleMulti(fatoresPositivos, setFatoresPositivos, item)}
            />

            <CardPergunta titulo="Caso queira destacar alguma aula, atividade, projeto ou profissional do IFSC que tenha feito a diferença para você neste semestre, utilize o espaço abaixo.">
              <textarea aria-label="Destaque de aula, atividade, projeto ou profissional que fez a diferença"
                rows={3}
                value={destaquePositivo}
                onChange={(e) => setDestaquePositivo(e.target.value)}
                placeholder="Sua resposta (opcional)..."
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-y"
              />
            </CardPergunta>

            <RadioCard
              titulo="Como você avalia a participação da sua turma nas aulas?"
              opcoes={OPCOES_PARTICIPACAO}
              valor={participacaoTurma}
              onChange={setParticipacaoTurma}
            />

            <RadioCard
              titulo="Como você avalia a infraestrutura dos espaços que utiliza (ex: sala de aula, laboratórios, biblioteca, espaços de convivência, acessibilidade etc.)?"
              opcoes={OPCOES_INFRA}
              valor={infraestruturaNota}
              onChange={setInfraestruturaNota}
            />
          </div>
        )}

        {/* Seção 2 — Infraestrutura */}
        {secao === 1 && (
          <CardPergunta
            titulo="Infraestrutura"
            subtitulo="Caso queira indicar problemas de infraestrutura encontrados ou sugerir melhorias, utilize o espaço abaixo."
          >
            <textarea aria-label="Infraestrutura: problemas encontrados ou sugestões de melhoria"
              rows={5}
              value={infraestruturaDetalhes}
              onChange={(e) => setInfraestruturaDetalhes(e.target.value)}
              placeholder="Descreva sugestões ou problemas de salas, laboratórios, equipamentos, acessibilidade... (opcional)"
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-y"
            />
          </CardPergunta>
        )}

        {/* Seção 3 — Atendimentos */}
        {secao === 2 && (
          <RadioCard
            titulo="Como você avalia o atendimento das equipes da coordenação do seu curso e da coordenadoria pedagógica?"
            opcoes={OPCOES_ATENDIMENTO}
            valor={atendimentoNota}
            onChange={setAtendimentoNota}
          />
        )}

        {/* Seção 4 — Relato de Atendimento */}
        {secao === 3 && (
          <CardPergunta
            titulo="Atendimento da Coordenação e Equipe Pedagógica"
            subtitulo="Caso queira compartilhar alguma situação específica em que você acredita que poderia ter sido melhor atendido(a), utilize o espaço abaixo."
          >
            <textarea aria-label="Atendimento da coordenação e equipe pedagógica: relato ou sugestão"
              rows={5}
              value={atendimentoDetalhes}
              onChange={(e) => setAtendimentoDetalhes(e.target.value)}
              placeholder="Compartilhe seu relato ou sugestão... (opcional)"
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-y"
            />
          </CardPergunta>
        )}

        {/* Seção 5 — Considerações Finais */}
        {secao === 4 && (
          <CardPergunta
            titulo="Considerações Finais"
            subtitulo="Para finalizar, caso queira compartilhar algo que considere importante para o contexto educativo e que não tenha sido abordado neste formulário, utilize o espaço abaixo."
          >
            <textarea aria-label="Considerações finais"
              rows={5}
              value={observacoesFinais}
              onChange={(e) => setObservacoesFinais(e.target.value)}
              placeholder="Escreva suas considerações finais... (opcional)"
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-y"
            />
          </CardPergunta>
        )}

        {/* Navegação entre seções */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={voltar}
            disabled={secao === 0 || enviando}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-border bg-white text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={15} /> Anterior
          </button>

          {secao < SECOES.length - 1 ? (
            <button
              type="button"
              onClick={avancar}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)" }}
            >
              Próxima seção <ChevronRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={enviando}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-50"
              style={{
                background: "linear-gradient(135deg, #0f4a23 0%, #15622f 100%)",
                boxShadow: "0 4px 12px rgba(15,74,35,0.28)",
              }}
            >
              <Send size={14} />
              {enviando ? "Enviando..." : "Enviar resposta anônima"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CardPergunta({
  titulo,
  subtitulo,
  obrigatoria = false,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  obrigatoria?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-border p-5 shadow-sm space-y-3">
      <div>
        <h2 className="text-sm font-bold text-foreground leading-snug">
          {titulo} {obrigatoria && <span className="text-red-500">*</span>}
        </h2>
        {subtitulo && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{subtitulo}</p>}
      </div>
      {children}
    </div>
  );
}

// Opção clicável do questionário (rádio ou caixa de seleção). O indicador fica alinhado à
// primeira linha do texto, e o peso da fonte não muda ao marcar, para o texto não "pular".
function OpcaoCard({
  tipo,
  texto,
  marcada,
  onClick,
}: {
  tipo: "radio" | "checkbox";
  texto: string;
  marcada: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={tipo}
      aria-checked={marcada}
      onClick={onClick}
      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium leading-snug transition-colors flex items-start gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
        marcada
          ? "border-primary bg-[#e8f0eb]/60 text-[#0f4a23] shadow-[inset_0_0_0_1px_var(--primary)]"
          : "border-border bg-[#fafbfc] text-foreground hover:bg-[#f0fdf4] hover:border-primary/40"
      }`}
    >
      {/* Caixa com a altura exata da primeira linha (1lh): o indicador fica centrado nela em
          qualquer tamanho de fonte. Desenhado em SVG para o círculo e o ponto ficarem
          concêntricos também com zoom ou escala de tela fracionária. */}
      <span className="flex h-[1lh] shrink-0 items-center">
        {tipo === "radio" ? (
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="block">
            <circle
              cx="8"
              cy="8"
              r="7"
              fill="white"
              stroke={marcada ? "var(--primary)" : "#d1d5db"}
              strokeWidth="2"
            />
            {marcada && <circle cx="8" cy="8" r="3.5" fill="var(--primary)" />}
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="block">
            <rect
              x="1"
              y="1"
              width="14"
              height="14"
              rx="3.5"
              fill={marcada ? "var(--primary)" : "white"}
              stroke={marcada ? "var(--primary)" : "#d1d5db"}
              strokeWidth="2"
            />
            {marcada && (
              <path
                d="M4.5 8.2 7 10.6 11.5 5.6"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        )}
      </span>
      <span>{texto}</span>
    </button>
  );
}

function RadioCard({
  titulo,
  opcoes,
  valor,
  onChange,
}: {
  titulo: string;
  opcoes: string[];
  valor: string;
  onChange: (v: string) => void;
}) {
  return (
    <CardPergunta titulo={titulo} obrigatoria>
      <div className="space-y-2" role="radiogroup" aria-label={titulo} onKeyDown={navegarRadios}>
        {opcoes.map((opt) => (
          <OpcaoCard key={opt} tipo="radio" texto={opt} marcada={valor === opt} onClick={() => onChange(opt)} />
        ))}
      </div>
    </CardPergunta>
  );
}

function CheckboxCard({
  titulo,
  opcoes,
  valores,
  onToggle,
  outro,
  onOutroChange,
}: {
  titulo: string;
  opcoes: string[];
  valores: string[];
  onToggle: (item: string) => void;
  outro?: string;
  onOutroChange?: (v: string) => void;
}) {
  return (
    <CardPergunta titulo={titulo} obrigatoria>
      <div className="space-y-2" role="group" aria-label={titulo}>
        {opcoes.map((opt) => (
          <OpcaoCard
            key={opt}
            tipo="checkbox"
            texto={opt}
            marcada={valores.includes(opt)}
            onClick={() => onToggle(opt)}
          />
        ))}
        {onOutroChange && (
          <div className="pt-1">
            <input aria-label="Outro: especifique, se desejar"
              type="text"
              value={outro ?? ""}
              onChange={(e) => onOutroChange(e.target.value)}
              placeholder="Outro (especifique, se desejar)..."
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-[#f7f8fa] outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
        )}
      </div>
    </CardPergunta>
  );
}
