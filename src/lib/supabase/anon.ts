import { createClient } from "@supabase/supabase-js";
import { env, hasSupabase } from "@/lib/env";

/** Cliente anônimo, sem sessão nem cookies: só chama funções públicas (link público) e escuta canais. */
export function createAnonClient() {
  if (!hasSupabase) throw new Error("Supabase não configurado: preencha .env.local");
  return createClient(env.supabaseUrl!, env.supabaseAnonKey!, { auth: { persistSession: false, autoRefreshToken: false } });
}
