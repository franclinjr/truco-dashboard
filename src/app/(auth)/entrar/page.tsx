import type { Metadata } from "next";
import { signIn } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Entrar" };

export default function EntrarPage() {
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-normal tracking-tight">Entrar</h1>
        <p className="text-mute">Acesso do organizador. Jogadores veem o ranking pelo link do campeonato.</p>
      </div>
      <AuthForm
        action={signIn}
        submit="Entrar"
        fields={[
          { name: "email", label: "E-mail", type: "email", placeholder: "voce@empresa.com", autoComplete: "email" },
          { name: "password", label: "Senha", type: "password", placeholder: "••••••••", autoComplete: "current-password" },
        ]}
        footer={{ text: "Ainda não tem conta?", href: "/criar-conta", link: "Criar conta" }}
      />
    </div>
  );
}
