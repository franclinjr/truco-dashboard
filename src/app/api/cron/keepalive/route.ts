import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

/**
 * Consulta leve agendada pela Vercel (vercel.json) para o Supabase Free
 * não pausar o projeto depois de 7 dias sem atividade no banco.
 */
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!db) return Response.json({ ok: false, reason: "DATABASE_URL ausente" }, { status: 500 });
  const [{ n }] = await db.execute<{ n: number }>(sql`select count(*)::int as n from public.championships`);
  return Response.json({ ok: true, championships: n, at: new Date().toISOString() });
}
