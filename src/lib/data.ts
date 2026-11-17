import "server-only";
import { cache } from "react";
import { demoChampionship, demoList } from "./demo";
import { hasSupabase } from "./env";
import { parsePublic, type PublicView } from "./public";
import { createAnonClient } from "./supabase/anon";
import { createClient } from "./supabase/server";
import { getSessionUser } from "./supabase/user";
import type { ChampionshipSummary, ChampionshipView, MatchView } from "./types";

export const isDemo = !hasSupabase;

export async function listChampionships(): Promise<ChampionshipSummary[]> {
  if (isDemo) return demoList;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("championships")
    .select("slug, name, status, team_size, cover_color")
    .neq("status", "excluido")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((c) => ({ slug: c.slug, name: c.name, status: c.status, teamSize: c.team_size, coverColor: c.cover_color }));
}

/**
 * Uma única consulta traz campeonato, jogadores e partidas (cada ida ao Supabase custa ~0,5 s daqui).
 * `cache` evita repetir quando generateMetadata e a página pedem o mesmo campeonato.
 */
export const getChampionship = cache(async (slug: string): Promise<ChampionshipView | null> => {
  if (isDemo) {
    if (slug !== demoChampionship.slug) return null;
    return { ...demoChampionship, matches: [...demoChampionship.matches].sort((a, b) => b.number - a.number) };
  }
  const supabase = await createClient();
  const { data: c, error } = await supabase
    .from("championships")
    .select(
      "id, slug, name, team_size, target_points, points_per_win, relegation_count, play_days, starts_on, ends_on, share_token, status, cover_color, players(id, name, active), matches(id, number, status, score_us, score_them, winner, played_at, match_players(player_id, side))",
    )
    .eq("slug", slug)
    .neq("status", "excluido")
    .eq("players.active", true)
    .neq("matches.status", "cancelada")
    .order("name", { referencedTable: "players" })
    .order("number", { ascending: false, referencedTable: "matches" })
    .maybeSingle();
  if (error) throw error;
  if (!c) return null;

  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    teamSize: c.team_size,
    targetPoints: c.target_points,
    pointsPerWin: c.points_per_win,
    relegationCount: c.relegation_count,
    playDays: c.play_days,
    startsOn: c.starts_on,
    endsOn: c.ends_on,
    shareToken: c.share_token,
    coverColor: c.cover_color,
    status: c.status === "encerrado" ? "encerrado" : "ativo",
    players: (c.players ?? []).map((p: { id: string; name: string }) => ({ id: p.id, name: p.name })),
    matches: (c.matches ?? []).map(
      (m: { id: string; number: number; status: MatchView["status"]; score_us: number; score_them: number; winner: MatchView["winner"]; played_at: string; match_players: { player_id: string; side: string }[] }): MatchView => ({
        id: m.id,
        number: m.number,
        status: m.status,
        scoreUs: m.score_us,
        scoreThem: m.score_them,
        winner: m.winner,
        playedAt: m.played_at,
        us: m.match_players.filter((x) => x.side === "us").map((x) => x.player_id),
        them: m.match_players.filter((x) => x.side === "them").map((x) => x.player_id),
      }),
    ),
  };
});

/** Link público: sem sessão, só pela função security definer `public_championship(token)`. */
export async function getPublicChampionship(token: string): Promise<PublicView | null> {
  if (isDemo) {
    if (token !== demoChampionship.shareToken) return null;
    const d = demoChampionship;
    return { name: d.name, startsOn: d.startsOn, endsOn: d.endsOn, coverColor: d.coverColor, status: d.status, teamSize: d.teamSize, targetPoints: d.targetPoints, pointsPerWin: d.pointsPerWin, relegationCount: d.relegationCount, players: d.players, matches: [...d.matches].sort((a, b) => b.number - a.number) };
  }
  const { data, error } = await createAnonClient().rpc("public_championship", { p_token: token });
  if (error) throw error;
  return parsePublic(data);
}

export async function getCurrentUser(): Promise<{ name: string } | null> {
  if (isDemo) return { name: "Organizador" };
  const user = await getSessionUser(await createClient());
  if (!user) return null;
  // O nome vem do metadado gravado no cadastro (também copiado para profiles), sem consultar o banco.
  return { name: user.name || user.email?.split("@")[0] || "Organizador" };
}

export interface ChampionshipSettings {
  id: string;
  slug: string;
  name: string;
  teamSize: number;
  pointsPerWin: number;
  relegationCount: number;
  playDays: number[];
  startsOn: string | null;
  endsOn: string | null;
  matchCount: number;
  shareToken: string;
  coverColor: string | null;
  status: "ativo" | "encerrado";
  players: { id: string; name: string; active: boolean }[];
}

/** Visão para a tela de configurações: inclui jogadores inativos e a contagem de partidas. */
export async function getChampionshipSettings(slug: string): Promise<ChampionshipSettings | null> {
  if (isDemo) {
    if (slug !== demoChampionship.slug) return null;
    const d = demoChampionship;
    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      teamSize: d.teamSize,
      pointsPerWin: d.pointsPerWin,
      relegationCount: d.relegationCount,
      playDays: d.playDays,
      startsOn: d.startsOn,
      endsOn: d.endsOn,
      matchCount: d.matches.length,
      shareToken: d.shareToken,
      coverColor: d.coverColor,
      status: d.status,
      players: d.players.map((p) => ({ ...p, active: true })),
    };
  }
  const supabase = await createClient();
  const { data: c, error } = await supabase
    .from("championships")
    .select("id, slug, name, team_size, points_per_win, relegation_count, play_days, starts_on, ends_on, share_token, status, cover_color, players(id, name, active), matches(id)")
    .eq("slug", slug)
    .neq("status", "excluido")
    .neq("matches.status", "cancelada")
    .order("name", { referencedTable: "players" })
    .maybeSingle();
  if (error) throw error;
  if (!c) return null;
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    teamSize: c.team_size,
    pointsPerWin: c.points_per_win,
    relegationCount: c.relegation_count,
    playDays: c.play_days,
    startsOn: c.starts_on,
    endsOn: c.ends_on,
    matchCount: (c.matches ?? []).length,
    shareToken: c.share_token,
    coverColor: c.cover_color,
    status: c.status === "encerrado" ? "encerrado" : "ativo",
    players: (c.players ?? []).map((p: { id: string; name: string; active: boolean }) => ({ id: p.id, name: p.name, active: p.active })),
  };
}
