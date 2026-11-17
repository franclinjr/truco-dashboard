"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import { useActionToast } from "@/lib/use-action-toast";
import { createChampionship, type NewChampionshipState } from "./actions";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const input =
  "h-12 w-full min-w-0 rounded-[10px] border border-line-strong bg-surface px-3.5 text-base font-normal placeholder:text-faint focus:border-felt focus:outline-none";

/** Um campo por vaga (2 × tamanho do time). Ao diminuir, nomes digitados no começo ficam; o excedente do fim sai. */
function fitFields(cur: string[], teamSize: number): string[] {
  const needed = teamSize * 2;
  const next = cur.slice(0, needed);
  while (next.length < needed) next.push("");
  return next;
}

export function NovoForm() {
  const [state, action, pending] = useActionState<NewChampionshipState, FormData>(createChampionship, undefined);
  const router = useRouter();
  // Erro de campo fica no campo; o toast só resume ("Corrija os campos indicados.") ou mostra o erro geral.
  const toastState = useMemo(
    () => (state ? { ok: state.ok, error: state.fieldErrors && Object.keys(state.fieldErrors).length ? "Corrija os campos indicados." : state.error } : undefined),
    [state],
  );
  useActionToast(toastState);
  useEffect(() => {
    if (state?.redirectTo) router.push(state.redirectTo);
  }, [state, router]);
  const redirecting = !!state?.redirectTo;
  const [teamSize, setTeamSize] = useState(3);
  const [days, setDays] = useState<number[]>([2, 4]);
  const [players, setPlayers] = useState<string[]>(["", "", "", "", "", ""]);
  const err = state?.fieldErrors ?? {};

  const filled = new Set(players.map((p) => p.trim().toLowerCase()).filter(Boolean)).size;
  const needed = teamSize * 2;

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12" noValidate>
      <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Nome do campeonato
        <input name="name" required maxLength={80} autoCapitalize="words" autoComplete="off" enterKeyHint="next" placeholder="Truco da Firma 2027" className={input} aria-invalid={!!err.name} />
        {err.name && <span className="text-sm text-copas-dark">{err.name}</span>}
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Jogadores por time</legend>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((n) => (
            <label
              key={n}
              className={`flex min-h-12 cursor-pointer items-center justify-center rounded-[10px] border text-[15px] ${teamSize === n ? "border-felt bg-felt text-white" : "border-line-strong bg-surface"}`}
            >
              <input type="radio" name="teamSize" value={n} checked={teamSize === n} onChange={() => {
                  setTeamSize(n);
                  setPlayers((cur) => fitFields(cur, n));
                }} className="sr-only" />
              {n} × {n}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] grid-rows-[auto_auto_auto] gap-x-3">
        <label className="row-span-3 grid grid-rows-subgrid text-sm font-medium">
          <span className="pb-2">Pontos por vitória</span>
          <input name="pointsPerWin" type="number" inputMode="numeric" min={1} max={10} defaultValue={1} className={input} />
          {err.pointsPerWin && <span className="pt-2 text-sm text-copas-dark">{err.pointsPerWin}</span>}
        </label>
        <label className="row-span-3 grid grid-rows-subgrid text-sm font-medium">
          <span className="pb-2">Quantidade de rebaixados</span>
          <input name="relegationCount" type="number" inputMode="numeric" min={0} max={10} defaultValue={3} className={input} />
          {err.relegationCount && <span className="pt-2 text-sm text-copas-dark">{err.relegationCount}</span>}
        </label>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
        <label className="flex flex-col gap-2 text-sm font-medium">
          Início
          <input name="startsOn" type="date"  className={input} />
          {err.startsOn && <span className="text-sm text-copas-dark">{err.startsOn}</span>}
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Fim
          <input name="endsOn" type="date"  className={input} />
          {err.endsOn && <span className="text-sm text-copas-dark">{err.endsOn}</span>}
        </label>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Dias de jogo</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d, i) => {
            const on = days.includes(i);
            return (
              <label
                key={d}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm ${on ? "border-felt bg-felt text-white" : "border-line-strong bg-surface"}`}
              >
                <input
                  type="checkbox"
                  name="playDays"
                  value={i}
                  checked={on}
                  onChange={() => setDays((cur) => (on ? cur.filter((x) => x !== i) : [...cur, i]))}
                  className="sr-only"
                />
                {d}
              </label>
            );
          })}
        </div>
        {err.playDays && <span className="text-sm text-copas-dark">{err.playDays}</span>}
      </fieldset>
      </div>

      <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 flex w-full items-baseline justify-between text-sm font-medium">
          <span>Jogadores</span>
          <span className={`text-xs ${filled === needed ? "text-felt" : "text-mute"}`}>
            {filled} de {needed}
          </span>
        </legend>
        <p className="text-[13px] text-mute">
          {teamSize} contra {teamSize} usa exatamente {needed} jogadores. Para trocar alguém depois, desative um e adicione outro nas configurações.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
        {players.map((p, i) => (
          <input
            key={i}
            name="players"
            autoCapitalize="words"
            autoComplete="off"
            enterKeyHint={i === players.length - 1 ? "done" : "next"}
            value={p}
            maxLength={40}
            placeholder={`Jogador ${i + 1}`}
            aria-label={`Jogador ${i + 1}`}
            onChange={(e) => setPlayers((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))}
            className={input}
          />
        ))}
        </div>
        {err.players && <span className="text-sm text-copas-dark">{err.players}</span>}
      </fieldset>

      <button
        type="submit"
        disabled={pending || redirecting}
        className="min-h-[52px] rounded-[10px] bg-gold px-6 text-[15px] font-medium text-gold-ink transition hover:bg-[#ecba45] active:scale-[0.98] disabled:opacity-60"
      >
        {pending || redirecting ? "Criando…" : "Criar campeonato"}
      </button>
      </div>
    </form>
  );
}
