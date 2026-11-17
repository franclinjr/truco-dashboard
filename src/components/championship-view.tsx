import { Suit } from "@/components/suit";
import type { Cover } from "@/lib/cover";
import type { Standing } from "@/lib/domain/standings";
import { leaderCard, relegatedCard } from "@/lib/domain/summary";
import { fmtDate, fmtDay, joinNames } from "@/lib/format";
import type { MatchView, PlayerView } from "@/lib/types";

/**
 * Peças compartilhadas entre a página do organizador e o link público,
 * para as duas mostrarem exatamente as mesmas informações.
 */

export function ChampionshipHero({
  name,
  players,
  startsOn,
  endsOn,
  cover,
  finished = false,
}: {
  name: string;
  players: PlayerView[];
  startsOn: string | null;
  endsOn: string | null;
  cover: Pick<Cover, "color">;
  /** Campeonato finalizado: aparece o selo "Encerrado". */
  finished?: boolean;
}) {
  return (
    <section
      data-cover
      className="relative flex animate-rise flex-wrap items-center justify-between gap-6 overflow-hidden rounded-3xl p-6 text-white md:p-10"
      style={{ backgroundColor: cover.color }}
    >
      <div className="flex min-w-0 flex-1 basis-80 flex-col gap-3">
        <span className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-gold">
          Campeonato · temporada
          {finished && <span className="rounded-full bg-gold px-2.5 py-0.5 font-semibold tracking-[0.08em] text-gold-ink">Encerrado</span>}
        </span>
        <h1 className="text-4xl leading-none font-normal tracking-tight md:text-6xl">{name}</h1>
        <dl className="mt-1 grid grid-cols-2 gap-x-6 gap-y-4">
          <div className="col-span-2 flex flex-col gap-1">
            <dt className="text-xs font-medium uppercase tracking-[0.12em] text-gold">Jogadores</dt>
            <dd className="text-[15px] leading-snug text-white">{players.length ? joinNames(players.map((p) => p.name)) : "Nenhum jogador ainda"}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium uppercase tracking-[0.12em] text-gold">Início</dt>
            <dd className="text-[15px] text-white">{fmtDay(startsOn) ?? "A definir"}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium uppercase tracking-[0.12em] text-gold">Fim</dt>
            <dd className="text-[15px] text-white">{fmtDay(endsOn) ?? "A definir"}</dd>
          </div>
        </dl>
      </div>
      <div aria-hidden="true" className="relative hidden h-44 w-64 animate-bob md:block">
        {(["c", "h", "s", "d"] as const).map((s, i) => (
          <span
            key={s}
            className="absolute flex h-32 w-[92px] items-center justify-center rounded-lg bg-surface shadow-[0_14px_32px_rgb(0_0_0/0.25)]"
            style={{ left: i * 52, top: i === 0 || i === 3 ? 30 : 10, transform: `rotate(${[-16, -5, 6, 17][i]}deg)` }}
          >
            <Suit suit={s} size={40} />
          </span>
        ))}
      </div>
    </section>
  );
}

/** Partidas, líder e últimos colocados. */
export function ChampionshipSummary({ finished, rows }: { finished: MatchView[]; rows: Standing[] }) {
  const leader = leaderCard(rows);
  const relegated = relegatedCard(rows);
  const last = finished[0];
  return (
    <section aria-label="Resumo" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Partidas" value={String(finished.length)} sub={last ? `Última: ${fmtDate(last.playedAt).day}` : "Nenhuma ainda"} />
      <Stat label="Líder" value={leader.value} sub={leader.sub} />
      <Stat label="Últimos colocados" value={relegated.value} sub={relegated.sub} className="col-span-2 flex" wrap />
    </section>
  );
}

function Stat({ label, value, sub, className = "flex", wrap = false }: { label: string; value: string; sub: string; className?: string; wrap?: boolean }) {
  return (
    <div className={`${className} flex-col gap-2 rounded-2xl border border-line bg-surface p-5`}>
      <span className="label-caps">{label}</span>
      <span className={`${wrap ? "leading-tight" : "truncate leading-none"} text-4xl font-normal tracking-tight`}>{value}</span>
      <span className="text-[13px] text-mute">{sub}</span>
    </div>
  );
}
