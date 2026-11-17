"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useActionToast } from "@/lib/use-action-toast";
import type { AuthState } from "./actions";

type Field = { name: string; label: string; type: string; placeholder: string; autoComplete: string };

export function AuthForm({
  action,
  fields,
  submit,
  footer,
}: {
  action: (state: AuthState, form: FormData) => Promise<AuthState>;
  fields: Field[];
  submit: string;
  footer: { text: string; href: string; link: string };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  useActionToast(state);
  const formRef = useRef<HTMLFormElement>(null);
  // O React 19 limpa o formulário depois de cada envio. Os campos de texto ficam controlados para o e-mail
  // (e o nome) continuarem preenchidos; a senha fica sem controle de propósito, então ela é a única que se apaga.
  const [values, setValues] = useState<Record<string, string>>({});

  // Erro no login: devolve o foco para a senha, já vazia, para digitar de novo.
  useEffect(() => {
    if (state?.error) formRef.current?.querySelector<HTMLInputElement>("input[type=password]")?.focus();
  }, [state]);
  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-2 text-sm font-medium">
          {f.label}
          <input
            name={f.name}
            type={f.type}
            placeholder={f.placeholder}
            autoComplete={f.autoComplete}
            {...(f.type === "password"
              ? {}
              : { value: values[f.name] ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((cur) => ({ ...cur, [f.name]: e.target.value })) })}
            required
            className="h-12 rounded-[10px] border border-line-strong bg-surface px-3.5 text-base font-normal placeholder:text-faint focus:border-felt focus:outline-none"
          />
        </label>
      ))}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-[10px] bg-felt px-5 text-[15px] font-medium text-white transition hover:bg-felt-dark active:scale-[0.98] disabled:opacity-60"
      >
        {pending ? "Aguarde…" : submit}
      </button>
      <p className="text-center text-[15px] text-mute">
        {footer.text}{" "}
        <Link href={footer.href} className="font-medium text-ink underline underline-offset-4">
          {footer.link}
        </Link>
      </p>
    </form>
  );
}
