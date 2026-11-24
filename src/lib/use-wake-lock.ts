"use client";

import { useEffect } from "react";

/**
 * Mantém a tela do celular ligada enquanto `active` (placar ao vivo: ninguém quer o aparelho apagando no meio da mão).
 * Usa a Screen Wake Lock API (HTTPS). Pedida ao abrir e de novo ao voltar à aba e a cada toque, porque o sistema
 * solta o bloqueio ao esconder a aba e o Safari do iPhone só o concede depois de um gesto.
 * Sem suporte do navegador (ou com economia de bateria), não faz nada: o app segue normalmente.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    let requesting = false;

    const request = async () => {
      if (stopped || requesting || (lock && !lock.released)) return;
      requesting = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (stopped) void next.release();
        else lock = next;
      } catch {
        // Economia de bateria ou permissão negada: tenta de novo no próximo toque.
      } finally {
        requesting = false;
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("pointerup", request, { passive: true });
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("pointerup", request);
      void lock?.release();
    };
  }, [active]);
}
