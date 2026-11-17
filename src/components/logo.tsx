import { SUIT_PATHS } from "./suit";

/**
 * Identidade do app: carta com ♣ e gráfico de barras (ícone) + "truco" sobre "dashboard".
 * `tone="light"` é para fundo claro; `tone="dark"` é a versão invertida para o verde mesa.
 * O texto usa textLength para as duas palavras terem a mesma largura e ficarem alinhadas ao ícone.
 */
const TONES = {
  light: {
    square: "var(--color-felt)",
    card: "#ffffff",
    club: "var(--color-espadas)",
    bar1: "var(--color-felt)",
    title: "var(--color-felt)",
    subtitle: "var(--color-ink)",
  },
  dark: {
    square: "#ffffff",
    card: "var(--color-felt)",
    club: "#ffffff",
    bar1: "#ffffff",
    title: "#ffffff",
    subtitle: "var(--color-gold)",
  },
} as const;

export type LogoTone = keyof typeof TONES;

const FONT = "var(--font-open-sans), system-ui, sans-serif";

function Mark({ tone }: { tone: LogoTone }) {
  const t = TONES[tone];
  return (
    <>
      <rect width="100" height="100" rx="26" fill={t.square} />
      <rect x="24" y="17" width="51" height="66" rx="7" fill={t.card} />
      <path d={SUIT_PATHS.c} transform="translate(29 23) scale(0.6)" fill={t.club} />
      <rect x="31" y="56" width="9" height="17" rx="2" fill={t.bar1} />
      <rect x="44" y="44" width="9" height="29" rx="2" fill="var(--color-gold)" />
      <rect x="57" y="61" width="9" height="12" rx="2" fill="var(--color-copas)" />
    </>
  );
}

/** Só o ícone (carta com gráfico), quadrado. */
export function LogoMark({ size = 40, tone = "light", className }: { size?: number; tone?: LogoTone; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Truco Dashboard" className={className}>
      <Mark tone={tone} />
    </svg>
  );
}

/** Ícone + "truco" / "dashboard". `height` é a altura do ícone em px. */
export function Logo({ height = 40, tone = "light", className }: { height?: number; tone?: LogoTone; className?: string }) {
  const t = TONES[tone];
  return (
    <svg
      width={(height * 320) / 100}
      height={height}
      viewBox="0 0 320 100"
      role="img"
      aria-label="Truco Dashboard"
      className={className}
      style={{ flex: "0 0 auto" }}
    >
      <Mark tone={tone} />
      <text
        x="124"
        y="60"
        fontSize="72"
        fontWeight="800"
        fill={t.title}
        fontFamily={FONT}
        textLength="196"
        lengthAdjust="spacing"
      >
        truco
      </text>
      <text
        x="125"
        y="93"
        fontSize="36"
        fontWeight="500"
        fill={t.subtitle}
        fontFamily={FONT}
        textLength="196"
        lengthAdjust="spacing"
      >
        dashboard
      </text>
    </svg>
  );
}
