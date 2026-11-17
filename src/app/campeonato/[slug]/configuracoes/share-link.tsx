"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { regenerateShareLink } from "./actions";

export function ShareLink({ slug, token: initialToken }: { slug: string; token: string }) {
  const [token, setToken] = useState(initialToken);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  const url = () => `${window.location.origin}/publico/${token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      toast.success("Link copiado.");
    } catch {
      toast.error("Não deu para copiar. Selecione o link e copie à mão.");
    }
  }

  function regenerate() {
    start(async () => {
      const r = await regenerateShareLink(slug);
      setConfirming(false);
      if (r?.token) setToken(r.token);
      if (r?.error) toast.error(r.error);
      else toast.success(r?.ok ?? "Novo link gerado.");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-mute">Quem tem o link vê o ranking e o placar ao vivo, só para leitura. Não precisa de conta.</p>
      <input
        readOnly
        aria-label="Link público"
        value={`/publico/${token}`}
        onFocus={(e) => e.currentTarget.select()}
        className="h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 font-mono text-base"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="min-h-11 rounded-[10px] bg-felt px-4 text-[15px] text-white">
          Copiar link
        </button>
        {!confirming ? (
          <button type="button" onClick={() => setConfirming(true)} className="min-h-11 rounded-[10px] border border-line-strong px-4 text-[15px]">
            Gerar novo link
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={regenerate}
              className="min-h-11 rounded-[10px] bg-copas px-4 text-[15px] text-white disabled:opacity-60"
            >
              {pending ? "Gerando…" : "Sim, derrubar o link atual"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-[10px] border border-line-strong px-4 text-[15px]">
              Cancelar
            </button>
          </>
        )}
      </div>
      {confirming && <p className="text-[13px] text-copas-dark">Quem já recebeu o link atual deixa de ver o campeonato.</p>}
    </div>
  );
}
