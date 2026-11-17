import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Conexão direta ao Postgres (pooler do Supabase, modo transaction, porta 6543).
 * Use apenas em código de servidor e para leituras/tarefas administrativas (cron, seeds).
 * Escritas do app passam pelo cliente do Supabase com a sessão do usuário,
 * para que RLS e as funções `add_point` / `set_score` validem o admin.
 */
const url = process.env.DATABASE_URL;

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

export const db = url
  ? drizzle(globalForDb.pg ?? (globalForDb.pg = postgres(url, { prepare: false, max: 1 })), { schema })
  : null;
