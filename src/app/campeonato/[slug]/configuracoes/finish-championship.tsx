"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useDialog } from "@/lib/use-dialog";
import { setChampionshipStatus } from "./actions";

/**
 * Finalizar campeonato: muda o status para "Encerrado". Ele continua na lista e nas páginas (inclusive no link público),
 * só que com o selo de encerrado e sem aceitar novas partidas. Dá para reabrir.
 */
export function FinishChampionship({ slug, name, finished }: { slug: string; name: string; finished: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function change(next: "ativo" | "encerrado") {
    start(async () => {
      const r = await setChampionshipStatus(slug, next);
      setConfirming(false);
      if (r.error) toast.error(r.error);
      else {
        toast.success(r.ok ?? "Status atualizado.");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center gap-2.5">
        <span
          className={`inline-flex min-h-8 items-center rounded-full px-3 text-sm font-medium ${finished ? "bg-gold-tint text-gold-ink" : "bg-felt-tint text-felt-dark"}`}
        >
          {finished ? "Encerrado" : "Em andamento"}
        </span>
      </div>
      <p className="text-[15px] text-mute">
        {finished
          ? "O campeonato está encerrado: continua visível com o ranking e o histórico, mas não aceita novas partidas. Se precisar, reabra para voltar a registrar."
          : "Ao finalizar, o campeonato continua visível (ranking, partidas e link público), com o status Encerrado, mas deixa de aceitar novas partidas. Você pode reabrir depois."}
      </p>
      {finished ? (
        <button
          type="button"
          onClick={() => change("ativo")}
          disabled={pending}
          className="min-h-12 self-start rounded-[10px] border border-line-strong bg-surface px-5 text-[15px] font-medium transition active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "Reabrindo…" : "Reabrir campeonato"}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="min-h-12 self-start rounded-[10px] bg-felt px-5 text-[15px] font-medium text-white transition hover:bg-felt-dark active:scale-[0.98]"
        >
          Finalizar campeonato
        </button>
      )}
      {confirming && <ConfirmFinish name={name} busy={pending} onBack={() => setConfirming(false)} onConfirm={() => change("encerrado")} />}
    </div>
  );
}

function ConfirmFinish({ name, busy, onBack, onConfirm }: { name: string; busy: boolean; onBack: () => void; onConfirm: () => void }) {
  const dialogRef = useDialog<HTMLDivElement>(() => {
    if (!busy) onBack();
  });
  return (
    <div className="fixed inset-0 z-20 bg-black/40 md:flex md:items-center md:justify-center" onClick={busy ? undefined : onBack}>
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="finalizar-titulo"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 flex animate-rise flex-col gap-3 rounded-t-[22px] bg-surface px-[18px] pb-[max(env(safe-area-inset-bottom),28px)] pt-5 md:static md:w-[440px] md:rounded-[20px] md:p-6"
      >
        <span id="finalizar-titulo" className="text-[22px] font-medium tracking-tight">
          Finalizar {name}?
        </span>
        <p className="text-[15px] text-mute">
          O campeonato continua aparecendo para todos, com o status Encerrado, mas não aceita novas partidas. Dá para reabrir nas configurações.
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onBack} disabled={busy} className="min-h-[52px] rounded-[10px] border border-line-strong font-medium disabled:opacity-60">
            Voltar
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="min-h-[52px] rounded-[10px] bg-felt font-medium text-white disabled:opacity-60">
            {busy ? "Finalizando…" : "Sim, finalizar"}
          </button>
        </div>
      </div>
    </div>
  );
}
