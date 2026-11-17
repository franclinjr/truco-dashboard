import type { History } from "@/lib/domain/history";

const CELL = {
  V: "bg-felt text-white",
  D: "bg-copas text-white",
  none: "bg-line text-mute",
} as const;

const LABEL = { V: "Vitória", D: "Derrota", none: "Não jogou" } as const;

/**
 * Fase dos jogadores, no estilo das tabelas de estatística esportiva: uma faixa de resultados por jogador,
 * a mais recente à direita. No celular mostra as 5 últimas; em tela larga, até 10.
 */
export function FormGrid({ history, limit = 10, compact = 5 }: { history: History; limit?: number; compact?: number }) {
  const total = history.matches.length;
  const shownCount = Math.min(limit, total);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 md:p-5">
      <ul aria-label="Resultado de cada jogador nas últimas partidas" className="flex flex-col divide-y divide-line">
        {history.players.map((p, idx) => {
          const results = p.results.slice(total - shownCount).map((r) => r ?? "none");
          const readable = results.map((r) => LABEL[r].toLowerCase()).join(", ");
          return (
            <li key={p.playerId} aria-label={`${p.name}: ${readable}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span aria-hidden="true" className="w-4 text-right text-xs text-faint tabular-nums">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{p.name}</span>
              <span aria-hidden="true" className="flex overflow-hidden rounded-full">
                {results.map((r, i) => (
                  <span
                    key={i}
                    data-result={r}
                    className={`${i < results.length - compact ? "hidden md:flex" : "flex"} ${CELL[r]} h-8 w-9 items-center justify-center border-l border-white/50 text-[13px] font-bold first:border-l-0 md:w-10`}
                  >
                    {r === "none" ? "–" : r}
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-[13px] text-mute">
        <span className="md:hidden">Últimas {Math.min(compact, total)} partidas</span>
        <span className="hidden md:inline">Últimas {shownCount} partidas</span>, a mais recente à direita. V é vitória e D é derrota.
      </p>
    </div>
  );
}
