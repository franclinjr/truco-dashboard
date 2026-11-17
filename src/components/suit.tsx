export const SUIT_PATHS = {
  s: "M12 2C12 2 4 8.2 4 13.2C4 16.4 6.3 18 8.6 18C9.9 18 11 17.5 11.6 16.7C11.4 18.7 10.6 20.3 9.2 22H14.8C13.4 20.3 12.6 18.7 12.4 16.7C13 17.5 14.1 18 15.4 18C17.7 18 20 16.4 20 13.2C20 8.2 12 2 12 2Z",
  h: "M12 21C12 21 4.5 16.4 2.4 11.8C0.9 8 3.2 4 7 4C9.1 4 10.6 5.1 12 6.9C13.4 5.1 14.9 4 17 4C20.8 4 23.1 8 21.6 11.8C19.5 16.4 12 21 12 21Z",
  d: "M12 2L19.5 12L12 22L4.5 12Z",
  c: "M12 2.5C9.8 2.5 8 4.3 8 6.5C8 7.3 8.2 8 8.6 8.6C8.2 8.5 7.6 8.4 7 8.4C4.8 8.4 3 10.2 3 12.4C3 14.6 4.8 16.4 7 16.4C8.6 16.4 10 15.4 10.7 14.1C10.6 17.2 9.8 19.6 8.2 21.5H15.8C14.2 19.6 13.4 17.2 13.3 14.1C14 15.4 15.4 16.4 17 16.4C19.2 16.4 21 14.6 21 12.4C21 10.2 19.2 8.4 17 8.4C16.4 8.4 15.8 8.5 15.4 8.6C15.8 8 16 7.3 16 6.5C16 4.3 14.2 2.5 12 2.5Z",
} as const;

export type SuitName = keyof typeof SUIT_PATHS;

const DEFAULT_COLOR: Record<SuitName, string> = {
  s: "var(--color-espadas)",
  c: "var(--color-espadas)",
  h: "var(--color-copas)",
  d: "var(--color-copas)",
};

export function Suit({
  suit,
  size = 16,
  color,
  className,
}: {
  suit: SuitName;
  size?: number;
  color?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color ?? DEFAULT_COLOR[suit]}
      aria-hidden="true"
      className={className}
      style={{ flex: "0 0 auto" }}
    >
      <path d={SUIT_PATHS[suit]} />
    </svg>
  );
}
