import { HandHeart, Lock } from "lucide-react";
import { dataBr, rotuloModalidade, type ResumoSocialAluno } from "../../../../services/atendimentoSocialService";

// Resumo do Atendimento Social do aluno para o conselho: data, modalidade e motivo de cada
// atendimento. A descrição da demanda e as dúvidas ficam só com a assistente social.
export function ResumoAtendimentoSocial({ resumo }: { resumo: ResumoSocialAluno }) {
  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
        <div className="w-1 h-4 rounded-full shrink-0" style={{ background: "var(--primary)" }} />
        <HandHeart size={13} style={{ color: "var(--primary)" }} />
        <h3 className="text-sm font-bold text-foreground">Atendimento Social</h3>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#e8f0eb] text-[#0f4a23]">
          {resumo.total} atendimento{resumo.total !== 1 ? "s" : ""}
        </span>
        <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1 whitespace-nowrap">
          <Lock size={10} /> Detalhes restritos à assistente social
        </span>
      </div>
      <ul className="divide-y divide-border">
        {resumo.atendimentos.map((a, i) => (
          <li key={`${a.data}-${i}`} className="px-4 py-2.5 flex items-center gap-3 flex-wrap text-xs">
            <span className="font-semibold text-foreground w-20 shrink-0">{dataBr(a.data)}</span>
            <span className="bg-[#f0f2f5] text-foreground px-2 py-0.5 rounded-md font-medium">
              {rotuloModalidade(a.modalidade)}
            </span>
            <span className="text-foreground">{a.motivo}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
