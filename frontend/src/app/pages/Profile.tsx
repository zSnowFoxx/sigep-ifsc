import { LogOut, User } from "lucide-react";
import type { UserSession } from "../types/auth";
import { Card } from "../components/Profile/ProfileCard";
import { ProfileHeader } from "../components/Profile/ProfileHeader";
import { ProfileInstitutional } from "../components/Profile/ProfileInstitucional";
import { ProfilePassword } from "../components/Profile/ProfilePassword";

interface ProfileProps {
  profile: UserSession;
  onLogout: () => void;
}

export default function Profile({ profile, onLogout }: ProfileProps) {
  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div className="bg-card border-b border-border px-6 py-4 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <User size={16} style={{ color: "var(--primary)" }} />
          <h1 className="text-base font-bold text-foreground">Meu Perfil</h1>
        </div>
        <p className="text-xs text-muted-foreground">
          Configurações da conta, informações institucionais e segurança
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-7xl mx-auto px-6 py-6 space-y-6">
          <ProfileHeader profile={profile} />

          <div
            className="grid gap-5"
            style={{ gridTemplateColumns: "minmax(0,3fr) minmax(0,2fr)" }}
          >
            <ProfileInstitutional profile={profile} />

            <div className="flex flex-col gap-5">
              <ProfilePassword />

              <Card title="Gerenciamento de Sessão" icon={LogOut}>
                <div className="space-y-4">
                  <div className="px-4 py-3.5 rounded-xl border" style={{ borderColor: "#fee2e2", background: "#fff8f8" }}>
                    <p className="text-xs font-semibold text-gray-700 mb-1">Sessão ativa</p>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Sair encerrará sua sessão e redirecionará para a tela de login. Trabalho não salvo será perdido.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold border-2 transition-all hover:bg-red-50 text-red-600 border-red-600"
                  >
                    <LogOut size={14} />
                    Sair da Conta
                  </button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}