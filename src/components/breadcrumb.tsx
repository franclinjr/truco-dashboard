import Link from "next/link";

export type Crumb = { label: string; href?: string };

/** Trilha de navegação: todos os itens com `href` são links; o último é a página atual. */
export function Breadcrumb({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Trilha de navegação" className={`w-full min-w-0 ${className}`}>
      <ol className="flex w-full flex-nowrap items-center gap-x-1.5 text-sm text-mute">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${item.label}`} className="flex min-w-0 items-center gap-1.5">
              {item.href && !last ? (
                <Link href={item.href} className="inline-flex min-h-11 min-w-0 items-center rounded underline-offset-4 hover:text-felt hover:underline md:max-w-xs">
                  <span className="truncate">{item.label}</span>
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={`min-w-0 truncate md:max-w-xs ${last ? "font-medium text-ink" : ""}`}>
                  {item.label}
                </span>
              )}
              {!last && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-faint">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
