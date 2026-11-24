import { describe, expect, it } from "vitest";
import { playedAtFromDate, validateFinishedScore, validateTeams } from "./match";

const active = ["a", "b", "c", "d", "e", "f"];

describe("validateTeams", () => {
  it("aceita dois times completos, sem repetição e ativos", () => {
    expect(validateTeams(["a", "b", "c"], ["d", "e", "f"], 3, active)).toBeNull();
    expect(validateTeams(["a"], ["b"], 1, active)).toBeNull();
  });
  it("exige team_size jogadores em cada lado", () => {
    expect(validateTeams(["a", "b"], ["d", "e", "f"], 3, active)).toMatch(/3 jogadores/);
    expect(validateTeams([], ["b"], 1, active)).toMatch(/1 jogador /);
  });
  it("recusa jogador repetido", () => {
    expect(validateTeams(["a", "b", "c"], ["c", "e", "f"], 3, active)).toMatch(/nos dois times/);
  });
  it("recusa jogador inativo ou de fora", () => {
    expect(validateTeams(["a", "b", "x"], ["d", "e", "f"], 3, active)).toMatch(/inativo/);
  });
});

describe("validateFinishedScore", () => {
  it("exige um lado com 12 ou mais", () => {
    expect(validateFinishedScore(12, 7, 12)).toBeNull();
    expect(validateFinishedScore(3, 12, 12)).toBeNull();
    expect(validateFinishedScore(11, 9, 12)).toMatch(/12 ou mais/);
    expect(validateFinishedScore(14, 9, 12)).toBeNull();
    expect(validateFinishedScore(12, 12, 12)).toMatch(/Só um time/);
    expect(validateFinishedScore(25, 2, 12)).toMatch(/0 a 24/);
  });
});

describe("playedAtFromDate", () => {
  it("usa meio-dia de Brasília", () => {
    expect(playedAtFromDate("2026-11-16")).toBe("2026-11-16T15:00:00.000Z");
  });
  it("recusa formato inválido", () => {
    expect(playedAtFromDate("16/11/2026")).toBeNull();
    expect(playedAtFromDate("2026-13-40")).toBeNull();
  });
});
