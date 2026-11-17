import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader, DemoBanner } from "@/components/app-header";
import { Suit } from "@/components/suit";
import { coverFor } from "@/lib/cover";
import { isDemo, listChampionships } from "@/lib/data";

export const metadata: Metadata = { title: "Meus campeonatos" };

export default async function CampeonatosPage() {
  const list = await listChampionships();
  const active = list.filter((c) => c.status === "ativo").length;

  return (
    <>
      {isDemo && <DemoBanner />}
      <AppHeader />
      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-16 pt-6 md:px-8 md:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="label-caps !text-felt">Organizador</span>
            <h1 className="text-4xl font-normal tracking-tight md:text-5xl">Meus campeonatos</h1>
            <p className="text-mute">
              {list.length} {list.length === 1 ? "campeonato" : "campeonatos"} · {active} em andamento
            </p>
          </div>
          <Link
            href="/campeonatos/novo"
            className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-felt px-5 font-medium text-white transition hover:bg-felt-dark"
          >
            <span aria-hidden="true" className="text-xl leading-none">+</span>
            Novo campeonato
          </Link>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const band = coverFor(c.slug, { color: c.coverColor });
            return (
              <li key={c.slug}>
                <Link
                  href={`/campeonato/${c.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-line-strong bg-surface shadow-[0_14px_36px_rgb(0_0_0/0.05)] transition hover:border-felt hover:shadow-[0_14px_36px_rgb(0_0_0/0.10)]"
                >
                  <div data-cover className="flex h-24 items-start justify-between p-4" style={{ backgroundColor: band.color }}>
                    <span className="flex h-16 w-12 items-center justify-center rounded-md bg-surface shadow-lg">
                      <Suit suit={band.suit} size={22} />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-medium">
                      {c.status === "ativo" && <span className="size-1.5 animate-live rounded-full bg-copas" />}
                      {c.status === "ativo" ? "Em andamento" : "Encerrado"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-5">
                    <span className="line-clamp-2 min-h-16 text-2xl leading-8 font-normal tracking-tight">{c.name}</span>
                    <span className="text-sm text-mute">
                      {c.teamSize} contra {c.teamSize}
                    </span>
                    <span className="mt-auto pt-4 text-sm font-medium text-felt">Abrir →</span>
                  </div>
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/campeonatos/novo"
              className="flex h-full min-h-56 flex-col items-center justify-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-[#9cbfae] bg-[#f3f8f5] p-6 text-center transition hover:border-felt"
            >
              <span className="flex gap-1">
                <Suit suit="s" />
                <Suit suit="h" />
                <Suit suit="d" />
                <Suit suit="c" />
              </span>
              <span className="text-lg font-medium">Novo campeonato</span>
              <span className="max-w-60 text-sm text-mute">Defina regras, adicione os jogadores pelo nome e comece a marcar.</span>
            </Link>
          </li>
        </ul>
      </main>
    </>
  );
}
