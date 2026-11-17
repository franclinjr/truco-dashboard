import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppHeader, DemoBanner } from "@/components/app-header";
import { getChampionship, isDemo } from "@/lib/data";
import { Scoreboard } from "./scoreboard";

export const metadata: Metadata = { title: "Placar ao vivo" };

const join = (n: string[]) => (n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} e ${n.at(-1)}`);

export default async function PlacarPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const c = await getChampionship(slug);
  const m = c?.matches.find((x) => x.id === id);
  if (!c || !m) notFound();
  const name = (pid: string) => c.players.find((p) => p.id === pid)?.name ?? "?";

  return (
    <>
      {isDemo && <DemoBanner />}
      <div className="hidden md:block">
        <AppHeader championship={c} />
      </div>
      <Scoreboard
        key={m.id}
        matchId={m.id}
        number={m.number}
        slug={c.slug}
        championshipName={c.name}
        target={c.targetPoints}
        initial={{ us: m.scoreUs, them: m.scoreThem, status: m.status, winner: m.winner }}
        usNames={join(m.us.map(name))}
        themNames={join(m.them.map(name))}
        demo={isDemo}
      />
    </>
  );
}
