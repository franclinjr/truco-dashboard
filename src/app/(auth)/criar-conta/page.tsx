import type { Metadata } from "next";
import { signUp } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Criar conta" };

export default function CriarContaPage() {
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-normal tracking-tight">Criar conta</h1>
        <p className="text-mute">Para quem organiza. Os jogadores não precisam de conta: você registra tudo.</p>
      </div>
      <AuthForm
        action={signUp}
        submit="Criar conta"
        fields={[
          { name: "name", label: "Nome", type: "text", placeholder: "Seu nome", autoComplete: "name" },
          { name: "email", label: "E-mail", type: "email", placeholder: "voce@empresa.com", autoComplete: "email" },
          { name: "password", label: "Senha", type: "password", placeholder: "Mínimo 8 caracteres", autoComplete: "new-password" },
        ]}
        footer={{ text: "Já tem conta?", href: "/entrar", link: "Entrar" }}
      />
    </div>
  );
}
