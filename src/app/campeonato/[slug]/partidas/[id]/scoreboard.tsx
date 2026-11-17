"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useEffect, useRef, useState, useTransition } from "react";
import { Breadcrumb } from "@/components/breadcrumb";
import { Suit } from "@/components/suit";
import { useDialog } from "@/lib/use-dialog";
import { useWakeLock } from "@/lib/use-wake-lock";
import { addPoint, handOfEleven, setScore, type Score, type Side } from "@/lib/domain/score";
import { cancelMatchAction, setScoreAction, type ServerScore } from "./actions";

type Props = {
  matchId: string;
  number: number;
  slug: string;
  championshipName: string;
  target: number;
  initial: Score;
  usNames: string;
  themNames: string;
  demo: boolean;
};

const fromServer = (s: ServerScore): Score => ({
  us: s.us,
  them: s.them,
  status: s.status as Score["status"],
  winner: s.winner,
});

// Rascunho no aparelho: os pontos de uma partida em andamento ficam aqui até ela terminar.
const draftKey = (matchId: string) => `truco:placar:${matchId}`;
const readDraft = (matchId: string, target: number): Score | null => {
  try {
    const raw = window.localStorage.getItem(draftKey(matchId));
    if (!raw) return null;
    const d = JSON.parse(raw) as { us: number; them: number };
    const s = setScore(d.us, d.them, target);
    return s.status === "em_andamento" ? s : null;
  } catch {
    return null;
  }
};
const writeDraft = (matchId: string, s: Score | null) => {
  try {
    if (s && s.status === "em_andamento") window.localStorage.setItem(draftKey(matchId), JSON.stringify({ us: s.us, them: s.them }));
    else window.localStorage.removeItem(draftKey(matchId));
  } catch {
    // Sem armazenamento (modo privado): a partida segue funcionando, só não sobrevive a recarregar.
  }
};

/**
 * Os pontos são contados só na tela, sem ida ao servidor. A partida é gravada uma única vez, quando
 * alguém chega ao alvo (set_score fecha a partida e define o vencedor). Enquanto não termina, o placar
 * fica num rascunho neste aparelho, para sobreviver a recarregar a página.
 * Editar uma partida que já estava encerrada grava na hora, porque ela já está no ranking.
 */
