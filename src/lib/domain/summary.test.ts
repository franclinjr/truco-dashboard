import { describe, expect, it } from "vitest";
import { computeStandings, type FinishedMatch } from "./standings";
import { allTied, leaderCard, relegatedCard } from "./summary";

const players = ["Ana", "Bruno", "Caio", "Duda", "Edu", "Fê", "Gui", "Hugo"].map((name) => ({ id: name.toLowerCase(), name }));
const six = players.slice(0, 6);

const m = (id: string, day: string, us: string[], them: string[], winner: "us" | "them"): FinishedMatch => ({
  id,
  playedAt: `2026-11-${day}T12:30:00Z`,
  us,
  them,
  winner,
});

describe("leaderCard e relegatedCard", () => {
  it("sem nenhuma partida, os dois dizem 'Sem partidas'", () => {
    const rows = computeStandings(six, []);
    expect(leaderCard(rows)).toEqual({ value: "—", sub: "Sem partidas" });
    expect(relegatedCard(rows)).toEqual({ value: "—", sub: "Sem partidas" });
  });

  it("com partidas, mostra o líder e a zona de rebaixamento com a pontuação", () => {
    const rows = computeStandings(six, [m("1", "03", ["ana", "caio", "fê"], ["bruno", "duda", "edu"], "us"), m("2", "05", ["ana", "caio", "fê"], ["bruno", "duda", "edu"], "us")]);
    expect(leaderCard(rows)).toEqual({ value: "Ana, Caio e Fê", sub: "Empatados · 2 pontos · 100%" });
    const r = relegatedCard(rows);
    expect(r.value).toBe("Bruno, Duda e Edu");
    expect(r.sub).toBe("Zona de rebaixamento · último com 0 pontos");
  });

  it("empate de mais de 3 jogadores no topo vira 'Empate'", () => {
    // 4 contra 4: os 4 vencedores ficam empatados na frente, os 4 perdedores empatados atrás.
    const rows = computeStandings(players, [m("1", "03", ["ana", "bruno", "caio", "duda"], ["edu", "fê", "gui", "hugo"], "us")], { relegationCount: 3 });
    expect(leaderCard(rows)).toEqual({ value: "Empate", sub: "4 jogadores · 1 ponto · 100%" });
    expect(relegatedCard(rows)).toEqual({ value: "Empate", sub: "4 jogadores · 0 pontos · 0%" });
  });

  it("empate de até 3 jogadores mostra todos os nomes", () => {
    const rows = computeStandings(six, [m("1", "03", ["ana", "caio", "fê"], ["bruno", "duda", "edu"], "us")]);
    expect(leaderCard(rows).value).toBe("Ana, Caio e Fê");
    expect(relegatedCard(rows).value).toBe("Bruno, Duda e Edu");
  });

  it("sem zona de rebaixamento configurada, diz isso", () => {
    const rows = computeStandings(six, [m("1", "03", ["ana", "caio", "fê"], ["bruno", "duda", "edu"], "us")], { relegationCount: 0 });
    expect(relegatedCard(rows)).toEqual({ value: "—", sub: "Sem zona de rebaixamento" });
  });
});

describe("todos empatados", () => {
  it("os dois destaques dizem que todos estão empatados, sem zona de rebaixamento", () => {
    const rows = computeStandings(
      six,
      [m("1", "03", ["ana", "caio", "fê"], ["bruno", "duda", "edu"], "us"), m("2", "05", ["ana", "caio", "fê"], ["bruno", "duda", "edu"], "them")],
      { relegationCount: 3 },
    );
    expect(allTied(rows)).toBe(true);
    expect(leaderCard(rows)).toEqual({ value: "Todos empatados", sub: "6 jogadores · 1 ponto · 50%" });
    expect(relegatedCard(rows)).toEqual({ value: "Todos empatados", sub: "Ninguém na zona de rebaixamento" });
  });

  it("sem partidas não é empate geral: é 'Sem partidas'", () => {
    expect(allTied(computeStandings(six, []))).toBe(false);
  });
});
