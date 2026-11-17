"use server";

import { revalidatePath } from "next/cache";
import { getChampionship, isDemo } from "@/lib/data";
import { playedAtFromDate, validateFinishedScore, validateTeams } from "@/lib/domain/match";
import { createClient } from "@/lib/supabase/server";

/** Em sucesso devolve `ok` (vira toast) e `redirectTo`: quem navega é o formulário, para o toast sobreviver à troca de página. */
export type NewMatchState = { error?: string; ok?: string; redirectTo?: string } | undefined;

function message(err: { message: string }) {
  const msg = err.message;
  if (msg.includes("forbidden")) return "Só o organizador do campeonato pode registrar partidas.";
  if (msg.includes("invalid_teams")) return "Times inválidos. Confira os jogadores escolhidos.";
  if (msg.includes("invalid_score")) return "Placar inválido. Um time precisa ter exatamente 12.";
  return "Não foi possível registrar a partida. Tente novamente.";
}

export async function registerMatch(slug: string, _: NewMatchState, form: FormData): Promise<NewMatchState> {
  const c = await getChampionship(slug);
  if (!c) return { error: "Campeonato não encontrado." };
  if (c.status === "encerrado") return { error: "Campeonato encerrado: reabra nas configurações para registrar partidas." };

  const mode = form.get("mode") === "ja_jogada" ? "ja_jogada" : "ao_vivo";
  const us = form.getAll("us").map(String);
  const them = form.getAll("them").map(String);

  const teamsError = validateTeams(us, them, c.teamSize, c.players.map((p) => p.id));
  if (teamsError) return { error: teamsError };

  let scoreUs = 0;
  let scoreThem = 0;
  let playedAt: string | null = null;
  if (mode === "ja_jogada") {
    scoreUs = Number(form.get("scoreUs"));
    scoreThem = Number(form.get("scoreThem"));
    const scoreError = validateFinishedScore(scoreUs, scoreThem, c.targetPoints);
    if (scoreError) return { error: scoreError };
    playedAt = playedAtFromDate(String(form.get("playedAt") ?? ""));
    if (!playedAt) return { error: "Informe a data em que a partida foi jogada." };
    if (new Date(playedAt).getTime() > Date.now() + 24 * 3600 * 1000) return { error: "A data não pode estar no futuro." };
  }

  if (isDemo) {
    return { error: "Modo demonstração: a partida é válida, mas só é salva depois de configurar o Supabase (.env.local)." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("register_match", {
      p_championship: c.id,
      p_mode: mode,
      p_us: us,
      p_them: them,
      p_score_us: scoreUs,
      p_score_them: scoreThem,
      ...(playedAt ? { p_played_at: playedAt } : {}),
    })
    .single();
  if (error) {
    console.error("[registerMatch] falhou:", error.code, error.message);
    return { error: message(error) };
  }

  revalidatePath(`/campeonato/${slug}`);
  const match = data as { id: string };
  return mode === "ao_vivo"
    ? { ok: "Partida iniciada. Boa sorte!", redirectTo: `/campeonato/${slug}/partidas/${match.id}` }
    : { ok: "Partida registrada no ranking.", redirectTo: `/campeonato/${slug}?aba=partidas` };
}
