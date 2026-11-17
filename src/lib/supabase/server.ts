import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env, hasSupabase } from "@/lib/env";

/** Cliente do Supabase com a sessão do usuário (Server Components, Server Actions, Route Handlers). */
export async function createClient() {
  if (!hasSupabase) throw new Error("Supabase não configurado: preencha .env.local");
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl!, env.supabaseAnonKey!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o proxy renova a sessão, pode ignorar.
        }
      },
    },
  });
}
