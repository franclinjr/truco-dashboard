/**
 * Textos dos destaques do ranking (Líder e Últimos colocados), para a página mostrar o mesmo comportamento nos dois:
 * - sem partida encerrada: "—" e "Sem partidas";
 * - empate de mais de 3 jogadores na ponta: "Empate" e quantos estão empatados, em vez de uma lista enorme de nomes.
 */

import type { Standing } from "./standings";

export interface SummaryCard {
  value: string;
  sub: string;
}

/** Acima disso, o empate vira "Empate" em vez de listar os nomes. */
export const TIE_NAMES_LIMIT = 3;

const joinNames = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`);
const pts = (n: number) => `${n} ${n === 1 ? "ponto" : "pontos"}`;
const hasGames = (rows: Standing[]) => rows.some((r) => r.games > 0);
const tiedWith = (rows: Standing[], ref: Standing) => rows.filter((r) => r.points === ref.points && r.winPct === ref.winPct);
/** Todos com os mesmos pontos e aproveitamento (e já houve partida). */
export const allTied = (rows: Standing[]) => hasGames(rows) && rows.length > 1 && rows.every((r) => r.position === 1);

const ALL_TIED = (rows: Standing[]) => `${rows.length} jogadores · ${pts(rows[0].points)} · ${rows[0].winPct}%`;

const NO_MATCHES: SummaryCard = { value: "—", sub: "Sem partidas" };

export function leaderCard(rows: Standing[]): SummaryCard {
  if (!hasGames(rows)) return NO_MATCHES;
  if (allTied(rows)) return { value: "Todos empatados", sub: ALL_TIED(rows) };
  const top = rows[0];
  const tied = tiedWith(rows, top);
  if (tied.length > TIE_NAMES_LIMIT) return { value: "Empate", sub: `${tied.length} jogadores · ${pts(top.points)} · ${top.winPct}%` };
  if (tied.length > 1) return { value: joinNames(tied.map((r) => r.name)), sub: `Empatados · ${pts(top.points)} · ${top.winPct}%` };
  return { value: top.name, sub: `${pts(top.points)} · ${top.winPct}%` };
}

export function relegatedCard(rows: Standing[]): SummaryCard {
  if (!hasGames(rows)) return NO_MATCHES;
  if (allTied(rows)) return { value: "Todos empatados", sub: "Ninguém na zona de rebaixamento" };
  const relegated = rows.filter((r) => r.relegated);
  if (!relegated.length) return { value: "—", sub: "Sem zona de rebaixamento" };
  const worst = rows[rows.length - 1];
  const tied = tiedWith(rows, worst);
  if (tied.length > TIE_NAMES_LIMIT) return { value: "Empate", sub: `${tied.length} jogadores · ${pts(worst.points)} · ${worst.winPct}%` };
  return { value: joinNames(relegated.map((r) => r.name)), sub: `Zona de rebaixamento · último com ${pts(worst.points)}` };
}
