export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
};

/**
 * Sem Supabase configurado o app roda em modo demonstração, com os dados de exemplo
 * do protótipo (src/lib/demo.ts). Útil para ver as telas antes de criar o projeto no Supabase.
 */
export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseAnonKey);
