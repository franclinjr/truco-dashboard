"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Suit } from "@/components/suit";
import { maxScore } from "@/lib/domain/score";
import type { PlayerView } from "@/lib/types";
import { useActionToast } from "@/lib/use-action-toast";
import { registerMatch, type NewMatchState } from "./actions";

const input =
  "h-12 w-full rounded-[10px] border border-line-strong bg-surface px-3.5 text-base font-normal focus:border-felt focus:outline-none";

type Team = "us" | "them" | null;

export function NovaPartidaForm({
  slug,
  players,
  teamSize,
  targetPoints,
  today,
  live,
}: {
  slug: string;
  players: PlayerView[];
  teamSize: number;
  targetPoints: number;
  today: string;
  live: {
    id: string;
    number: number;
    scoreUs: number;
    scoreThem: number;
  } | null;
}) {
  const [state, action, pending] = useActionState<NewMatchState, FormData>(
    registerMatch.bind(null, slug),
    undefined,
  );
  const router = useRouter();
  useActionToast(state);
  // Navega depois de salvar; o toast (no layout raiz) continua na tela na página seguinte.
  useEffect(() => {
    if (state?.redirectTo) router.push(state.redirectTo);
  }, [state, router]);
  const redirecting = !!state?.redirectTo;
  const [mode, setMode] = useState<"ao_vivo" | "ja_jogada">("ao_vivo");
  const [team, setTeam] = useState<Record<string, Team>>({});

  const ids = (t: Exclude<Team, null>) =>
    players.filter((p) => team[p.id] === t).map((p) => p.id);
  const us = ids("us");
  const them = ids("them");
  // Cada time aceita no máximo teamSize jogadores. Tocar de novo desmarca; tocar no outro time troca o jogador de lado.
  const pick = (id: string, t: Exclude<Team, null>) =>
    setTeam((cur) => {
      if (cur[id] === t) return { ...cur, [id]: null };
      const taken = Object.values(cur).filter((x) => x === t).length;
      if (taken >= teamSize) return cur;
      return { ...cur, [id]: t };
    });
  const full = (t: Exclude<Team, null>, id: string) =>
    team[id] !== t && (t === "us" ? us.length : them.length) >= teamSize;
  const ready = us.length === teamSize && them.length === teamSize;

  return (
    <>
      {/* Some ao salvar: a página recarrega com a partida nova "em andamento" por um instante, e o aviso parecia erro. */}
      {live && !pending && !redirecting && (
        <Link
          href={`/campeonato/${slug}/partidas/${live.id}`}
          className="flex items-center justify-between gap-3 rounded-2xl border border-copas/30 bg-copas-tint px-4 py-3 font-medium text-copas-dark"
        >
          <span>
            Partida #{live.number} em andamento · {live.scoreUs} ×{" "}
            {live.scoreThem}
          </span>
          <span>Abrir →</span>
        </Link>
      )}
      <form action={action} className="flex flex-col gap-6" noValidate>
        <input type="hidden" name="mode" value={mode} />
        {us.map((id) => (
          <input key={`u${id}`} type="hidden" name="us" value={id} />
        ))}
        {them.map((id) => (
          <input key={`t${id}`} type="hidden" name="them" value={id} />
        ))}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">
            Como foi a partida?
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["ao_vivo", "Ao vivo", "Marcar pontos agora"],
                ["ja_jogada", "Já jogada", "Informar o resultado"],
              ] as const
            ).map(([value, label, hint]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
                className={`flex min-h-16 flex-col items-start justify-center rounded-[10px] border px-4 text-left ${mode === value ? "border-felt bg-felt text-white" : "border-line-strong bg-surface"}`}
              >
                <span className="text-[15px] font-medium">{label}</span>
                <span
                  className={`text-xs ${mode === value ? "text-white/80" : "text-mute"}`}
                >
                  {hint}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 flex w-full items-baseline justify-between text-sm font-medium">
            <span>Times</span>
            <span className={`text-xs ${ready ? "text-felt" : "text-mute"}`}>
              Zap {us.length}/{teamSize} · Copas {them.length}/{teamSize}
            </span>
          </legend>
          <ul className="flex flex-col gap-2">
            {players.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2"
              >
                <span className="truncate text-base font-normal">{p.name}</span>
                <TeamButton
                  on={team[p.id] === "us"}
                  onClick={() => pick(p.id, "us")}
                  disabled={full("us", p.id)}
                  label={`${p.name} no time Zap`}
                >
                  <Suit suit="c" size={14} color="currentColor" /> Zap
                </TeamButton>
                <TeamButton
                  on={team[p.id] === "them"}
                  onClick={() => pick(p.id, "them")}
                  disabled={full("them", p.id)}
                  label={`${p.name} no time Copas`}
                  them
                >
                  <Suit suit="h" size={14} color="currentColor" /> Copas
                </TeamButton>
              </li>
            ))}
          </ul>
        </fieldset>

        {mode === "ja_jogada" && (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-medium">
              Resultado (um time com {targetPoints} ou mais)
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-2 text-sm font-medium">
                Zap
                <input
                  name="scoreUs"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={maxScore(targetPoints)}
                  required
                  defaultValue={targetPoints}
                  className={input}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Copas
                <input
                  name="scoreThem"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={maxScore(targetPoints)}
                  required
                  defaultValue={0}
                  className={input}
                />
              </label>
            </div>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Data da partida
              <input
                name="playedAt"
                type="date"
                required
                defaultValue={today}
                max={today}
                className={input}
              />
            </label>
          </fieldset>
        )}

        <button
          type="submit"
          disabled={pending || redirecting || !ready}
          className="min-h-[52px] rounded-[10px] bg-gold px-6 text-[15px] font-medium text-gold-ink transition hover:bg-[#ecba45] active:scale-[0.98] disabled:opacity-50"
        >
          {pending || redirecting
            ? "Salvando…"
            : mode === "ao_vivo"
              ? "Começar partida"
              : "Registrar partida"}
        </button>
      </form>
    </>
  );
}

function TeamButton({
  on,
  onClick,
  disabled,
  label,
  them,
  children,
}: {
  on: boolean;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  them?: boolean;
  children: React.ReactNode;
}) {
  const active = them
    ? "border-copas bg-copas text-white"
    : "border-ink bg-ink text-white";
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 min-w-[88px] items-center justify-center gap-1.5 rounded-full border px-3 text-sm ${on ? active : "border-line-strong bg-surface text-mute"} disabled:opacity-40`}
    >
      {children}
    </button>
  );
}
