import { describe, expect, it } from "vitest";
import { computeStandings, type FinishedMatch } from "./standings";

const players = ["Ana", "Bruno", "Caio", "Duda", "Edu", "Fê"].map((name) => ({
  id: name.toLowerCase(),
  name,
}));

const m = (id: string, day: string, us: string[], them: string[], winner: "us" | "them"): FinishedMatch => ({
  id,
  playedAt: `2026-11-${day}T12:30:00Z`,
  us,
  them,
  winner,
});

const A = ["ana", "caio", "fê"];
const B = ["bruno", "duda", "edu"];

describe("computeStandings", () => {
  it("dá 1 ponto por vitória a cada jogador do lado vencedor e ordena por pontos", () => {
    const rows = computeStandings(players, [m("1", "03", A, B, "them"), m("2", "05", A, B, "them"), m("3", "10", A, B, "us")]);
    expect(rows.map((r) => [r.name, r.points])).toEqual([
      ["Bruno", 2],
      ["Duda", 2],
      ["Edu", 2],
      ["Ana", 1],
      ["Caio", 1],
      ["Fê", 1],
    ]);
    expect(rows[0].leader).toBe(true);
    expect(rows[3].last5).toEqual(["D", "D", "V"]);
    expect(rows[3].winPct).toBe(33);
  });

  it("marca os 3 últimos na zona de rebaixamento", () => {
    const rows = computeStandings(players, [m("1", "03", A, B, "them")]);
    expect(rows.filter((r) => r.relegated).map((r) => r.name)).toEqual(["Ana", "Caio", "Fê"]);
  });

  it("empate na fronteira entra na zona", () => {
    // 6 jogadores, 3 rebaixados: Caio e Duda empatam (1 ponto, 100%) no 3º e 4º lugar, e a zona começa no 4º.
    // A fronteira da zona cai no meio do empate, então os dois entram: a zona passa a ter 4.
    const rows = computeStandings(
      players,
      [
        m("1", "03", ["ana", "bruno"], ["edu", "fê"], "us"),
        m("2", "04", ["ana", "bruno"], ["edu", "fê"], "us"),
        m("3", "05", ["caio", "duda"], ["edu", "fê"], "us"),
      ],
      { relegationCount: 3 },
    );
    expect(rows.map((r) => r.name)).toEqual(["Ana", "Bruno", "Caio", "Duda", "Edu", "Fê"]);
    expect(rows.filter((r) => r.relegated).map((r) => r.name)).toEqual(["Caio", "Duda", "Edu", "Fê"]);
  });

  it("quem está em 1º, mesmo empatado na fronteira, nunca é rebaixado", () => {
    // 4 jogadores, 3 rebaixados: Ana e Bruno empatam em 1 ponto e 100% e dividem o 1º lugar.
    // A fronteira da zona cai no meio do empate, mas os dois, com mais pontos que Caio e Duda, ficam fora.
    const rows = computeStandings(
      players.slice(0, 4),
      [m("1", "03", ["ana"], ["caio"], "us"), m("2", "04", ["bruno"], ["duda"], "us")],
      { relegationCount: 3 },
    );
    expect(rows.filter((r) => r.leader).map((r) => r.name)).toEqual(["Ana", "Bruno"]);
    expect(rows.filter((r) => r.relegated).map((r) => r.name)).toEqual(["Caio", "Duda"]);
  });

  it("não há desempate além do aproveitamento: empatados dividem a posição", () => {
    const rows = computeStandings(
      players.slice(0, 4),
      [m("1", "03", ["ana"], ["caio"], "us"), m("2", "04", ["bruno"], ["duda"], "us")],
    );
    expect(rows.map((r) => [r.name, r.position, r.tied])).toEqual([
      ["Ana", 1, true],
      ["Bruno", 1, true],
      ["Caio", 3, true],
      ["Duda", 3, true],
    ]);
    // A ordem de exibição continua única, para as linhas do gráfico não se sobreporem.
    expect(rows.map((r) => r.order)).toEqual([1, 2, 3, 4]);
  });

  it("todos empatados: ninguém lidera nem é rebaixado", () => {
    // Dois jogos espelhados: todos terminam com 1 vitória e 1 derrota.
    const rows = computeStandings(
      players,
      [m("1", "03", A, B, "us"), m("2", "05", A, B, "them")],
      { relegationCount: 3 },
    );
    expect(rows.every((r) => r.position === 1 && r.tied)).toBe(true);
    expect(rows.some((r) => r.leader)).toBe(false);
    expect(rows.some((r) => r.relegated)).toBe(false);
  });

  it("antes da primeira partida ninguém é rebaixado", () => {
    expect(computeStandings(players, []).some((r) => r.relegated)).toBe(false);
  });

  it("respeita pontos por vitória configuráveis", () => {
    const rows = computeStandings(players, [m("1", "03", A, B, "us")], { pointsPerWin: 3 });
    expect(rows[0].points).toBe(3);
  });

  it("ninguém é líder antes da primeira partida", () => {
    const rows = computeStandings(players, []);
    expect(rows.every((r) => !r.leader)).toBe(true);
  });
});
