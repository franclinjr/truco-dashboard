/**
 * Ranking do campeonato. Cada vitória vale `pointsPerWin` para cada jogador do lado vencedor.
 * Critérios: pontos e, depois, aproveitamento. Não há mais nenhum critério de desempate: quem empata nos dois
 * divide a mesma posição (1º, 1º, 3º...). O nome só define a ordem em que os empatados são mostrados.
 * Zona de rebaixamento: os `relegationCount` últimos; empate na fronteira entra na zona.
 * Exceções: quem está em 1º (líder ou co-líder) nunca é rebaixado; antes da primeira partida e quando
 * todos estão empatados, ninguém é rebaixado (ninguém ficou para trás).
 */

import type { Side } from "./score";

export interface PlayerRef {
  id: string;
  name: string;
}

export interface FinishedMatch {
  id: string;
  playedAt: string; // ISO
  us: string[]; // player ids
  them: string[];
  winner: Side;
}

export interface Standing {
  playerId: string;
  name: string;
  points: number;
  wins: number;
  losses: number;
  games: number;
  winPct: number; // 0..100, inteiro
  last5: ("V" | "D")[]; // mais antiga → mais recente
  position: number; // 1-based; empatados dividem a mesma posição
  order: number; // 1-based, único: ordem de exibição (pontos, aproveitamento, nome); usado nos gráficos
  tied: boolean; // divide a posição com outro jogador
  relegated: boolean;
  leader: boolean; // em 1º lugar, sozinho ou empatado (menos quando todos estão empatados)
}

export function computeStandings(
  players: PlayerRef[],
  matches: FinishedMatch[],
  opts: { pointsPerWin?: number; relegationCount?: number } = {},
): Standing[] {
  const pointsPerWin = opts.pointsPerWin ?? 1;
  const relegationCount = Math.max(0, opts.relegationCount ?? 3);

  const acc = new Map<string, { wins: number; losses: number; form: ("V" | "D")[] }>();
  for (const p of players) acc.set(p.id, { wins: 0, losses: 0, form: [] });

  const ordered = [...matches].sort((a, b) => a.playedAt.localeCompare(b.playedAt));
  for (const m of ordered) {
    const winners = m.winner === "us" ? m.us : m.them;
    const losers = m.winner === "us" ? m.them : m.us;
    for (const id of winners) {
      const a = acc.get(id);
      if (a) {
        a.wins++;
        a.form.push("V");
      }
    }
    for (const id of losers) {
      const a = acc.get(id);
      if (a) {
        a.losses++;
        a.form.push("D");
      }
    }
  }

  const rows = players.map((p) => {
    const a = acc.get(p.id)!;
    const games = a.wins + a.losses;
    return {
      playerId: p.id,
      name: p.name,
      points: a.wins * pointsPerWin,
      wins: a.wins,
      losses: a.losses,
      games,
      winPct: games ? Math.round((a.wins / games) * 100) : 0,
      exactPct: games ? a.wins / games : 0,
      last5: a.form.slice(-5),
    };
  });

  rows.sort(
    (x, y) =>
      y.points - x.points || y.exactPct - x.exactPct || x.name.localeCompare(y.name, "pt-BR"),
  );

  // Fronteira da zona: quem empata (pontos e aproveitamento) com o primeiro da zona também entra.
  const n = rows.length;
  const cut = Math.max(0, n - relegationCount);
  const border = relegationCount > 0 && n > 0 ? rows[Math.min(cut, n - 1)] : undefined;

  const anyGame = rows.some((r) => r.games > 0);
  const same = (a: { points: number; exactPct: number }, b: { points: number; exactPct: number }) =>
    a.points === b.points && a.exactPct === b.exactPct;
  const allTied = anyGame && rows.length > 1 && rows.every((r) => same(r, rows[0]));

  return rows.map(({ exactPct, ...r }, i) => {
    const me = { points: r.points, exactPct };
    // Posição de competição: 1 + quantos estão estritamente à frente (empatados dividem a posição).
    const position = rows.findIndex((x) => same(x, me)) + 1;
    const tiedWithBorder = border !== undefined && same(me, border);
    return {
      ...r,
      position,
      order: i + 1,
      tied: rows.filter((x) => same(x, me)).length > 1,
      leader: !allTied && position === 1 && r.games > 0,
      // position !== 1: quem está em 1º fica fora da zona mesmo empatado na fronteira.
      relegated: anyGame && !allTied && relegationCount > 0 && position !== 1 && (i >= cut || tiedWithBorder),
    };
  });
}
