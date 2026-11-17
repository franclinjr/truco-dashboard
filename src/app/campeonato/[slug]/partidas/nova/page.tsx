import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppHeader, DemoBanner } from "@/components/app-header";
import { Breadcrumb } from "@/components/breadcrumb";
import { getChampionship, isDemo } from "@/lib/data";
import { NovaPartidaForm } from "./nova-partida-form";

export const metadata = { title: "Registrar partida" };

export default async function NovaPartidaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getChampionship(slug);
  if (!c) notFound();
  const live = c.matches.find((m) => m.status === "em_andamento");
  await connection(); // a data de hoje só existe na hora do pedido
  // AAAA-MM-DD no fuso de Brasília (en-CA formata assim).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  return (
    <>
      {isDemo && <DemoBanner />}
      <AppHeader championship={c} />
      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-xl flex-col gap-6 px-4 pb-16 pt-6 md:pt-10">
        <Breadcrumb
          items={[
            { label: "Meus campeonatos", href: "/campeonatos" },
            { label: c.name, href: `/campeonato/${slug}` },
            { label: "Registrar partida" },
          ]}
        />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-4xl font-normal tracking-tight">Registrar partida</h1>
          <p className="text-mute">Escolha quem joga em cada time. Ao vivo, você marca os pontos na manilha.</p>
        </div>
        {live && (
          <Link
            href={`/campeonato/${slug}/partidas/${live.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-copas/30 bg-copas-tint px-4 py-3 font-medium text-copas-dark"
          >
            <span>Partida #{live.number} em andamento · {live.scoreUs} × {live.scoreThem}</span>
            <span>Abrir →</span>
          </Link>
        )}
        {c.status === "encerrado" ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-gold-tint p-5 text-gold-ink">
            <p className="font-medium">Este campeonato está encerrado e não aceita novas partidas.</p>
            <p className="text-[15px]">Para voltar a registrar, reabra o campeonato nas configurações.</p>
            <Link href={`/campeonato/${slug}/configuracoes`} className="inline-flex min-h-12 items-center justify-center self-start rounded-[10px] bg-surface px-5 font-medium">
              Ir para as configurações
            </Link>
          </div>
        ) : (
          <NovaPartidaForm slug={slug} players={c.players} teamSize={c.teamSize} targetPoints={c.targetPoints} today={today} />
        )}
      </main>
    </>
  );
}
