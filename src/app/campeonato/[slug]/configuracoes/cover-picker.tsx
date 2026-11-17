"use client";

import { useActionState, useState } from "react";
import { Suit } from "@/components/suit";
import { COLORS, type CoverColor } from "@/lib/cover";
import { useActionToast } from "@/lib/use-action-toast";
import { updateCover, type SettingsState } from "./actions";

const hexOf = (key: CoverColor) => COLORS.find((c) => c.key === key)!.hex;

/** Escolha da cor da capa do campeonato, com prévia ao vivo. Só grava ao clicar em Salvar capa. */
export function CoverPicker({ slug, name, color: initialColor }: { slug: string; name: string; color: CoverColor }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateCover.bind(null, slug), undefined);
  useActionToast(state);
  const [color, setColor] = useState(initialColor);
  const changed = color !== initialColor;

  return (
    <form action={action} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5">
      <div
        data-testid="cover-preview"
        className="flex h-28 items-end justify-between gap-3 rounded-2xl p-4 text-white"
        style={{ backgroundColor: hexOf(color) }}
      >
        <span className="min-w-0 truncate text-2xl leading-tight font-normal tracking-tight">{name}</span>
        <span aria-hidden="true" className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-surface shadow-lg">
          <Suit suit="c" size={20} />
        </span>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Cor</legend>
        <div className="flex flex-wrap gap-3">
          {COLORS.map((c) => (
            <label key={c.key} className="min-w-14 cursor-pointer">
              <input type="radio" name="color" value={c.key} checked={color === c.key} onChange={() => setColor(c.key)} className="peer sr-only" />
              <span className="flex flex-col items-center gap-1 text-xs text-mute peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-felt">
                <span
                  aria-hidden="true"
                  className={`size-11 rounded-full border border-black/10 ring-offset-2 ${color === c.key ? "ring-2 ring-ink" : ""}`}
                  style={{ backgroundColor: c.hex }}
                />
                {c.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending || !changed}
        className="min-h-12 rounded-[10px] bg-felt px-5 text-[15px] font-medium text-white transition active:scale-[0.98] disabled:opacity-50"
      >
        {pending ? "Salvando…" : "Salvar capa"}
      </button>
    </form>
  );
}
