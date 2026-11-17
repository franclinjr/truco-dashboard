import { describe, expect, it } from "vitest";
import { parsePublic } from "./public";

const raw = {
  championship: { id: "c1", name: "Truco da Firma", team_size: 3, target_points: 12, points_per_win: 1, relegation_count: 3 },
  players: [{ id: "p1", name: "Ana" }],
  matches: [
    { id: "m1", number: 2, status: "encerrada", score_us: 12, score_them: 7, winner: "us", played_at: "2026-11-16T15:00:00+00:00", us: ["p1"], them: [] },
  ],
};

describe("parsePublic", () => {
  it("converte o JSON da função do banco", () => {
    const v = parsePublic(raw)!;
    expect(v.name).toBe("Truco da Firma");
    expect(v.matches[0]).toMatchObject({ scoreUs: 12, scoreThem: 7, winner: "us", us: ["p1"] });
  });
  it("devolve null para token inexistente ou formato inesperado", () => {
    expect(parsePublic(null)).toBeNull();
    expect(parsePublic({ championship: {} })).toBeNull();
  });
  it("não expõe identificadores internos do campeonato", () => {
    expect(JSON.stringify(parsePublic(raw))).not.toContain("c1");
  });
});
