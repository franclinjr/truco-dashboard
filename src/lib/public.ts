import { z } from "zod";
import type { MatchView, PlayerView } from "./types";

/** Visão só leitura do campeonato para quem abre o link público (sem slug, sem token). */
export interface PublicView {
  name: string;
  teamSize: number;
  targetPoints: number;
  pointsPerWin: number;
  relegationCount: number;
  startsOn: string | null; // AAAA-MM-DD
  endsOn: string | null;
  coverColor: string | null;
  status: "ativo" | "encerrado";
  players: PlayerView[];
  matches: MatchView[]; // mais recente primeiro
}

const Raw = z.object({
  championship: z.object({
    name: z.string(),
    team_size: z.number(),
    target_points: z.number(),
    points_per_win: z.number(),
    relegation_count: z.number(),
    starts_on: z.string().nullish(),
    ends_on: z.string().nullish(),
    cover_color: z.string().nullish(),
    status: z.string().nullish(),
  }),
  players: z.array(z.object({ id: z.string(), name: z.string() })),
  matches: z.array(
    z.object({
      id: z.string(),
      number: z.number(),
      status: z.enum(["em_andamento", "encerrada", "cancelada"]),
      score_us: z.number(),
      score_them: z.number(),
      winner: z.enum(["us", "them"]).nullable(),
      played_at: z.string(),
      us: z.array(z.string()),
      them: z.array(z.string()),
    }),
  ),
});

/** Converte o JSON de `public_championship(token)`; null quando o token não existe (ou foi revogado). */
export function parsePublic(json: unknown): PublicView | null {
  if (json == null) return null;
  const r = Raw.safeParse(json);
  if (!r.success) return null;
  const { championship: c, players, matches } = r.data;
  return {
    name: c.name,
    teamSize: c.team_size,
    targetPoints: c.target_points,
    pointsPerWin: c.points_per_win,
    relegationCount: c.relegation_count,
    startsOn: c.starts_on ?? null,
    endsOn: c.ends_on ?? null,
    coverColor: c.cover_color ?? null,
    status: c.status === "encerrado" ? "encerrado" : "ativo",
    players,
    matches: matches.map((m) => ({
      id: m.id,
      number: m.number,
      status: m.status,
      scoreUs: m.score_us,
      scoreThem: m.score_them,
      winner: m.winner,
      playedAt: m.played_at,
      us: m.us,
      them: m.them,
    })),
  };
}
