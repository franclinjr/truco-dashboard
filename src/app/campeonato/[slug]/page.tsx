import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader, DemoBanner } from "@/components/app-header";
import { Breadcrumb } from "@/components/breadcrumb";
import { ChampionshipHero, ChampionshipSummary } from "@/components/championship-view";
import { coverFor } from "@/lib/cover";
import { getChampionship, isDemo } from "@/lib/data";
import { computeHistory } from "@/lib/domain/history";
import { computeStandings } from "@/lib/domain/standings";
import { CampeonatoTabs } from "./campeonato-tabs";
import { ShareButton } from "./share-button";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ aba?: string; jogador?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getChampionship((await params).slug);
  return { title: c?.name ?? "Campeonato" };
}

export default async function ChampionshipPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { aba, jogador } = await searchParams;
  const c = await getChampionship(slug);
  if (!c) notFound();

  const finished = c.matches.filter((m) => m.status === "encerrada");
  const live = c.matches.find((m) => m.status === "em_andamento");
  const results = finished.map((m) => ({ id: m.id, playedAt: m.playedAt, us: m.us, them: m.them, winner: m.winner! }));
  const rules = { pointsPerWin: c.pointsPerWin, relegationCount: c.relegationCount };
  const rows = computeStandings(c.players, results, rules);
  const history = computeHistory(c.players, results, rules);
  const cover = coverFor(c.slug, { color: c.coverColor });

  return (
    <>
      {isDemo && <DemoBanner />}
      <AppHeader championship={c} />
      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-28 pt-4 md:px-8 md:pb-16 md:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <Breadcrumb
            className="md:flex-1 md:basis-56"
            items={[{ label: "Meus campeonatos", href: "/campeonatos" }, { label: c.name }]}
          />
          <div className="flex items-center gap-2">
            {c.status !== "encerrado" && (
            <Link
              href={`/campeonato/${c.slug}/partidas/nova`}
              className="hidden min-h-11 items-center gap-2 rounded-[10px] bg-gold px-4 text-sm font-medium text-gold-ink transition hover:bg-[#ecba45] active:scale-[0.98] md:inline-flex"
            >
              <span aria-hidden="true" className="text-lg leading-none">+</span>
              Registrar partida
            </Link>
            )}
            <ShareButton token={c.shareToken} />
            <Link
              href={`/campeonato/${c.slug}/configuracoes`}
              aria-label="Configurações"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-sm font-medium sm:px-3.5"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
              <span className="hidden sm:inline">Configurações</span>
            </Link>
          </div>
        </div>

        <ChampionshipHero name={c.name} players={c.players} startsOn={c.startsOn} endsOn={c.endsOn} cover={cover} finished={c.status === "encerrado"} />

        {live && (
          <Link
            href={`/campeonato/${c.slug}/partidas/${live.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-copas/30 bg-copas-tint px-4 py-3 font-medium text-copas-dark"
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 animate-live rounded-full bg-copas" />
              <span>
                Partida #{live.number} ao vivo <span className="whitespace-nowrap">· {live.scoreUs} × {live.scoreThem}</span>
              </span>
            </span>
            <span className="shrink-0">Abrir →</span>
          </Link>
        )}

        <ChampionshipSummary finished={finished} rows={rows} />

        <CampeonatoTabs
          basePath={`/campeonato/${c.slug}`}
          canEdit={c.status !== "encerrado"}
          players={c.players}
          finished={finished}
          rows={rows}
          history={history}
          initialTab={aba === "partidas" ? "partidas" : "ranking"}
          initialPlayer={jogador}
        />
      </main>

    </>
  );
}
