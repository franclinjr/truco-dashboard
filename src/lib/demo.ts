/**
 * Dados de exemplo do protótipo. Usados quando o Supabase ainda não está configurado
 * (modo demonstração), para ver e testar as telas sem banco.
 */
import type { ChampionshipView, MatchView } from "./types";

const P = ["ana", "bruno", "caio", "duda", "edu", "fe"] as const;
const names: Record<string, string> = { ana: "Ana", bruno: "Bruno", caio: "Caio", duda: "Duda", edu: "Edu", fe: "Fê" };

const P1: [string[], string[]] = [["ana", "bruno", "caio"], ["duda", "edu", "fe"]];
const P2: [string[], string[]] = [["ana", "duda", "edu"], ["bruno", "caio", "fe"]];
const P3: [string[], string[]] = [["ana", "caio", "fe"], ["bruno", "duda", "edu"]];

const rows: [string, [string[], string[]], number, number][] = [
  ["2026-09-15", P1, 12, 7], ["2026-09-17", P1, 10, 12], ["2026-09-22", P1, 12, 4], ["2026-09-24", P1, 12, 11], ["2026-09-29", P1, 9, 12],
  ["2026-10-06", P2, 12, 6], ["2026-10-08", P2, 12, 9], ["2026-10-13", P2, 11, 12], ["2026-10-15", P2, 12, 3], ["2026-10-20", P2, 8, 12],
  ["2026-10-22", P2, 10, 12], ["2026-10-27", P2, 5, 12], ["2026-10-29", P2, 12, 7],
  ["2026-11-03", P3, 6, 12], ["2026-11-05", P3, 12, 11], ["2026-11-10", P3, 9, 12], ["2026-11-12", P3, 4, 12],
];

const matches: MatchView[] = rows.map(([d, [us, them], su, st], i) => ({
  id: `demo-${i + 1}`,
  number: i + 1,
  status: "encerrada",
  scoreUs: su,
  scoreThem: st,
  winner: su > st ? "us" : "them",
  playedAt: `${d}T15:30:00.000Z`,
  us,
  them,
}));

// Partida em andamento para testar o placar ao vivo.
matches.push({
  id: "demo-18",
  number: 18,
  status: "em_andamento",
  scoreUs: 0,
  scoreThem: 0,
  winner: null,
  playedAt: "2026-11-17T15:30:00.000Z",
  us: P3[0],
  them: P3[1],
});

export const demoChampionship: ChampionshipView = {
  id: "demo",
  slug: "truco-da-firma-2026",
  name: "Truco da Firma 2026",
  teamSize: 3,
  targetPoints: 12,
  pointsPerWin: 1,
  relegationCount: 3,
  playDays: [2, 4],
  startsOn: "2026-02-03",
  endsOn: "2026-12-17",
  shareToken: "demo",
  coverColor: null,
  status: "ativo",
  players: P.map((id) => ({ id, name: names[id] })),
  matches,
};

export const demoList = [
  { slug: demoChampionship.slug, name: demoChampionship.name, status: "ativo" as const, teamSize: 3, coverColor: null },
];
