import Link from "next/link";
import { Suit } from "./suit";

/** Tela provisória das fases seguintes do plano. */
export function ComingSoon({
  title,
  phase,
  back,
  children,
}: {
  title: string;
  phase: string;
  back: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex max-w-xl flex-col gap-5 px-4 py-10">
      <Link href={back.href} className="text-sm text-mute">
        ‹ {back.label}
      </Link>
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-6">
        <Suit suit="d" size={22} />
        <h1 className="text-3xl font-normal tracking-tight">{title}</h1>
        <p className="text-mute">Entra na {phase} do plano de desenvolvimento.</p>
        {children}
      </div>
    </main>
  );
}
