/**
 * Regras do placar de truco (Zap × Copas; internamente `us` × `them`).
 * As mesmas regras são garantidas no banco pelas funções `add_point` e `set_score`
 * (supabase/migrations/0001_init.sql). Mantenha os dois lados em sincronia.
 */

export type Side = "us" | "them";
export type MatchStatus = "em_andamento" | "encerrada" | "cancelada";

export interface Score {
  us: number;
  them: number;
  status: MatchStatus;
  winner: Side | null;
}

export const TARGET_POINTS = 12;

export class ScoreError extends Error {
  constructor(
    public code: "match_closed" | "out_of_range" | "both_at_target" | "no_winner",
    message: string,
  ) {
    super(message);
    this.name = "ScoreError";
  }
}

export function newScore(): Score {
  return { us: 0, them: 0, status: "em_andamento", winner: null };
}

function settle(us: number, them: number, target: number): Score {
  if (us >= target) return { us, them, status: "encerrada", winner: "us" };
  if (them >= target) return { us, them, status: "encerrada", winner: "them" };
  return { us, them, status: "em_andamento", winner: null };
}

/** +1 por toque na manilha. Partida encerrada não aceita pontos. */
export function addPoint(score: Score, side: Side, target = TARGET_POINTS): Score {
  if (score.status !== "em_andamento") {
    throw new ScoreError("match_closed", "Partida encerrada não aceita pontos.");
  }
  const us = score.us + (side === "us" ? 1 : 0);
  const them = score.them + (side === "them" ? 1 : 0);
  return settle(us, them, target);
}

/**
 * Editar placar: 0..target por lado, nunca os dois no alvo.
 * Com um lado no alvo a partida fecha; sem ninguém no alvo ela (re)abre.
 */
export function setScore(us: number, them: number, target = TARGET_POINTS): Score {
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= target;
  if (!ok(us) || !ok(them)) {
    throw new ScoreError("out_of_range", `Cada lado vai de 0 a ${target}.`);
  }
  if (us === target && them === target) {
    throw new ScoreError("both_at_target", "Só um time pode ter " + target + ".");
  }
  return settle(us, them, target);
}

/** Partida já jogada: entra encerrada e exige exatamente um lado no alvo. */
export function finishedScore(us: number, them: number, target = TARGET_POINTS): Score {
  const s = setScore(us, them, target);
  if (s.status !== "encerrada") {
    throw new ScoreError("no_winner", `Um time precisa ter exatamente ${target}.`);
  }
  return s;
}

/** Na mão de onze (um lado com target-1 e o outro não), a mão vale 3 no truco paulista. */
export function handOfEleven(score: Pick<Score, "us" | "them">, target = TARGET_POINTS) {
  const usOn = score.us === target - 1;
  const themOn = score.them === target - 1;
  if (usOn && themOn) return "ferro" as const;
  if (usOn) return "us" as const;
  if (themOn) return "them" as const;
  return null;
}
