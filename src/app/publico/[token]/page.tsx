import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoBanner } from "@/components/app-header";
import { getPublicChampionship, isDemo } from "@/lib/data";
import { PublicBoard } from "./public-board";

// Link público: só leitura (mostra o estado no momento em que a página é aberta) e fora dos buscadores.
export const metadata: Metadata = { title: "Ranking", robots: { index: false, follow: false } };

export default async function PublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ aba?: string; jogador?: string }>;
}) {
  const { token } = await params;
  const { aba, jogador } = await searchParams;
  const view = await getPublicChampionship(token);
  if (!view) notFound();
  return (
    <>
      {isDemo && <DemoBanner />}
      <PublicBoard view={view} token={token} tab={aba} player={jogador} />
    </>
  );
}
