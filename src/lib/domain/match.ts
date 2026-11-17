/**
 * Registro de partida: times válidos e dados de uma partida já jogada.
 * `register_match` repete essas regras no banco (supabase/migrations). Mantenha os dois em sincronia.
 */

import { finishedScore, ScoreError } from "./score";

export type MatchMode = "ao_vivo" | "ja_jogada";

/** Zap e Copas com `teamSize` jogadores cada, sem repetir, todos ativos. Devolve a mensagem de erro ou null. */
export function validateTeams(us: string[], them: string[], teamSize: number, activeIds: string[]): string | null {
  if (us.length !== teamSize || them.length !== teamSize) {
    return `Escolha ${teamSize} ${teamSize === 1 ? "jogador" : "jogadores"} em cada time.`;
  }
  const all = [...us, ...them];
  if (new Set(all).size !== all.length) return "Um jogador não pode estar nos dois times.";
  const active = new Set(activeIds);
  if (!all.every((id) => active.has(id))) return "Há jogador inativo ou de outro campeonato.";
  return null;
}

/** Placar de partida já jogada: exatamente um lado no alvo. Devolve a mensagem de erro ou null. */
export function validateFinishedScore(us: number, them: number, target: number): string | null {
  try {
    finishedScore(us, them, target);
    return null;
  } catch (e) {
    if (e instanceof ScoreError) return e.message;
    throw e;
  }
}

/** Data `AAAA-MM-DD` do formulário vira meio-dia em Brasília, para não virar o dia ao converter para UTC. */
export function playedAtFromDate(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const d = new Date(`${date}T12:00:00-03:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
