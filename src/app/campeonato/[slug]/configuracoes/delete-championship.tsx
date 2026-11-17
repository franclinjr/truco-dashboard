"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useDialog } from "@/lib/use-dialog";
import { deleteChampionship } from "./actions";

/** Excluir o campeonato: pede confirmação; no banco só muda o status e ele some das telas. */
export function DeleteChampionship({ slug, name }: { slug: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function confirm() {
    start(async () => {
      const r = await deleteChampionship(slug);
      if (r.error) {
        setConfirming(false);
        toast.error(r.error);
        return;
      }
      setDeleted(true);
      toast.success(r.ok ?? "Campeonato excluído.");
      router.push(r.redirectTo ?? "/campeonatos");
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#ebc2bd] bg-copas-tint p-5">
      <p className="text-[15px] text-copas-dark">
        Ao excluir, o campeonato some da sua lista e o link público deixa de funcionar. Não há como desfazer pelo app.
      </p>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={deleted}
        className="min-h-12 self-start rounded-[10px] border border-copas bg-surface px-5 text-[15px] font-medium text-copas-dark transition active:scale-[0.98] disabled:opacity-60"
      >
        Excluir campeonato
      </button>
      {confirming && <ConfirmDelete name={name} busy={pending} onBack={() => setConfirming(false)} onConfirm={confirm} />}
    </div>
  );
}

function ConfirmDelete({ name, busy, onBack, onConfirm }: { name: string; busy: boolean; onBack: () => void; onConfirm: () => void }) {
  const dialogRef = useDialog<HTMLDivElement>(() => {
    if (!busy) onBack();
  });
  return (
    <div className="fixed inset-0 z-20 bg-black/40 md:flex md:items-center md:justify-center" onClick={busy ? undefined : onBack}>
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="excluir-titulo"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 flex animate-rise flex-col gap-3 rounded-t-[22px] bg-surface px-[18px] pb-[max(env(safe-area-inset-bottom),28px)] pt-5 md:static md:w-[440px] md:rounded-[20px] md:p-6"
      >
        <span id="excluir-titulo" className="text-[22px] font-medium tracking-tight">
          Excluir {name}?
        </span>
        <p className="text-[15px] text-mute">
          O campeonato, o ranking e as partidas deixam de aparecer, e o link público para de funcionar. Essa ação não pode ser desfeita pelo app.
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onBack} disabled={busy} className="min-h-[52px] rounded-[10px] border border-line-strong font-medium disabled:opacity-60">
            Voltar
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="min-h-[52px] rounded-[10px] bg-copas font-medium text-white disabled:opacity-60">
            {busy ? "Excluindo…" : "Sim, excluir"}
          </button>
        </div>
      </div>
    </div>
  );
}
