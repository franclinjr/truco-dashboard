/**
 * Retorno tátil e sonoro do placar. Vibração só existe no Android (iOS não oferece a API),
 * então o som (tom curto via Web Audio) cobre os dois. O usuário pode silenciar o som.
 */

const SOUND_KEY = "truco:som";

export const readSoundEnabled = (): boolean => {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
};

export const writeSoundEnabled = (on: boolean) => {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    // Sem armazenamento: vale só nesta visita.
  }
};

let ctx: AudioContext | null = null;

function beep(freq: number, ms: number) {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000);
  } catch {
    // Áudio bloqueado pelo navegador: segue sem som.
  }
}

export type Feedback = "ponto" | "menos" | "truco" | "correr" | "fim";

const PATTERNS: Record<Feedback, { vibrate: number | number[]; freq: number; ms: number }> = {
  ponto: { vibrate: 15, freq: 880, ms: 90 },
  menos: { vibrate: 8, freq: 440, ms: 80 },
  truco: { vibrate: [20, 40, 20], freq: 660, ms: 140 },
  correr: { vibrate: [10, 30, 10], freq: 330, ms: 140 },
  fim: { vibrate: [40, 60, 40, 60, 80], freq: 1040, ms: 260 },
};

export function feedback(kind: Feedback, sound: boolean) {
  const p = PATTERNS[kind];
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(p.vibrate);
  if (sound) beep(p.freq, p.ms);
}