export function Scoreboard({ matchId, number, slug, championshipName, target, initial, usNames, themNames, demo }: Props) {
  const [score, setLocal] = useState<Score>(initial);
  const savedClosed = useRef(initial.status === "encerrada"); // o servidor já tem esta partida encerrada
  const editToast = useRef(false); // a próxima gravação é uma edição: avisa com toast quando terminar
  const [unsaved, setUnsaved] = useState(false); // terminou, mas a gravação falhou: tentar de novo
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [startedOpen] = useState(initial.status !== "encerrada"); // terminou nesta tela?
  const [endDismissed, setEndDismissed] = useState(false);
  const [saving, startTransition] = useTransition();
  const router = useRouter();
  const done = score.status === "encerrada";
  const showEnd = done && startedOpen && !endDismissed;
  useWakeLock(!done); // partida ao vivo: a tela não apaga
  const eleven = handOfEleven(score, target);

  // Recupera o rascunho deste aparelho (só existe em partida em andamento).
  useEffect(() => {
    if (initial.status !== "em_andamento") return;
    const draft = readDraft(matchId, target);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage só existe no navegador, depois da hidratação
    if (draft) setLocal(draft);
  }, [matchId, target, initial.status]);

  function commit(next: Score) {
    if (demo) return;
    setUnsaved(false);
    setError(null);
    startTransition(async () => {
      const res = await setScoreAction({ matchId, us: next.us, them: next.them, slug });
      if (res.ok) {
        const server = fromServer(res.score);
        savedClosed.current = server.status === "encerrada";
        writeDraft(matchId, null);
        setLocal(server);
        if (editToast.current) {
          editToast.current = false;
          toast.success(server.status === "encerrada" ? "Placar atualizado." : "Partida reaberta: saiu do ranking até fechar de novo.");
        }
      } else {
        setUnsaved(true);
        setError(res.error);
      }
    });
  }

  // Grava ao terminar (ou ao editar uma partida já encerrada). No meio da partida, só o rascunho.
  function update(next: Score) {
    setLocal(next);
    if (next.status !== "encerrada") setEndDismissed(false);
    setError(null);
    if (next.status === "encerrada" || savedClosed.current) commit(next);
    else writeDraft(matchId, next);
  }

  function cancelMatch() {
    if (demo) {
      writeDraft(matchId, null);
      toast.success("Partida cancelada.");
      router.push(`/campeonato/${slug}`);
      return;
    }
    startTransition(async () => {
      const res = await cancelMatchAction({ matchId, slug });
      if (res.ok) {
        writeDraft(matchId, null);
        toast.success("Partida cancelada.");
        router.push(`/campeonato/${slug}`);
      } else {
        setConfirmingCancel(false);
        toast.error(res.error);
      }
    });
  }

  function tap(side: Side) {
    if (done) return;
    if (navigator.vibrate) navigator.vibrate(12);
    update(addPoint(score, side, target));
  }

  function untap(side: Side) {
    if (done) return;
    if (navigator.vibrate) navigator.vibrate(8);
    update(setScore(side === "us" ? Math.max(0, score.us - 1) : score.us, side === "them" ? Math.max(0, score.them - 1) : score.them, target));
  }

  function save(us: number, them: number) {
    setEditing(false);
    const next = setScore(us, them, target);
    if (savedClosed.current) editToast.current = true; // já está no ranking: grava na hora e avisa ao terminar
    else if (next.status !== "encerrada") toast.success("Placar atualizado.");
    update(next);
  }

  const winnerLabel = score.winner === "us" ? "Zap venceu" : "Copas venceu";
  const endStatus = demo ? "Modo demonstração: nada foi salvo." : unsaved ? "Ainda não foi salva." : saving ? "Salvando…" : "Registrada no ranking.";
  const elevenLabel = eleven === "ferro" ? "Mão de ferro" : eleven === "us" ? "Mão de onze · Zap" : eleven === "them" ? "Mão de onze · Copas" : null;

  return (
    <div className="relative flex min-h-dvh flex-col md:min-h-[calc(100dvh-64px)]">
      <header className="flex items-center gap-1 px-3 pt-[max(env(safe-area-inset-top),8px)] md:border-b md:border-line md:bg-surface md:px-4 md:py-3">
        <Link href={`/campeonato/${slug}`} aria-label="Voltar ao campeonato" className="-ml-1 flex size-11 shrink-0 items-center justify-center rounded-xl md:hidden">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <Breadcrumb
            className="hidden md:block"
            items={[
              { label: "Meus campeonatos", href: "/campeonatos" },
              { label: championshipName, href: `/campeonato/${slug}` },
              { label: `Partida #${number}` },
            ]}
          />
          <h1 className="text-lg font-medium tracking-tight md:text-xl">Partida #{number}</h1>
          <span className="text-xs text-mute">Fecha em {target}</span>
        </div>
        <div role="status" aria-live="polite" className="shrink-0">
          {elevenLabel && !done && (
            <span
              className={`inline-flex min-h-10 animate-rise items-center rounded-full px-4 text-[15px] font-semibold shadow-sm ${
                eleven === "ferro" ? "bg-espadas text-gold" : "bg-gold text-gold-ink"
              }`}
            >
              {elevenLabel}
            </span>
          )}
        </div>
        {!done && (
          <span className="hidden items-center gap-1.5 rounded-full bg-copas-tint px-2.5 py-1 text-xs font-medium text-copas-dark md:inline-flex">
            <span className="size-[7px] animate-live rounded-full bg-copas" />
            Ao vivo
          </span>
        )}
      </header>

      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-2 pb-[max(env(safe-area-inset-bottom),16px)] pt-2 md:px-3.5 md:pb-5 md:pt-3.5">
        {done && !showEnd && (
          <div role="status" className="flex animate-rise flex-col gap-2.5 rounded-2xl bg-felt p-4 text-white">
            <span className="text-xs font-medium uppercase tracking-[0.12em] text-gold">Fim de partida</span>
            <span className="text-2xl font-normal">
              {winnerLabel} {Math.max(score.us, score.them)} × {Math.min(score.us, score.them)}
            </span>
            <span className="text-[13px] text-[#d5e6dc]">{endStatus}</span>
            <Link href={`/campeonato/${slug}`} className="inline-flex min-h-14 items-center justify-center rounded-2xl bg-gold text-base font-medium text-gold-ink">
              Ver ranking
            </Link>
          </div>
        )}

        <div className="relative grid flex-1 grid-cols-2 gap-1 md:gap-0 md:rounded-[20px] md:border md:border-line md:bg-surface md:px-2 md:py-5">
          <TeamSide side="us" label="Zap" names={usNames} value={score.us} lead={score.us > score.them} target={target} disabled={done} onTap={tap} onUndo={untap} />
          <TeamSide side="them" label="Copas" names={themNames} value={score.them} lead={score.them > score.us} target={target} disabled={done} onTap={tap} onUndo={untap} />
          <span aria-hidden="true" className="absolute inset-y-6 left-1/2 hidden border-l border-dashed border-[#e2e2dd] md:block" />
        </div>

        {error && (
          <div role="alert" className="flex flex-col items-center gap-2 text-center text-sm text-copas-dark">
            <p>{error}</p>
            {unsaved && (
              <button type="button" onClick={() => commit(score)} disabled={saving} className="min-h-12 rounded-2xl bg-copas px-5 text-white disabled:opacity-60">
                {saving ? "Salvando…" : "Tentar salvar de novo"}
              </button>
            )}
          </div>
        )}

        <p className="hidden text-center text-xs text-mute md:block">Toque na manilha do time que marcou. Salva ao fechar em {target}.</p>

        <div className={`grid gap-3 ${done ? "grid-cols-1" : "grid-cols-2"}`}>
          {!done && (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="min-h-14 rounded-2xl bg-copas-tint px-3 text-[15px] font-medium text-copas-dark transition active:scale-[0.98]"
            >
              Cancelar partida
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-line px-3 text-[15px] font-medium text-ink transition active:scale-[0.98]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16z" />
              <path d="M13.5 6.5l4 4" />
            </svg>
            Editar placar
          </button>
        </div>
      </main>

      {showEnd && (
        <EndDialog
          winner={score.winner === "us" ? "us" : "them"}
          winnerScore={Math.max(score.us, score.them)}
          loserScore={Math.min(score.us, score.them)}
          status={endStatus}
          failed={unsaved}
          busy={saving}
          slug={slug}
          onRetry={() => commit(score)}
          onClose={() => setEndDismissed(true)}
        />
      )}
      {confirmingCancel && <ConfirmCancel number={number} busy={saving} onBack={() => setConfirmingCancel(false)} onConfirm={cancelMatch} />}
      {editing && <EditSheet initial={score} target={target} number={number} onCancel={() => setEditing(false)} onSave={save} />}
    </div>
  );
}

function TeamSide({
  side,
  label,
  names,
  value,
  lead,
  target,
  disabled,
  onTap,
  onUndo,
}: {
  side: Side;
  label: string;
  names: string;
  value: number;
  lead: boolean;
  target: number;
  disabled: boolean;
  onTap: (s: Side) => void;
  onUndo: (s: Side) => void;
}) {
  const us = side === "us";
  const color = us ? "text-espadas" : "text-copas";
  return (
    <div className="flex min-w-0 flex-col items-center justify-evenly gap-3.5">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className={`inline-flex items-center gap-2 text-[15px] font-semibold uppercase tracking-[0.16em] ${color}`}>
          {label}
          {lead && <span className="size-1.5 rounded-full bg-gold" />}
        </span>
        <span className="text-sm text-mute">{names}</span>
      </div>
      <span aria-live="polite" className={`text-[132px] leading-[0.85] md:text-[120px] font-normal tracking-[-0.05em] tabular-nums ${color}`}>
        {value}
      </span>
      <div className="flex max-w-40 flex-wrap justify-center gap-[3px]" aria-hidden="true">
        {Array.from({ length: target }, (_, i) => (
          <Suit key={i} suit={us ? "c" : "h"} size={10} color={i < value ? undefined : "#e4e4df"} />
        ))}
      </div>
      <button
        type="button"
        onClick={() => onTap(side)}
        disabled={disabled}
        aria-label={`Mais um ponto para ${label}`}
        className="relative size-[min(47vw,224px)] rounded-full transition md:size-[168px] hover:scale-[1.04] hover:bg-[#f6f6f3] active:scale-95 disabled:opacity-45 disabled:hover:scale-100"
      >
        <Suit suit={us ? "c" : "h"} size={148} className="mx-auto size-full" />
        <svg
          aria-hidden="true"
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          className="absolute left-1/2 size-[26%] -translate-x-1/2 -translate-y-1/2"
          style={{ top: "49%" }}
        >
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => onUndo(side)}
        disabled={disabled || value === 0}
        aria-label={`Menos um ponto para ${label}`}
        className="flex h-14 w-28 items-center justify-center rounded-2xl bg-line text-ink transition active:scale-95 disabled:opacity-40"
      >
        <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
    </div>
  );
}

function ConfirmCancel({ number, busy, onBack, onConfirm }: { number: number; busy: boolean; onBack: () => void; onConfirm: () => void }) {
  const dialogRef = useDialog<HTMLDivElement>(() => {
    if (!busy) onBack();
  });
  return (
    <div className="fixed inset-0 z-20 bg-black/40 md:flex md:items-center md:justify-center" onClick={busy ? undefined : onBack}>
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-label="Cancelar partida"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 flex animate-rise flex-col gap-3 rounded-t-[22px] bg-surface px-[18px] pb-[max(env(safe-area-inset-bottom),28px)] pt-5 md:static md:w-[440px] md:rounded-[20px] md:p-6"
      >
        <span className="text-[22px] font-medium tracking-tight">Cancelar a partida #{number}?</span>
        <p className="text-[15px] text-mute">Ela sai da lista e não conta no ranking. Os pontos marcados até agora são descartados e isso não pode ser desfeito.</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onBack} disabled={busy} className="min-h-[52px] rounded-[10px] border border-line-strong font-medium disabled:opacity-60">
            Voltar
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="min-h-[52px] rounded-[10px] bg-copas font-medium text-white disabled:opacity-60">
            {busy ? "Cancelando…" : "Sim, cancelar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditSheet({
  initial,
  target,
  number,
  onCancel,
  onSave,
}: {
  initial: Score;
  target: number;
  number: number;
  onCancel: () => void;
  onSave: (us: number, them: number) => void;
}) {
  const [us, setUs] = useState(initial.us);
  const [them, setThem] = useState(initial.them);
  const dialogRef = useDialog<HTMLDivElement>(onCancel);
  const both = us === target && them === target;
  const note = both
    ? `Só um time pode ter ${target}.`
    : us === target || them === target
      ? `Com ${target}, a partida fecha e vai pro ranking.`
      : initial.status === "encerrada"
        ? "Salvar reabre a partida e tira do ranking."
        : "Ajuste os pontos e salve.";

  const row = (label: string, suit: "c" | "h", v: number, set: (n: number) => void) => (
    <div className="flex items-center justify-between gap-3 border-t border-[#f0f0ec] py-3">
      <span className="inline-flex items-center gap-2.5 text-[17px] font-medium">
        <Suit suit={suit} size={20} />
        {label}
      </span>
      <div className="flex items-center gap-3.5">
        <button type="button" onClick={() => set(Math.max(0, v - 1))} aria-label={`Menos um ponto para ${label}`} className="size-12 rounded-[10px] border border-line-strong text-xl">
          −
        </button>
        <span className="min-w-12 text-center text-[40px] leading-none font-normal tabular-nums">{v}</span>
        <button type="button" onClick={() => set(Math.min(target, v + 1))} aria-label={`Mais um ponto para ${label}`} className="size-12 rounded-[10px] border border-line-strong text-xl">
          +
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-20 bg-black/40 md:flex md:items-center md:justify-center" onClick={onCancel}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Editar placar"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 flex animate-rise flex-col gap-1.5 rounded-t-[22px] bg-surface px-[18px] pb-[max(env(safe-area-inset-bottom),28px)] pt-2.5 md:static md:w-[440px] md:rounded-[20px] md:p-6"
      >
        <span aria-hidden="true" className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-line-strong md:hidden" />
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-[22px] font-medium tracking-tight">Editar placar</span>
          <span className="text-[13px] text-mute">Partida #{number}</span>
        </div>
        {row("Zap", "c", us, setUs)}
        {row("Copas", "h", them, setThem)}
        <p className={`py-2 text-center text-[13px] ${both ? "text-copas-dark" : "text-mute"}`}>{note}</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancel} className="min-h-[52px] rounded-[10px] border border-line-strong font-medium">
            Cancelar
          </button>
          <button
            type="button"
            disabled={both}
            onClick={() => onSave(us, them)}
            className="min-h-[52px] rounded-[10px] bg-felt font-medium text-white disabled:bg-[#f1f1ee] disabled:text-faint"
          >
            Salvar placar
          </button>
        </div>
      </div>
    </div>
  );
}

