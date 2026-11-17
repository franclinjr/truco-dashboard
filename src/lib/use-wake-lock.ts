"use client";

import { useEffect } from "react";

/**
 * Mantém a tela do celular ligada enquanto `active` (placar ao vivo: ninguém quer o aparelho apagando no meio da mão).
 * Sem suporte do navegador, não faz nada. O sistema solta o bloqueio quando a aba some; reativa ao voltar.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;

    const request = async () => {
      try {
        const next = await navigator.wakeLock.request("screen");
        if (stopped) void next.release();
        else lock = next;
      } catch {
        // Bateria baixa ou permissão negada: o app segue funcionando normalmente.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [active]);
}
