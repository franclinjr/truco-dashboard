/**
 * Histórico do campeonato partida a partida: posição e pontos de cada jogador depois de cada partida
 * encerrada, e o resultado (V/D) de cada um em cada partida. Reaproveita `computeStandings`, então
 * as regras de pontos e desempate são exatamente as do ranking.
 */

import { computeStandings, type FinishedMatch, type PlayerRef } from "./standings";

export interface PlayerHistory {
  playerId: string;
  name: string;
  /** Lugar na tabela (1 = topo) depois de cada partida, na ordem em que foram jogadas. Empatados ficam em lugares seguidos. */
  positions: number[];
  /** Pontos acumulados depois de cada partida. */
  points: number[];
  /** Resultado em cada partida; null quando o jogador não jogou aquela. */
  results: ("V" | "D" | null)[];
}

export interface History {
  /** Partidas em ordem cronológica. */
  matches: { id: string; playedAt: string }[];
  /** Jogadores na ordem do ranking atual (líder primeiro). */
  players: PlayerHistory[];
}

export function computeHistory(
  players: PlayerRef[],
  matches: FinishedMatch[],
  opts: { pointsPerWin?: number; relegationCount?: number } = {},
): History {
  const ordered = [...matches].sort((a, b) => a.playedAt.localeCompare(b.playedAt));
  const byId = new Map<string, PlayerHistory>(
    players.map((p) => [p.id, { playerId: p.id, name: p.name, positions: [], points: [], results: [] }]),
  );

  ordered.forEach((m, i) => {
    for (const s of computeStandings(players, ordered.slice(0, i + 1), opts)) {
      const h = byId.get(s.playerId)!;
      h.positions.push(s.order); // ordem única de exibição: empatados não podem ocupar a mesma linha do gráfico
      h.points.push(s.points);
    }
    const winners = m.winner === "us" ? m.us : m.them;
    const losers = m.winner === "us" ? m.them : m.us;
    for (const h of byId.values()) {
      h.results.push(winners.includes(h.playerId) ? "V" : losers.includes(h.playerId) ? "D" : null);
    }
  });

  const final = [...byId.values()];
  // Ordem do ranking atual; sem partidas, a ordem original dos jogadores.
  if (ordered.length) final.sort((a, b) => a.positions.at(-1)! - b.positions.at(-1)!);
  return { matches: ordered.map((m) => ({ id: m.id, playedAt: m.playedAt })), players: final };
}
