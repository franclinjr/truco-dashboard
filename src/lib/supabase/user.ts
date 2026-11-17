import type { SupabaseClient } from "@supabase/supabase-js";

export interface SessionUser {
  id: string;
  email?: string;
  name?: string;
}

/**
 * Quem está logado, lido do JWT da sessão e verificado localmente com a chave pública do projeto (JWKS, em cache).
 * `auth.getUser()` faz uma ida e volta ao Auth do Supabase a cada chamada (~0,5 s daqui até a região do projeto).
 * A RLS continua valendo no banco: aqui só se decide para onde redirecionar e qual `owner_id` gravar.
 */
export async function getSessionUser(supabase: SupabaseClient): Promise<SessionUser | null> {
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const meta = (claims.user_metadata ?? {}) as { name?: string };
  return { id: claims.sub, email: claims.email, name: meta.name };
}
