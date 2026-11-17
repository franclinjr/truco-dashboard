"use client";

import { toast } from "sonner";

/** Copia o link público completo (endereço do site + /publico/token) para a área de transferência e avisa com um toast. */
export function ShareButton({ token }: { token: string }) {
  async function share() {
    const url = `${window.location.origin}/publico/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    } catch {
      // Sem permissão de área de transferência: mostra o link para copiar à mão.
      window.prompt("Copie o link do campeonato:", url);
      toast.info("Copie o link.");
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label="Compartilhar"
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-sm font-medium sm:px-3.5"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
      </svg>
      <span className="hidden sm:inline">Compartilhar</span>
    </button>
  );
}
