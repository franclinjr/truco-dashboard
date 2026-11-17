import { ChampionshipHero, ChampionshipSummary } from "@/components/championship-view";
import { Logo } from "@/components/logo";
import { coverFromPref } from "@/lib/cover";
import { computeHistory } from "@/lib/domain/history";
import { computeStandings } from "@/lib/domain/standings";
import { joinNames } from "@/lib/format";
import type { PublicView } from "@/lib/public";
import { CampeonatoTabs } from "@/app/campeonato/[slug]/campeonato-tabs";

/** Mesma visão do organizador (capa, resumo, ranking, partidas e filtro por jogador), só que somente leitura. */
export function PublicBoard({ view, token, tab, player }: { view: PublicView; token: string; tab?: string; player?: string }) {
  const cover = coverFromPref({ color: view.coverColor });
  const finished = view.matches.filter((m) => m.status === "encerrada");
  const ongoing = view.matches.find((m) => m.status === "em_andamento");
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? "?";
  const results = finished.map((m) => ({ id: m.id, playedAt: m.playedAt, us: m.us, them: m.them, winner: m.winner! }));
  const rules = { pointsPerWin: view.pointsPerWin, relegationCount: view.relegationCount };
  const rows = computeStandings(view.players, results, rules);
  const history = computeHistory(view.players, results, rules);

  return (
    <>
      <header className="bg-felt pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 md:px-8">
          <Logo tone="dark" height={40} />
          <span className="ml-auto inline-flex min-h-8 items-center rounded-full border border-white/25 px-3 text-xs font-medium">Somente leitura</span>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-28 pt-4 md:px-8 md:pb-16 md:pt-6">
        <ChampionshipHero name={view.name} players={view.players} startsOn={view.startsOn} endsOn={view.endsOn} cover={cover} finished={view.status === "encerrado"} />

        {ongoing && (
          <section
            aria-label="Partida ao vivo"
            className="flex items-center justify-between gap-3 rounded-2xl border border-copas/30 bg-copas-tint px-4 py-3 font-medium text-copas-dark"
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 animate-live rounded-full bg-copas" />
              <span>
                Partida #{ongoing.number} ao vivo <span className="whitespace-nowrap">· {ongoing.scoreUs} × {ongoing.scoreThem}</span>
                <span className="block text-xs font-normal text-mute">
                  Zap: {joinNames(ongoing.us.map(name))} · Copas: {joinNames(ongoing.them.map(name))}
                </span>
              </span>
            </span>
          </section>
        )}

        <ChampionshipSummary finished={finished} rows={rows} />

        <CampeonatoTabs
          basePath={`/publico/${token}`}
          players={view.players}
          finished={finished}
          rows={rows}
          history={history}
          initialTab={tab === "partidas" ? "partidas" : "ranking"}
          initialPlayer={player}
        />
      </main>
    </>
  );
}
