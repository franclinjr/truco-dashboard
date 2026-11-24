"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isDemo } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type ServerScore = { us: number; them: number; status: string; winner: "us" | "them" | null };
type Result = { ok: true; score: ServerScore } | { ok: false; error: string };

const SetScore = z.object({ matchId: z.uuid(), us: z.int().min(0), them: z.int().min(0), slug: z.string() });

function toScore(m: { score_us: number; score_them: number; status: string; winner: "us" | "them" | null }): ServerScore {
  return { us: m.score_us, them: m.score_them, status: m.status, winner: m.winner };
}

function message(err: { message: string }) {
  const msg = err.message;
  if (msg.includes("match_closed")) return "A partida já foi encerrada.";
  if (msg.includes("both_at_target")) return "Só um time pode ter 12 ou mais.";
  // O banco ainda com a regra antiga (0–12): falta aplicar a migração 20261124000000_score_over_target.sql.
  if (msg.includes("out_of_range")) return "O banco ainda não aceita placar acima de 12. Aplique a migração 20261124000000_score_over_target.sql no Supabase.";
  if (msg.includes("forbidden")) return "Só o organizador do campeonato pode marcar pontos.";
  return "Não deu para salvar. Tente de novo.";
}

/** Editar placar: pode fechar (alguém com 12) ou reabrir a partida. */
export async function setScoreAction(input: z.input<typeof SetScore>): Promise<Result> {
  if (isDemo) return { ok: false, error: "demo" };
  const p = SetScore.parse(input);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_score", { p_match: p.matchId, p_us: p.us, p_them: p.them }).single();
  if (error) {
    console.error("[setScore] falhou:", error.code, error.message);
    return { ok: false, error: message(error) };
  }
  revalidatePath(`/campeonato/${p.slug}`);
  return { ok: true, score: toScore(data as never) };
}

const Cancel = z.object({ matchId: z.uuid(), slug: z.string() });

/** Cancela uma partida em andamento: sai da lista e do ranking. Partida encerrada não cancela (edite o placar). */
export async function cancelMatchAction(input: z.input<typeof Cancel>): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isDemo) return { ok: false, error: "demo" };
  const p = Cancel.parse(input);
  const supabase = await createClient();
  // A RLS já limita a quem é admin do campeonato; o filtro de status garante que só cancela partida em andamento.
  const { data, error } = await supabase
    .from("matches")
    .update({ status: "cancelada" })
    .eq("id", p.matchId)
    .eq("status", "em_andamento")
    .select("id");
  if (error) {
    console.error("[cancelMatch] falhou:", error.code, error.message);
    return { ok: false, error: "Não foi possível cancelar a partida. Tente novamente." };
  }
  if (!data?.length) return { ok: false, error: "A partida não está mais em andamento." };
  revalidatePath(`/campeonato/${p.slug}`);
  return { ok: true };
}
