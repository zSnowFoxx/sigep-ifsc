import {
  Download,
  Users,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle2,
  Save,
  Check,
  ChevronLeft,
} from "lucide-react";
import { Button } from "../../ui/Button";

import type { TabDef, TabId } from "../../../types/conselho";
import { formatData, formatHora } from "../../../services/conselhoService";
import { LocalReuniaoInfo } from "../LocalReuniaoInfo";
import type { ModalidadeConselho } from "../../../types/conselho";

import { navegarAbas } from "../../../utils/teclado";
interface ConselhoHeaderProps {
  onBack?: () => void;
  onSalvar: () => void;
  // Ausente sem conselhos.gerenciar: o botão de encerrar some.
  onEncerrar?: () => void;
  // Ausente sem importacao.executar: o botão de importar planilha some.
  onImportar?: () => void;
  salvando: boolean;
  isInter: boolean;
  titulo: string;
  dataRealizacao: string | null;
  coordenadores: string[];
  modalidade?: ModalidadeConselho | null;
  local?: string | null;
  linkReuniao?: string | null;
  savedCount: number;
  totalAlunos: number;
  presentCount: number;
  totalParticipantes: number;
  visibleTabs: TabDef[];
  activeTab: TabId;
  setActiveTab: (tabId: TabId) => void;
  tab2HasContent: boolean;
}

