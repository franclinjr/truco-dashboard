import { describe, expect, it } from "vitest";
import { addPoint, finishedScore, handOfEleven, newScore, ScoreError, setScore } from "./score";

describe("addPoint", () => {
  it("soma um ponto por toque, no lado certo", () => {
    let s = newScore();
    s = addPoint(s, "us");
    s = addPoint(s, "them");
    s = addPoint(s, "us");
    expect(s).toMatchObject({ us: 2, them: 1, status: "em_andamento", winner: null });
  });

  it("fecha a partida quando um lado chega a 12", () => {
    let s = newScore();
    for (let i = 0; i < 12; i++) s = addPoint(s, "them");
    expect(s).toEqual({ us: 0, them: 12, status: "encerrada", winner: "them" });
  });

  it("não aceita ponto em partida encerrada", () => {
    const s = setScore(12, 7);
    expect(() => addPoint(s, "us")).toThrowError(ScoreError);
  });
});

describe("setScore (editar placar)", () => {
  it("corrige o placar sem fechar a partida", () => {
    expect(setScore(7, 5)).toMatchObject({ status: "em_andamento", winner: null });
  });

  it("reabre uma partida encerrada quando ninguém fica com 12", () => {
    const closed = setScore(12, 9);
    expect(closed.status).toBe("encerrada");
    expect(setScore(11, 9)).toMatchObject({ status: "em_andamento", winner: null });
  });

  it("recusa 12 × 12 e valores fora de 0..12", () => {
    expect(() => setScore(12, 12)).toThrowError(/Só um time/);
    expect(() => setScore(-1, 3)).toThrowError(ScoreError);
    expect(() => setScore(13, 3)).toThrowError(ScoreError);
    expect(() => setScore(1.5, 3)).toThrowError(ScoreError);
  });
});

describe("finishedScore (partida já jogada)", () => {
  it("exige exatamente um lado com 12", () => {
    expect(finishedScore(12, 4)).toMatchObject({ winner: "us", status: "encerrada" });
    expect(() => finishedScore(10, 4)).toThrowError(/exatamente 12/);
  });
});

describe("handOfEleven", () => {
  it("identifica mão de onze e mão de ferro", () => {
    expect(handOfEleven({ us: 11, them: 4 })).toBe("us");
    expect(handOfEleven({ us: 3, them: 11 })).toBe("them");
    expect(handOfEleven({ us: 11, them: 11 })).toBe("ferro");
    expect(handOfEleven({ us: 10, them: 9 })).toBeNull();
  });
});
