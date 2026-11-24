import { describe, expect, it } from "vitest";
import { addPoint, addPoints, finishedScore, handOfEleven, newScore, raiseStake, runStake, ScoreError, setScore } from "./score";

describe("truco: valor da mão", () => {
  it("sobe 1 → 3 → 6 → 9 → 12 e para no máximo", () => {
    expect(raiseStake(1)).toBe(3);
    expect(raiseStake(3)).toBe(6);
    expect(raiseStake(6)).toBe(9);
    expect(raiseStake(9)).toBe(12);
    expect(raiseStake(12)).toBeNull();
  });

  it("correr volta ao valor anterior; na mão simples não há o que correr", () => {
    expect(runStake(12)).toBe(9);
    expect(runStake(3)).toBe(1);
    expect(runStake(1)).toBeNull();
  });

  it("addPoints soma o valor da mão, mesmo passando do alvo", () => {
    expect(addPoints(newScore(), "us", 3)).toMatchObject({ us: 3, them: 0, status: "em_andamento" });
    expect(addPoints(setScore(10, 4), "us", 6)).toEqual({ us: 16, them: 4, status: "encerrada", winner: "us" }); // passa do alvo e os pontos contam
    expect(addPoints(setScore(11, 4), "us", 3)).toEqual({ us: 14, them: 4, status: "encerrada", winner: "us" });
    expect(() => addPoints(setScore(12, 4), "them", 3)).toThrowError(ScoreError);
  });
});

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

  it("aceita placar acima do alvo; recusa os dois times com 12 ou mais e valores fora do teto", () => {
    expect(setScore(14, 9)).toEqual({ us: 14, them: 9, status: "encerrada", winner: "us" });
    expect(() => setScore(12, 12)).toThrowError(/Só um time/);
    expect(() => setScore(14, 13)).toThrowError(/Só um time/);
    expect(() => setScore(-1, 3)).toThrowError(ScoreError);
    expect(() => setScore(25, 3)).toThrowError(ScoreError);
    expect(() => setScore(1.5, 3)).toThrowError(ScoreError);
  });
});

describe("finishedScore (partida já jogada)", () => {
  it("exige um lado com 12 ou mais", () => {
    expect(finishedScore(12, 4)).toMatchObject({ winner: "us", status: "encerrada" });
    expect(finishedScore(4, 15)).toMatchObject({ winner: "them", status: "encerrada" });
    expect(() => finishedScore(10, 4)).toThrowError(/12 ou mais/);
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
