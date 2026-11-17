import { describe, expect, it } from "vitest";
import { computeHistory } from "./history";
import { computeStandings, type FinishedMatch } from "./standings";

const players = ["Ana", "Bruno", "Caio", "Duda", "Edu", "Fê"].map((name) => ({ id: name.toLowerCase(), name }));
const A = ["ana", "caio", "fê"];
const B = ["bruno", "duda", "edu"];
const m = (id: string, day: string, us: string[], them: string[], winner: "us" | "them"): FinishedMatch => ({
  id,
  playedAt: `2026-11-${day}T12:30:00Z`,
  us,
  them,
  winner,
});
const jogos = [m("1", "03", A, B, "them"), m("2", "05", A, B, "us"), m("3", "10", A, B, "us")];

describe("computeHistory", () => {
  it("guarda uma posição, uma pontuação e um resultado por partida, para cada jogador", () => {
    const h = computeHistory(players, jogos);
    expect(h.matches.map((x) => x.id)).toEqual(["1", "2", "3"]);
    for (const p of h.players) {
      expect(p.positions).toHaveLength(3);
      expect(p.points).toHaveLength(3);
      expect(p.results).toHaveLength(3);
    }
  });

  it("a última posição e os pontos batem com o ranking final", () => {
    const h = computeHistory(players, jogos);
    for (const s of computeStandings(players, jogos)) {
      const p = h.players.find((x) => x.playerId === s.playerId)!;
      expect(p.positions.at(-1)).toBe(s.order);
      expect(p.points.at(-1)).toBe(s.points);
    }
  });

  it("devolve os jogadores na ordem do ranking atual", () => {
    const h = computeHistory(players, jogos);
    expect(h.players.map((p) => p.name)).toEqual(computeStandings(players, jogos).map((s) => s.name));
  });

  it("acumula pontos e marca V e D conforme o lado vencedor", () => {
    const h = computeHistory(players, jogos);
    const ana = h.players.find((p) => p.name === "Ana")!;
    expect(ana.results).toEqual(["D", "V", "V"]);
    expect(ana.points).toEqual([0, 1, 2]);
    const bruno = h.players.find((p) => p.name === "Bruno")!;
    expect(bruno.results).toEqual(["V", "D", "D"]);
    expect(bruno.points).toEqual([1, 1, 1]);
  });

  it("ordena as partidas por data, mesmo recebidas fora de ordem", () => {
    const h = computeHistory(players, [jogos[2], jogos[0], jogos[1]]);
    expect(h.matches.map((x) => x.id)).toEqual(["1", "2", "3"]);
  });

  it("marca null quando o jogador não jogou a partida", () => {
    const h = computeHistory(players, [m("1", "03", ["ana"], ["bruno"], "us")]);
    expect(h.players.find((p) => p.name === "Caio")!.results).toEqual([null]);
    expect(h.players.find((p) => p.name === "Ana")!.results).toEqual(["V"]);
  });

  it("sem partidas, devolve listas vazias na ordem original", () => {
    const h = computeHistory(players, []);
    expect(h.matches).toEqual([]);
    expect(h.players.map((p) => p.name)).toEqual(players.map((p) => p.name));
    expect(h.players[0].positions).toEqual([]);
  });
});
