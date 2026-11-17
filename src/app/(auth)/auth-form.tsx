"use client";

import Link from "next/link";
import { useActionState } from "react";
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
  return (
    <form action={formAction} className="flex flex-col gap-5">
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-2 text-sm font-medium">
          {f.label}
          <input
            name={f.name}
            type={f.type}
            placeholder={f.placeholder}
            autoComplete={f.autoComplete}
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
