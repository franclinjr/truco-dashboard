import { AppHeader, DemoBanner } from "@/components/app-header";
import { Breadcrumb } from "@/components/breadcrumb";
import { isDemo } from "@/lib/data";
import { NovoForm } from "./novo-form";

export const metadata = { title: "Novo campeonato" };

export default function NovoCampeonatoPage() {
  return (
    <>
      {isDemo && <DemoBanner />}
      <AppHeader />
      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-16 pt-6 md:px-8 md:pt-10">
        <Breadcrumb items={[{ label: "Meus campeonatos", href: "/campeonatos" }, { label: "Novo campeonato" }]} />
        <div className="flex max-w-xl flex-col gap-1.5">
          <h1 className="text-4xl font-normal tracking-tight">Novo campeonato</h1>
          <p className="text-mute">Defina as regras e adicione os jogadores pelo nome. Os jogadores não precisam de conta.</p>
        </div>
        <NovoForm />
      </main>
    </>
  );
}
