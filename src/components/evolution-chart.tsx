"use client";

import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from "recharts";
import type { History } from "@/lib/domain/history";

type Mode = "positions" | "points";

/** Cores por jogador (ordem alfabética, para a cor seguir a pessoa e não a posição) + um formato de marcador por cor. */
const COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#6250d6"];
const SHAPES = ["circle", "square", "triangle", "diamond", "plus", "cross"] as const;
type Shape = (typeof SHAPES)[number];

const MAX_MARKERS = 24; // acima disso só o ponto sob o cursor/último ganha marcador

function Marker({ shape, x, y, r = 4.5, color }: { shape: Shape; x: number; y: number; r?: number; color: string }) {
  const ring = { stroke: "var(--color-surface)", strokeWidth: 1.5 } as const;
  switch (shape) {
    case "circle":
      return <circle cx={x} cy={y} r={r} fill={color} {...ring} />;
    case "square":
      return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={1.5} fill={color} {...ring} />;
    case "triangle":
      return <path d={`M${x} ${y - r - 1}L${x + r + 1} ${y + r}L${x - r - 1} ${y + r}Z`} fill={color} {...ring} strokeLinejoin="round" />;
    case "diamond":
      return <path d={`M${x} ${y - r - 1}L${x + r + 1} ${y}L${x} ${y + r + 1}L${x - r - 1} ${y}Z`} fill={color} {...ring} strokeLinejoin="round" />;
    case "plus":
      return <path d={`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" />;
    case "cross":
      return <path d={`M${x - r + 1} ${y - r + 1}L${x + r - 1} ${y + r - 1}M${x + r - 1} ${y - r + 1}L${x - r + 1} ${y + r - 1}`} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" />;
  }
}

type Look = { color: string; shape: Shape };

type TipProps = {
  active?: boolean;
  label?: number | string;
  payload?: readonly { dataKey?: unknown; value?: unknown }[];
};

function ChartTip({
  active,
  label,
  payload,
  mode,
  selected,
  look,
  nameOf,
}: TipProps & { mode: Mode; selected: string | null; look: Map<string, Look>; nameOf: Map<string, string> }) {
  if (!active || !payload?.length) return null;
  const rows = payload
    .filter((r) => r.dataKey !== undefined && r.value !== undefined)
    .map((r) => ({ id: String(r.dataKey), value: Number(r.value) }))
    .sort((a, b) => (mode === "positions" ? a.value - b.value : b.value - a.value));
  return (
    <div className="min-w-40 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm shadow-[0_8px_24px_rgb(0_0_0/0.12)]">
      <p className="mb-1.5 text-xs font-medium text-mute">Após a partida {label}</p>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => {
          const l = look.get(r.id)!;
          return (
            <li key={r.id} className={`flex items-center gap-2 ${selected && selected !== r.id ? "text-faint" : ""}`}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <Marker shape={l.shape} x={7} y={7} r={4} color={l.color} />
              </svg>
              <span className={`flex-1 ${selected === r.id ? "font-medium" : ""}`}>{nameOf.get(r.id)}</span>
              <span className="tabular-nums">{mode === "positions" ? `${r.value}º` : `${r.value} pt${r.value === 1 ? "" : "s"}`}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Evolução do ranking partida a partida (Recharts): posição ou pontos acumulados de cada jogador.
 * Tocar num jogador destaca a linha dele e deixa as outras em cinza; passar o mouse (ou tocar) no gráfico
 * mostra o ranking daquela partida.
 */
export function EvolutionChart({ history }: { history: History }) {
  const [mode, setMode] = useState<Mode>("positions");
  const [selected, setSelected] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);
  const [narrow, setNarrow] = useState(false);

  // Respeita prefers-reduced-motion (sem animação das linhas) e simplifica o desenho em tela estreita.
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 639px)");
    const sync = () => {
      setReduced(motion.matches);
      setNarrow(small.matches);
    };
    sync();
    motion.addEventListener("change", sync);
    small.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      small.removeEventListener("change", sync);
    };
  }, []);

  const n = history.matches.length;
  const P = history.players.length;

  const look = useMemo(() => {
    const byName = [...history.players].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    return new Map<string, Look>(byName.map((p, i) => [p.playerId, { color: COLORS[i % COLORS.length], shape: SHAPES[i % SHAPES.length] }]));
  }, [history.players]);
  const nameOf = useMemo(() => new Map(history.players.map((p) => [p.playerId, p.name])), [history.players]);

  const data = useMemo(
    () =>
      history.matches.map((_, i) => {
        const row: Record<string, number> = { partida: i + 1 };
        for (const p of history.players) row[p.playerId] = mode === "positions" ? p.positions[i] : p.points[i];
        return row;
      }),
    [history, mode],
  );

  const maxPoints = Math.max(1, ...history.players.flatMap((p) => p.points));
  const step = Math.max(1, Math.ceil(maxPoints / 5));
  const yMax = Math.ceil(maxPoints / step) * step;
  const yTicks = mode === "positions" ? Array.from({ length: P }, (_, k) => k + 1) : Array.from({ length: yMax / step + 1 }, (_, k) => k * step);
  const xStep = Math.max(1, Math.ceil(n / 10));
  const xTicks = history.matches.map((_, i) => i + 1).filter((v) => (v - 1) % xStep === 0);

  // Linha destacada por último, para ficar por cima das outras.
  const drawOrder = [...history.players].sort((a, b) => Number(a.playerId === selected) - Number(b.playerId === selected));
  const leader = history.players[0];
  const summary = `Evolução de ${mode === "positions" ? "posição" : "pontos"} de ${P} jogadores ao longo de ${n} partidas. Líder atual: ${leader.name}.`;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="O que mostrar" className="inline-flex rounded-full bg-paper p-1">
          {(
            [
              ["positions", "Posição"],
              ["points", "Pontos"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
              className={`min-h-11 rounded-full px-4 text-sm font-medium transition ${mode === key ? "bg-felt text-white shadow-sm" : "text-mute hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Destacar jogador" className="flex min-w-0 basis-full flex-wrap gap-1.5 sm:flex-1 sm:basis-0 sm:justify-end">
          {history.players.map((p) => {
            const l = look.get(p.playerId)!;
            const on = selected === p.playerId;
            return (
              <button
                key={p.playerId}
                type="button"
                aria-pressed={on}
                onClick={() => setSelected(on ? null : p.playerId)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm transition ${on ? "border-ink bg-paper font-medium" : "border-line-strong bg-surface hover:bg-paper"}`}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <Marker shape={l.shape} x={7} y={7} r={4} color={l.color} />
                </svg>
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <div role="img" aria-label={summary} className="h-[300px] w-full overflow-x-clip md:h-[340px]">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 300 }}>
          <LineChart data={data} margin={{ top: 12, right: mode === "positions" ? (narrow ? 48 : 58) : 16, bottom: 4, left: -12 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="3 4" />
            <XAxis
              dataKey="partida"
              ticks={xTicks}
              tickLine={false}
              axisLine={{ stroke: "var(--color-line-strong)" }}
              tick={{ fill: "var(--color-faint)", fontSize: 12 }}
              padding={{ left: 12, right: 12 }}
              label={{ value: "Partida", position: "insideBottom", offset: -2, fill: "var(--color-faint)", fontSize: 12 }}
              height={40}
            />
            <YAxis
              reversed={mode === "positions"}
              domain={mode === "positions" ? [0.6, P + 0.4] : [0, yMax]}
              ticks={yTicks}
              interval={0}
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              width={44}
              tick={{ fill: "var(--color-faint)", fontSize: 12 }}
              tickFormatter={(v: number) => (mode === "positions" ? `${v}º` : String(v))}
            />
            <Tooltip content={(t: TipProps) => <ChartTip {...t} mode={mode} selected={selected} look={look} nameOf={nameOf} />} cursor={{ stroke: "var(--color-line-strong)", strokeDasharray: "4 4" }} isAnimationActive={false} />
            {drawOrder.map((p) => {
              const l = look.get(p.playerId)!;
              const dim = selected !== null && selected !== p.playerId;
              const color = dim ? "var(--color-line-strong)" : l.color;
              return (
                <Line
                  key={p.playerId}
                  dataKey={p.playerId}
                  name={p.name}
                  type={narrow ? "linear" : "monotone"}
                  stroke={color}
                  strokeWidth={selected === p.playerId ? 3.5 : narrow ? 1.75 : 2.25}
                  strokeLinecap="round"
                  isAnimationActive={!reduced}
                  animationDuration={700}
                  dot={(d: { cx?: number; cy?: number; index?: number }) =>
                    (!narrow && n <= MAX_MARKERS) || d.index === n - 1 || d.index === 0 ? (
                      <Marker key={d.index} shape={l.shape} x={d.cx ?? 0} y={d.cy ?? 0} r={dim ? 3 : 4.5} color={color} />
                    ) : (
                      <g key={d.index} />
                    )
                  }
                  activeDot={(d: { cx?: number; cy?: number }) => <Marker shape={l.shape} x={d.cx ?? 0} y={d.cy ?? 0} r={dim ? 4 : 6} color={color} />}
                >
                  {mode === "positions" && (
                    <LabelList
                      dataKey={p.playerId}
                      content={(d: { x?: number | string; y?: number | string; index?: number }) =>
                        d.index === n - 1 ? (
                          <text x={Number(d.x) + 11} y={Number(d.y) + 4} fontSize={12} fontWeight={selected === p.playerId ? 600 : 500} fill={dim ? "var(--color-faint)" : "var(--color-ink)"}>
                            {p.name}
                          </text>
                        ) : null
                      }
                    />
                  )}
                </Line>
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="text-[13px] text-mute">
        {mode === "positions" ? "1º fica no topo." : "Cada vitória soma pontos para os jogadores do time vencedor."} Toque num nome para destacar a linha ou no gráfico para ver o ranking de cada partida.
      </p>
    </div>
  );
}
