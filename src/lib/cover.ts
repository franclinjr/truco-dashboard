import type { SuitName } from "@/components/suit";

/** Cores da capa (cor lisa, sem textura). A chave é o que vai para o banco. */
export const COLORS = [
  { key: "verde", label: "Verde mesa", hex: "#1f5c46" },
  { key: "vinho", label: "Vinho", hex: "#7a2430" },
  { key: "grafite", label: "Grafite", hex: "#2b3140" },
  { key: "azul", label: "Azul noite", hex: "#1f3a5f" },
  { key: "cobre", label: "Cobre", hex: "#8a4b1f" },
  { key: "ameixa", label: "Ameixa", hex: "#4a2c5a" },
] as const;

export type CoverColor = (typeof COLORS)[number]["key"];

export const COLOR_KEYS = COLORS.map((c) => c.key) as [CoverColor, ...CoverColor[]];

export interface Cover {
  colorKey: CoverColor;
  color: string; // hex
  suit: SuitName;
}

const colorByKey = (v: unknown) => COLORS.find((c) => c.key === v);

const SUITS: readonly SuitName[] = ["s", "h", "c"];
/** Cores sorteadas pelo slug quando o organizador não escolheu nenhuma (as três capas originais). */
const DEFAULT_COLORS: readonly CoverColor[] = ["verde", "vinho", "grafite"];

/**
 * Capa do campeonato: a cor que o organizador escolheu; sem escolha, o padrão estável vindo do slug
 * (não da posição na lista, que muda quando entra outro campeonato). Cor desconhecida cai no padrão.
 */
export function coverFor(slug: string, pref?: { color?: string | null }): Cover {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const color = colorByKey(pref?.color) ?? colorByKey(DEFAULT_COLORS[h % DEFAULT_COLORS.length])!;
  return { colorKey: color.key, color: color.hex, suit: SUITS[h % SUITS.length] };
}

/** Capa sem slug (link público): a cor escolhida ou o verde padrão. */
export function coverFromPref(pref?: { color?: string | null }) {
  const color = colorByKey(pref?.color) ?? COLORS[0];
  return { colorKey: color.key, color: color.hex };
}
