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

/** Teto de pontos por lado: a mão passa do alvo (11 + truco de 12), mas a coluna do banco vai só até 30. */
export const maxScore = (target = TARGET_POINTS) => Math.min(30, target + 12);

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

/** Valores que uma mão pode assumir no truco paulista: 1 → truco (3) → 6 → 9 → 12. */
export const STAKES = [1, 3, 6, 9, 12] as const;
export type Stake = (typeof STAKES)[number];

/** Valor da mão depois de pedir truco/seis/nove/doze. `null` quando já está no máximo. */
export function raiseStake(stake: Stake): Stake | null {
  return STAKES[STAKES.indexOf(stake) + 1] ?? null;
}

/** Valor anterior da mão: o que vale quando alguém corre. `null` na mão simples (não há o que correr). */
export function runStake(stake: Stake): Stake | null {
  return STAKES[STAKES.indexOf(stake) - 1] ?? null;
}

/** Marca `points` de uma vez (a mão valendo 3, 6, 9 ou 12). Passa do alvo sem cortar: 11 + 3 fecha em 14. */
export function addPoints(score: Score, side: Side, points: number, target = TARGET_POINTS): Score {
  if (score.status !== "em_andamento") {
    throw new ScoreError("match_closed", "Partida encerrada não aceita pontos.");
  }
  const us = score.us + (side === "us" ? points : 0);
  const them = score.them + (side === "them" ? points : 0);
  return settle(us, them, target);
}

/**
 * Corrigir placar: 0..maxScore por lado, nunca os dois no alvo ou acima.
 * Com um lado no alvo ou acima a partida fecha (e os pontos além do alvo contam); sem ninguém lá ela (re)abre.
 */
export function setScore(us: number, them: number, target = TARGET_POINTS): Score {
  const max = maxScore(target);
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= max;
  if (!ok(us) || !ok(them)) {
    throw new ScoreError("out_of_range", `Cada lado vai de 0 a ${max}.`);
  }
  if (us >= target && them >= target) {
    throw new ScoreError("both_at_target", `Só um time pode ter ${target} ou mais.`);
  }
  return settle(us, them, target);
}

/** Partida já jogada: entra encerrada e exige exatamente um lado no alvo ou acima (ex.: 14 × 9). */
export function finishedScore(us: number, them: number, target = TARGET_POINTS): Score {
  const s = setScore(us, them, target);
  if (s.status !== "encerrada") {
    throw new ScoreError("no_winner", `Um time precisa ter ${target} ou mais.`);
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
