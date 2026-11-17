"use client";

import { useActionState, useTransition } from "react";
import { toast } from "sonner";
import { useActionToast } from "@/lib/use-action-toast";
import { addPlayer, renamePlayer, setPlayerActive, type SettingsState } from "./actions";

type Player = { id: string; name: string; active: boolean };
const input =
  "h-11 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-surface px-3 text-base font-normal focus:border-felt focus:outline-none";

export function PlayersPanel({ slug, teamSize, players }: { slug: string; teamSize: number; players: Player[] }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(addPlayer.bind(null, slug), undefined);
  useActionToast(state);
  const active = players.filter((p) => p.active);
  const inactive = players.filter((p) => !p.active);
  const slots = teamSize * 2;
  const full = active.length >= slots;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-mute">
        {active.length} de {slots} jogadores ({teamSize} contra {teamSize}). Para trocar alguém, desative um jogador e adicione outro: quem sai fica como inativo e mantém o histórico.
      </p>

      <form action={action} key={state?.ok ?? "novo"} className="flex gap-2">
        <input name="name" placeholder={full ? "Vagas preenchidas" : "Nome do novo jogador"} aria-label="Nome do novo jogador" maxLength={40} autoCapitalize="words" autoComplete="off" enterKeyHint="done" disabled={full} className={input} />
        <button
          type="submit"
          disabled={pending || full}
          className="min-h-11 shrink-0 rounded-[10px] bg-felt px-4 text-[15px] text-white disabled:opacity-60"
        >
          Adicionar
        </button>
      </form>

      <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
        {active.map((p) => (
          <PlayerRow key={p.id} slug={slug} player={p} canActivate />
        ))}
        {active.length === 0 && <li className="px-4 py-5 text-sm text-mute">Nenhum jogador ativo.</li>}
      </ul>

      {inactive.length > 0 && (
        <>
          <h3 className="label-caps">Inativos</h3>
          <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
            {inactive.map((p) => (
              <PlayerRow key={p.id} slug={slug} player={p} canActivate={!full} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function PlayerRow({ slug, player, canActivate }: { slug: string; player: Player; canActivate: boolean }) {
  const [state, rename, renaming] = useActionState<SettingsState, FormData>(renamePlayer.bind(null, slug, player.id), undefined);
  const [toggling, startToggle] = useTransition();
  useActionToast(state);

  return (
    <li className="flex flex-col gap-1.5 border-t border-[#f0f0ec] px-4 py-3 first:border-t-0">
      <div className="flex items-center gap-2">
        <form action={rename} className="flex min-w-0 flex-1 gap-2">
          <input
            name="name"
            defaultValue={player.name}
            aria-label={`Nome de ${player.name}`}
            maxLength={40}
            autoCapitalize="words"
            autoComplete="off"
            className={`${input} ${player.active ? "" : "text-mute"}`}
          />
          <button type="submit" disabled={renaming} className="min-h-11 shrink-0 px-2 text-sm text-felt disabled:opacity-60">
            Salvar
          </button>
        </form>
        <button
          type="button"
          disabled={toggling || (!player.active && !canActivate)}
          title={!player.active && !canActivate ? "Vagas preenchidas: desative um jogador antes" : undefined}
          onClick={() =>
            startToggle(async () => {
              const r = await setPlayerActive(slug, player.id, !player.active);
              if (r?.error) toast.error(r.error);
              else if (r?.ok) toast.success(r.ok);
            })
          }
          className={`min-h-11 shrink-0 rounded-[10px] border px-3 text-sm disabled:opacity-60 ${player.active ? "border-[#ebc2bd] text-copas-dark" : "border-line-strong text-felt"}`}
        >
          {player.active ? "Desativar" : "Reativar"}
        </button>
      </div>
    </li>
  );
}
