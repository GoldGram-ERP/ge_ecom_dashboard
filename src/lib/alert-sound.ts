// The live alerts' chime, made with the Web Audio API (no sound file to load or cache).
// Browsers only allow sound after the person has interacted with the page once, so the audio
// context is created on the first click or key press and reused after that.

/** localStorage: "off" when this browser muted the alert sound. */
export const SOUND_KEY = "gg_alert_sound";

/** The notes of each chime: frequency in Hz and when it starts, in seconds. */
export const CHIMES = {
  // Two notes going up: a new order.
  order_placed: [
    { hz: 880, at: 0 },
    { hz: 1318.5, at: 0.14 },
  ],
  // One softer note: payment photos.
  proof_uploaded: [{ hz: 1046.5, at: 0 }],
} as const;

export type ChimeKind = keyof typeof CHIMES;

let context: AudioContext | null = null;

/** Called once from a click or key press anywhere: browsers allow sound only after one. */
export function unlockSound(): void {
  if (typeof window === "undefined") return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    // No Web Audio in this browser: alerts stay silent.
  }
}

/** This page's choice; read from the browser's storage the first time it is needed. */
let muted: boolean | null = null;

export function soundMuted(): boolean {
  if (muted === null) {
    try {
      muted = localStorage.getItem(SOUND_KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return muted;
}

const listeners = new Set<() => void>();

/** For `useSyncExternalStore`: runs `listener` whenever mute changes. */
export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSoundMuted(value: boolean): void {
  muted = value;
  for (const listener of listeners) listener();
  try {
    if (value) localStorage.setItem(SOUND_KEY, "off");
    else localStorage.removeItem(SOUND_KEY);
  } catch {
    // Private mode without storage: the choice lasts until the page closes.
  }
}

/** Plays the chime for an alert, unless muted or the browser has not allowed sound yet. */
export function playChime(kind: ChimeKind): void {
  if (soundMuted() || !context || context.state !== "running") return;
  const start = context.currentTime + 0.01;
  for (const note of CHIMES[kind]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = note.hz;
    // A soft bell: quick rise, gentle fade.
    const t = start + note.at;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(t);
    oscillator.stop(t + 0.65);
  }
}
