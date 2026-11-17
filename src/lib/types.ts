import type { MatchStatus, Side } from "./domain/score";

export interface PlayerView {
  id: string;
  name: string;
}

export interface MatchView {
  id: string;
  number: number;
  status: MatchStatus;
  scoreUs: number;
  scoreThem: number;
  winner: Side | null;
  playedAt: string;
  us: string[];
  them: string[];
}

export interface ChampionshipView {
  id: string;
  slug: string;
  name: string;
  teamSize: number;
  targetPoints: number;
  pointsPerWin: number;
  relegationCount: number;
  playDays: number[];
  startsOn: string | null; // AAAA-MM-DD
  endsOn: string | null;
  shareToken: string;
  coverColor: string | null; // escolha do organizador; null = padrão pelo slug
  status: "ativo" | "encerrado"; // encerrado: continua visível, mas não aceita novas partidas
  players: PlayerView[];
  matches: MatchView[]; // mais recente primeiro
}

export interface ChampionshipSummary {
  slug: string;
  name: string;
  status: "ativo" | "encerrado";
  teamSize: number;
  coverColor: string | null;
}
