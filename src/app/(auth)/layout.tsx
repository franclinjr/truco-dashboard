import { Logo } from "@/components/logo";
import { Suit, type SuitName } from "@/components/suit";

const MANILHAS: { rank: string; suit: SuitName; rot: number; x: number; y: number }[] = [
  { rank: "4", suit: "c", rot: -16, x: 0, y: 26 },
  { rank: "7", suit: "h", rot: -5, x: 58, y: 8 },
  { rank: "A", suit: "s", rot: 6, x: 116, y: 8 },
  { rank: "7", suit: "d", rot: 17, x: 168, y: 28 },
];

function Card({ rank, suit }: { rank: string; suit: SuitName }) {
  const red = suit === "h" || suit === "d";
  return (
    <div className="relative h-[134px] w-24 rounded-xl border border-line-strong bg-surface shadow-[0_18px_40px_rgb(0_0_0/0.18)]">
      <span className={`absolute left-2.5 top-2 flex flex-col items-center gap-0.5 text-lg leading-none font-medium ${red ? "text-copas" : "text-espadas"}`}>
        {rank}
        <Suit suit={suit} size={11} />
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <Suit suit={suit} size={40} />
      </span>
    </div>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex bg-felt flex-col gap-8 px-6 pb-10 pt-8 text-white md:w-1/2 md:justify-between md:p-14">
        <Logo tone="dark" height={52} />
        <div aria-hidden="true" className="relative mx-auto h-40 w-[264px] animate-bob">
          {MANILHAS.map((m) => (
            <div key={m.suit} className="absolute" style={{ left: m.x, top: m.y, transform: `rotate(${m.rot}deg)` }}>
              <Card rank={m.rank} suit={m.suit} />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.12em] text-gold">As quatro manilhas</span>
          <p className="text-2xl leading-tight font-normal md:text-3xl">
            Organize o campeonato de truco da firma: placar, ranking e histórico. Quem perde paga o almoço.
          </p>
        </div>
      </aside>
      <main id="conteudo" tabIndex={-1} className="outline-none flex flex-1 items-start justify-center px-6 py-10 md:items-center md:px-14">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  );
}
