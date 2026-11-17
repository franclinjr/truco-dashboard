"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemo } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string } | undefined;

const SignIn = z.object({
  email: z.email("E-mail inválido."),
  password: z.string().min(8, "A senha tem pelo menos 8 caracteres."),
});

const SignUp = SignIn.extend({
  name: z.string().trim().min(2, "Digite seu nome."),
});

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = SignIn.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!isDemo) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) return { error: "E-mail ou senha incorretos." };
  }
  redirect("/campeonatos");
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = SignUp.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!isDemo) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { data: { name: parsed.data.name } },
    });
    if (error) return { error: error.message };
  }
  redirect("/campeonatos");
}

export async function signOut() {
  if (!isDemo) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/entrar");
}
