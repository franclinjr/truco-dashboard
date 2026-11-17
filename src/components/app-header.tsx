import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/data";
import { Logo } from "./logo";

export function AppHeader({ championship }: { championship?: { name: string; slug?: string } }) {
  return (
    <header className="bg-felt pt-[env(safe-area-inset-top)] text-white [&_:focus-visible]:outline-white">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 md:px-8">
        <Link href="/campeonatos" aria-label="Meus campeonatos" className="inline-flex min-h-11 items-center rounded-lg">
          <Logo tone="dark" height={40} />
        </Link>
        <div className="ml-auto">
          <Suspense fallback={<span aria-hidden="true" className="inline-flex size-9 rounded-full bg-white/20" />}>
            <UserMenu slug={championship?.slug} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function UserMenu({ slug }: { slug?: string }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const initial = user.name.trim().charAt(0).toUpperCase() || "O";
  const first = user.name.trim().split(/\s+/)[0] || "Organizador";
  const item = "flex min-h-11 w-full items-center px-4 text-left text-[15px] text-ink hover:bg-paper";
  const avatar = "inline-flex shrink-0 items-center justify-center rounded-full bg-gold font-medium text-gold-ink";
  return (
    <details className="group relative">
      <summary
        aria-label={`Conta de ${user.name}`}
        className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-white/25 py-1 pl-1 pr-2 text-sm font-medium text-white transition hover:bg-white/10 group-open:bg-white/10 sm:pr-3 [&::-webkit-details-marker]:hidden"
      >
        <span className={`${avatar} size-8 text-sm`}>{initial}</span>
        <span className="hidden max-w-28 truncate sm:inline">{first}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition group-open:rotate-180">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface py-1 text-ink shadow-[0_12px_32px_rgb(0_0_0/0.18)]">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span className={`${avatar} size-10 text-base`}>{initial}</span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-medium text-ink">{user.name}</span>
            <span className="text-xs text-mute">Organizador</span>
          </span>
        </div>
        <Link href="/campeonatos" className={item}>
          Meus campeonatos
        </Link>
        {slug && (
          <Link href={`/campeonato/${slug}/configuracoes`} className={item}>
            Configurações do campeonato
          </Link>
        )}
        <form action={signOut} className="border-t border-line">
          <button type="submit" className={`${item} text-copas-dark`}>
            Sair
          </button>
        </form>
      </div>
    </details>
  );
}

export function DemoBanner() {
  return (
    <p className="bg-gold-tint px-4 py-2 text-center text-xs text-gold-ink">
      Modo demonstração: dados de exemplo. Preencha o <code>.env.local</code> para usar o Supabase.
    </p>
  );
}