function EndDialog({
  winner,
  winnerScore,
  loserScore,
  status,
  failed,
  busy,
  slug,
  onRetry,
  onClose,
}: {
  winner: Side;
  winnerScore: number;
  loserScore: number;
  status: string;
  failed: boolean;
  busy: boolean;
  slug: string;
  onRetry: () => void;
  onClose: () => void;
}) {
  const dialogRef = useDialog<HTMLDivElement>(onClose);
  const us = winner === "us";
  const color = us ? "text-espadas" : "text-copas";
  return (
    <div className="fixed inset-0 z-20 bg-black/40 md:flex md:items-center md:justify-center" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fim-titulo"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 flex animate-rise flex-col gap-3 rounded-t-[22px] bg-surface px-[18px] pb-[max(env(safe-area-inset-bottom),28px)] pt-5 md:static md:w-[440px] md:rounded-[20px] md:p-6"
      >
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-felt">Fim de partida</span>
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <span id="fim-titulo" className={`inline-flex items-center gap-2.5 text-[22px] font-medium tracking-tight ${color}`}>
              <Suit suit={us ? "c" : "h"} size={22} />
              {us ? "Zap venceu" : "Copas venceu"}
            </span>
            <span role="status" className="text-[15px] text-mute">
              {status}
            </span>
          </div>
          <span className={`text-[56px] leading-none font-normal tracking-tight tabular-nums ${color}`} aria-label={`${winnerScore} a ${loserScore}`}>
            {winnerScore} × {loserScore}
          </span>
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onClose} className="min-h-[52px] rounded-[10px] border border-line-strong font-medium">
            Fechar
          </button>
          {failed ? (
            <button type="button" onClick={onRetry} disabled={busy} className="min-h-[52px] rounded-[10px] bg-copas font-medium text-white disabled:opacity-60">
              {busy ? "Salvando…" : "Tentar salvar"}
            </button>
          ) : (
            <Link href={`/campeonato/${slug}`} className="inline-flex min-h-[52px] items-center justify-center rounded-[10px] bg-felt font-medium text-white">
              Ver ranking
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
