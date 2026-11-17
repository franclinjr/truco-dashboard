"use client";

import { useActionState, useState } from "react";
import type { ChampionshipSettings } from "@/lib/data";
import { useActionToast } from "@/lib/use-action-toast";
import { updateRules, type SettingsState } from "./actions";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const input =
  "h-12 w-full min-w-0 rounded-[10px] border border-line-strong bg-surface px-3.5 text-base font-normal focus:border-felt focus:outline-none disabled:bg-paper disabled:text-mute";

type Props = { c: Pick<ChampionshipSettings, "slug" | "name" | "teamSize" | "pointsPerWin" | "relegationCount" | "playDays" | "startsOn" | "endsOn" | "matchCount"> };

export function RulesForm({ c }: Props) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateRules.bind(null, c.slug), undefined);
  useActionToast(state);
  const [teamSize, setTeamSize] = useState(c.teamSize);
  const [days, setDays] = useState(c.playDays);
  const locked = c.matchCount > 0;
  const err = state?.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5" noValidate>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Nome
        <input name="name" defaultValue={c.name} maxLength={80} autoCapitalize="words" autoComplete="off" className={input} />
        {err.name && <span className="text-sm text-copas-dark">{err.name}</span>}
      </label>

      <fieldset className="flex flex-col gap-2" disabled={locked}>
        <legend className="mb-2 text-sm font-medium">Jogadores por time</legend>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((n) => (
            <label
              key={n}
              className={`flex min-h-12 items-center justify-center rounded-[10px] border text-[15px] ${teamSize === n ? "border-felt bg-felt text-white" : "border-line-strong bg-surface"} ${locked ? "opacity-60" : "cursor-pointer"}`}
            >
              <input type="radio" name="teamSize" value={n} checked={teamSize === n} onChange={() => setTeamSize(n)} className="sr-only" />
              {n} × {n}
            </label>
          ))}
        </div>
        {locked && <p className="text-[13px] text-mute">Bloqueado: o campeonato já tem partidas.</p>}
        {err.teamSize && <span className="text-sm text-copas-dark">{err.teamSize}</span>}
      </fieldset>
      {locked && <input type="hidden" name="teamSize" value={c.teamSize} />}

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] grid-rows-[auto_auto_auto] gap-x-3">
        <label className="row-span-3 grid grid-rows-subgrid text-sm font-medium">
          <span className="pb-2">Pontos por vitória</span>
          <input name="pointsPerWin" type="number" inputMode="numeric" min={1} max={10} defaultValue={c.pointsPerWin} className={input} />
          {err.pointsPerWin && <span className="pt-2 text-sm text-copas-dark">{err.pointsPerWin}</span>}
        </label>
        <label className="row-span-3 grid grid-rows-subgrid text-sm font-medium">
          <span className="pb-2">Quantidade de rebaixados</span>
          <input name="relegationCount" type="number" inputMode="numeric" min={0} max={10} defaultValue={c.relegationCount} className={input} />
          {err.relegationCount && <span className="pt-2 text-sm text-copas-dark">{err.relegationCount}</span>}
        </label>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
        <label className="flex flex-col gap-2 text-sm font-medium">
          Início
          <input name="startsOn" type="date" defaultValue={c.startsOn ?? ""} className={input} />
          {err.startsOn && <span className="text-sm text-copas-dark">{err.startsOn}</span>}
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Fim
          <input name="endsOn" type="date" defaultValue={c.endsOn ?? ""} className={input} />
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

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-[10px] bg-felt px-5 text-[15px] font-medium text-white transition hover:bg-felt-dark active:scale-[0.98] disabled:opacity-60"
      >
        {pending ? "Salvando…" : "Salvar regras"}
      </button>
    </form>
  );
}
