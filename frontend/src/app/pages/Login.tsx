import { useState, type SetStateAction } from "react";
import { ArrowLeft } from "lucide-react";
import type { LoginProps } from "../types/auth";

// Importações com default export
import LoginBackground from "../components/Login/LoginBackground";
import LoginHeader from "../components/Login/LoginHeader";
import LoginError from "../components/Login/LoginError";
import LoginForm from "../components/Login/Forms/LoginForm";
import LoginTeste from "../components/Login/LoginTeste";

// Registro e Recuperação de Senha
import { RegisterForm } from "../components/Login/Forms/RegisterForm";
import { ForgotForm } from "../components/Login/Forms/ForgotForm";
import { StatusBanner } from "../components/ui/StatusBanner";

type Mode = "login" | "register" | "forgot";

export default function Login({ onLogin, onVoltar }: LoginProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [registeredEmail, setRegisteredEmail] = useState<string>("");

  const handleModeChange = (newMode: Mode) => {
    setErrorMessage("");
    setSuccessMessage("");
    setMode(newMode);
  };

  const handleRegisterComplete = (email: string) => {
    setRegisteredEmail(email);
    setSuccessMessage("Cadastro realizado com sucesso! Insira sua senha para acessar.");
    setErrorMessage("");
    setMode("login");
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6 relative overflow-hidden"
      style={{ background: "#f0f2f5" }}
    >
      <LoginBackground />

      <div
        className="relative z-10 w-full bg-white flex flex-col transition-all duration-200"
        style={{
          maxWidth: mode === "register" ? "540px" : "460px",
          borderRadius: "12px",
          boxShadow:
            "0 4px 6px -1px rgba(0,0,0,0.07), 0 10px 40px -4px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.05)",
        }}
      >
        <LoginHeader
          hasError={!!errorMessage}
          subtitle={
            mode === "register"
              ? "Cadastro de Novo Servidor"
              : mode === "forgot"
              ? "Recuperação de Senha"
              : undefined
          }
        />

        {/* Banner de Sucesso pós-cadastro */}
        {successMessage && mode === "login" && (
          <StatusBanner
            variant="success"
            layout="card"
            message={successMessage}
            onClose={() => setSuccessMessage("")}
            className="mx-6 mt-4"
          />
        )}

        {errorMessage && mode === "login" && (
          <LoginError message={errorMessage} />
        )}

        {mode === "login" && (
          <>
            <LoginForm
              initialEmail={registeredEmail}
              onLoginSuccess={onLogin}
              onErrorStateChange={(hasErr: any) => {
                if (!hasErr) setErrorMessage("");
              }}
              onRegister={() => handleModeChange("register")}
              onForgot={() => handleModeChange("forgot")}
              onError={(msg: SetStateAction<string>) => {
                setSuccessMessage("");
                setErrorMessage(msg);
              }}
            />
            {import.meta.env.DEV && <LoginTeste />}
          </>
        )}

        {mode === "register" && (
          <RegisterForm
            onBack={() => handleModeChange("login")}
            onComplete={handleRegisterComplete}
          />
        )}

        {mode === "forgot" && (
          <ForgotForm onBack={() => handleModeChange("login")} />
        )}
      </div>

      {onVoltar && (
        <button
          type="button"
          onClick={onVoltar}
          className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-white hover:text-gray-900 sm:left-6 sm:top-6"
        >
          <ArrowLeft size={14} />
          Página inicial
        </button>
      )}
    </div>
  );
}