export default function ConselhoHeader({
  onBack,
  onSalvar,
  onEncerrar,
  onImportar,
  salvando,
  isInter,
  titulo,
  dataRealizacao,
  coordenadores,
  modalidade,
  local,
  linkReuniao,
  savedCount,
  totalAlunos,
  presentCount,
  totalParticipantes,
  visibleTabs,
  activeTab,
  setActiveTab,
  tab2HasContent,
}: ConselhoHeaderProps) {
  return (
    <>
      {/* ── Top Header Bar (Permanecida em branco) ─────────────────────────── */}
      <div
        className="shrink-0 px-6 py-3 border-b border-border"
        style={{
          background: "var(--card)",
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-semibold transition-colors hover:opacity-80 group"
            style={{ color: "var(--primary)" }}
          >
            <ChevronLeft size={12} className="group-hover:-translate-x-0.5 transition-transform" />
            Sair para Central de Conselhos
          </button>

          {/* Right-side actions */}
          <div className="flex items-center gap-2">
            {isInter ? (
              <>
                {onImportar && (
                  <Button variant="outline" onClick={onImportar}>
                    <Download size={14} />
                    Importar Planilha
                  </Button>
                )}
                <Button
                  variant={onEncerrar ? "outline" : "primary"}
                  onClick={onSalvar}
                  loading={salvando}
                >
                  <Save size={14} />
                  {salvando ? "Salvando..." : "Salvar alterações"}
                </Button>
                {onEncerrar && (
                  <Button variant="primary" onClick={onEncerrar} disabled={salvando}>
                    <Check size={14} />
                    Encerrar Conselho e Emitir Ata
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button variant="outline" onClick={onSalvar} loading={salvando}>
                  <Save size={14} />
                  {salvando ? "Salvando..." : "Salvar Sessão"}
                </Button>
                {onEncerrar && (
                  <Button
                    variant="primary"
                    onClick={onEncerrar}
                    disabled={salvando || savedCount < totalAlunos || presentCount === 0}
                    title={
                      savedCount < totalAlunos
                        ? `Faltam ${totalAlunos - savedCount} parecer(es) na Avaliação Discente para encerrar`
                        : presentCount === 0
                          ? "Registre a presença na aba Participantes: só os membros presentes assinam a ata"
                          : undefined
                    }
                  >
                    <Check size={14} />
                    Encerrar Conselho e Emitir Ata
                  </Button>
                )}
                {/* Progress chip */}
                <div className="text-right pl-2 border-l border-border ml-1">
                  <p className="text-xs text-muted-foreground leading-none mb-1">
                    Pareceres
                  </p>
                  <p
                    className="text-sm font-bold leading-none"
                    style={{ color: "var(--primary)" }}
                  >
                    {savedCount} / {totalAlunos}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Header Bar (Fundo verde com Título, Meta e Abas) ───────────── */}
      <div
        className="shrink-0 px-6 pt-5 pb-0 text-white"
        style={{
          background: "var(--primary)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
        }}
      >
        {/* Row 1 — title + metadata */}
        <div className="pb-4">
          <h1 className="text-xl font-bold text-white leading-snug mb-2">
            {titulo}
          </h1>
          <div className="flex items-center gap-5 flex-wrap">
            {isInter ? (
              <>
                <span className="flex items-center gap-1.5 text-xs text-white/85">
                  <Users size={13} className="shrink-0 text-white/70" />
                  {totalAlunos} alunos
                </span>
                <span className="flex items-center gap-1.5 text-xs text-white/85">
                  <UserCheck size={13} className="shrink-0 text-white/70" />
                  Coord.:{" "}
                  <span className="font-semibold text-white ml-0.5">
                    {coordenadores.join(", ") || "—"}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-xs text-white/85">
                  <Users size={13} className="shrink-0 text-white/70" />
                  {presentCount} de {totalParticipantes} participantes presentes
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1.5 text-xs text-white/85">
                  <Calendar size={13} className="shrink-0 text-white/70" />
                  {dataRealizacao ? formatData(dataRealizacao) : "Data a definir"}
                </span>
                {dataRealizacao && (
                  <span className="flex items-center gap-1.5 text-xs text-white/85">
                    <Clock size={13} className="shrink-0 text-white/70" />
                    {formatHora(dataRealizacao).replace(":", "h")}
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-xs text-white/85">
                  <Users size={13} className="shrink-0 text-white/70" />
                  {presentCount} de {totalParticipantes} participantes presentes
                </span>
              </>
            )}
            <LocalReuniaoInfo modalidade={modalidade} local={local} linkReuniao={linkReuniao} tema="escuro" />
          </div>
        </div>

        {/* ── Sub-header Tab Navigation ─────────────────────────────────────── */}
        <nav
          role="tablist"
          aria-label="Etapas do conselho"
          onKeyDown={navegarAbas}
          className="flex items-end gap-1 -mb-px overflow-x-auto"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`aba-conselho-${tab.id}`}
                role="tab"
                aria-selected={active}
                aria-controls="painel-conselho"
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className="relative flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold transition-all duration-150 rounded-t-lg border-t border-x border-b-0 mr-1 group"
                style={{
                  background: active ? "var(--background)" : "transparent",
                  color: active ? "var(--primary)" : "rgba(255, 255, 255, 0.9)",
                  borderColor: "transparent",
                  fontWeight: active ? 700 : 500,
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.color = "#ffffff";
                    (e.currentTarget as HTMLElement).style.background =
                      "rgba(255, 255, 255, 0.15)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.color =
                      "rgba(255, 255, 255, 0.9)";
                    (e.currentTarget as HTMLElement).style.background =
                      "transparent";
                  }
                }}
              >
                {/* Number badge */}
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors"
                  style={{
                    background: active
                      ? "var(--primary)"
                      : "rgba(255, 255, 255, 0.25)",
                    color: "white",
                  }}
                >
                  {tab.displayNum}
                </span>

                <Icon size={15} className="shrink-0" />
                <span className="whitespace-nowrap">{tab.label}</span>

                {/* Completion badges */}
                {tab.id === 1 && (
                  <span
                    className="ml-1 text-xs font-semibold px-1.5 py-0.5 rounded-full"
                    style={{
                      background: active
                        ? "rgba(21, 98, 47, 0.12)"
                        : "rgba(255, 255, 255, 0.2)",
                      color: active ? "var(--primary)" : "white",
                    }}
                  >
                    {presentCount}/{totalParticipantes}
                  </span>
                )}
                {tab.id === 4 && savedCount > 0 && (
                  <span
                    className="ml-1 text-xs font-semibold px-1.5 py-0.5 rounded-full"
                    style={{
                      background: active
                        ? "rgba(21, 98, 47, 0.12)"
                        : "rgba(255, 255, 255, 0.2)",
                      color: active ? "var(--primary)" : "white",
                    }}
                  >
                    {savedCount}/{totalAlunos}
                  </span>
                )}
                {tab.id === 2 && tab2HasContent && (
                  <CheckCircle2
                    size={13}
                    style={{ color: active ? "var(--primary)" : "#86efac" }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}