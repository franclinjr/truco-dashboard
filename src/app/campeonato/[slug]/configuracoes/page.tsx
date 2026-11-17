import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppHeader, DemoBanner } from "@/components/app-header";
import { Breadcrumb } from "@/components/breadcrumb";
import { coverFor } from "@/lib/cover";
import { getChampionshipSettings, isDemo } from "@/lib/data";
import { CoverPicker } from "./cover-picker";
import { DeleteChampionship } from "./delete-championship";
import { FinishChampionship } from "./finish-championship";
import { PlayersPanel } from "./players-panel";
import { RulesForm } from "./rules-form";
import { ShareLink } from "./share-link";

export const metadata: Metadata = { title: "Configurações do campeonato" };

export default async function ConfiguracoesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = await getChampionshipSettings(slug);
  if (!c) notFound();
  const cover = coverFor(c.slug, { color: c.coverColor });

  return (
    <>
      {isDemo && <DemoBanner />}
      <AppHeader championship={c} />
      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-5xl flex-col gap-8 px-4 pb-16 pt-6 md:px-8 md:pt-10">
        <Breadcrumb
          items={[
            { label: "Meus campeonatos", href: "/campeonatos" },
            { label: c.name, href: `/campeonato/${c.slug}` },
            { label: "Configurações" },
          ]}
        />
        <h1 className="text-4xl font-normal tracking-tight">Configurações</h1>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start lg:gap-10">
          <div className="flex flex-col gap-8">
            <section aria-labelledby="regras" className="flex flex-col gap-4">
              <h2 id="regras" className="label-caps">
                Regras
              </h2>
              <RulesForm c={c} />
            </section>

            <section aria-labelledby="finalizar" className="flex flex-col gap-4">
              <h2 id="finalizar" className="label-caps">
                Finalizar campeonato
              </h2>
              <FinishChampionship slug={c.slug} name={c.name} finished={c.status === "encerrado"} />
            </section>

            <section aria-labelledby="excluir" className="flex flex-col gap-4">
              <h2 id="excluir" className="label-caps">
                Excluir campeonato
              </h2>
              <DeleteChampionship slug={c.slug} name={c.name} />
            </section>
          </div>
          <div className="flex flex-col gap-8">
            <section aria-labelledby="capa" className="flex flex-col gap-4">
              <h2 id="capa" className="label-caps">
                Capa
              </h2>
              <CoverPicker slug={c.slug} name={c.name} color={cover.colorKey} />
            </section>
            <section aria-labelledby="link" className="flex flex-col gap-4">
              <h2 id="link" className="label-caps">
                Link público
              </h2>
              <ShareLink slug={c.slug} token={c.shareToken} />
            </section>
            <section
              aria-labelledby="jogadores"
              className="flex flex-col gap-4"
            >
              <h2 id="jogadores" className="label-caps">
                Jogadores
              </h2>
              <PlayersPanel
                slug={c.slug}
                teamSize={c.teamSize}
                players={c.players}
              />
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
