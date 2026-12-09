/**
 * Interface sounds: the small, soft feedback when a card is picked up, put
 * down, finished or sent to the trash. Everything is synthesized with the Web
 * Audio API (no files to load), quiet by default, and every scene has its own
 * kit so the sounds belong to the place the person chose:
 *
 * - water: Oceano Quieto, Debaixo do Mundo, Farol no Fim do Mundo
 * - wood:  Monte Fuji, Varanda na Savana
 * - keys:  Dirigindo no Rio, Não me deixe sozinho, Último Trem para Casa
 * - glass: Aurora Boreal, Órbita Silenciosa
 *
 * The person can turn them off or lower them in the header's sound menu.
 */

import { useSyncExternalStore } from "react";
import type { FocusThemeId } from "./focus";

export type UiSound = "pickup" | "drop" | "complete" | "uncomplete" | "trash" | "start";
type Kit = "water" | "wood" | "keys" | "glass";

const KIT_BY_THEME: Record<FocusThemeId, Kit> = {
  "oceano-quieto": "water",
  "debaixo-do-mundo": "water",
  "farol-no-fim-do-mundo": "water",
  "monte-fuji": "wood",
  "varanda-na-savana": "wood",
  "dirigindo-no-rio": "keys",
  "nao-me-deixe-sozinho": "keys",
  "ultimo-trem-para-casa": "keys",
  "aurora-boreal": "glass",
  "orbita-silenciosa": "glass",
};

/* ------------------------------------------------------------------ */
/* Sound settings, shared by the whole app                             */
/*                                                                      */
/* One general switch, then two kinds of sound under it: the interface  */
/* effects (this file) and the ambient music of the Focus screen        */
/* (ambient.ts, played by FocusStage).                                  */
/* ------------------------------------------------------------------ */

export type SoundSettings = {
  /** The general switch. Off silences everything. */
  master: boolean;
  /** Interface effects: pick up, drop, complete, trash. */
  effects: boolean;
  effectsVolume: number;
  /** The scene's ambient music on the Focus screen. */
  ambient: boolean;
  ambientVolume: number;
};
/** @deprecated kept for older imports */
export type UiSoundSettings = SoundSettings;

const SETTINGS_KEY = "oceanquiet.sound.v1";
const LEGACY_UI_KEY = "oceanquiet.ui-sound.v1";
const DEFAULT_SETTINGS: SoundSettings = {
  master: true,
  effects: true,
  effectsVolume: 0.6,
  ambient: true,
  ambientVolume: 0.45,
};

let settings: SoundSettings | null = null;
const listeners = new Set<() => void>();
const clamp01 = (n: unknown, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

function readSettings(): SoundSettings {
  if (settings) return settings;
  settings = DEFAULT_SETTINGS;
  if (typeof window === "undefined") return settings;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SoundSettings>;
      settings = {
        master: bool(p.master, DEFAULT_SETTINGS.master),
        effects: bool(p.effects, DEFAULT_SETTINGS.effects),
        effectsVolume: clamp01(p.effectsVolume, DEFAULT_SETTINGS.effectsVolume),
        ambient: bool(p.ambient, DEFAULT_SETTINGS.ambient),
        ambientVolume: clamp01(p.ambientVolume, DEFAULT_SETTINGS.ambientVolume),
      };
    } else {
      // Carry over the first versions' choices: the effects switch and the
      // Focus screen's volume slider.
      const legacy = JSON.parse(window.localStorage.getItem(LEGACY_UI_KEY) || "{}") as {
        enabled?: unknown;
        volume?: unknown;
      };
      const focus = JSON.parse(window.localStorage.getItem("oceanquiet.focus.v1") || "{}") as {
        volume?: unknown;
      };
      settings = {
        ...DEFAULT_SETTINGS,
        effects: bool(legacy.enabled, DEFAULT_SETTINGS.effects),
        effectsVolume: clamp01(legacy.volume, DEFAULT_SETTINGS.effectsVolume),
        ambientVolume: clamp01(focus.volume, DEFAULT_SETTINGS.ambientVolume),
      };
    }
  } catch {
    /* keep defaults */
  }
  return settings;
}

export function getSoundSettings(): SoundSettings {
  return readSettings();
}

export function setSoundSettings(patch: Partial<SoundSettings>) {
  settings = { ...readSettings(), ...patch };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* private mode: keep it in memory */
  }
  if (master && ctx) master.gain.setTargetAtTime(masterLevel(), ctx.currentTime, 0.03);
  listeners.forEach((fn) => fn());
}

export function useSoundSettings(): SoundSettings {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    readSettings,
    () => DEFAULT_SETTINGS,
  );
}

/** True when interface effects should sound. */
const effectsOn = () => {
  const s = readSettings();
  return s.master && s.effects;
};

/* ------------------------------------------------------------------ */
/* Audio graph: one context, a master gain and a small soft room        */
/* ------------------------------------------------------------------ */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let dry: GainNode | null = null;
let wet: GainNode | null = null;
let noise: AudioBuffer | null = null;
const lastPlayed = new Map<UiSound, number>();

// The whole kit sits well under the ambient sound: these are touches, not alerts.
const masterLevel = () => {
  const s = readSettings();
  return effectsOn() ? 1.5 * Math.pow(s.effectsVolume, 1.5) : 0;
};

function roomImpulse(c: AudioContext, seconds: number) {
  const length = Math.floor(c.sampleRate * seconds);
  const buffer = c.createBuffer(2, length, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.2);
    }
  }
  return buffer;
}

function graph() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = masterLevel();
    // Gentle top-end roll-off so nothing ever sounds sharp.
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 7000;
    master.connect(tone);
    tone.connect(ctx.destination);

    dry = ctx.createGain();
    dry.gain.value = 1;
    dry.connect(master);
    const room = ctx.createConvolver();
    room.buffer = roomImpulse(ctx, 1.8);
    wet = ctx.createGain();
    wet.gain.value = 0.32;
    wet.connect(room);
    room.connect(master);

    const len = ctx.sampleRate;
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { c: ctx, dry: dry!, wet: wet! };
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

type G = { c: AudioContext; dry: GainNode; wet: GainNode };

/** A single voice with a fast attack and an exponential tail. */
function tone(
  g: G,
  {
    freq,
    to,
    glide = 0.08,
    type = "sine",
    at = 0,
    attack = 0.005,
    decay = 0.3,
    level = 0.2,
    send = 0.5,
    lowpass,
  }: {
    freq: number;
    to?: number;
    glide?: number;
    type?: OscillatorType;
    at?: number;
    attack?: number;
    decay?: number;
    level?: number;
    send?: number;
    lowpass?: number;
  },
) {
  const t = g.c.currentTime + 0.005 + at;
  const osc = g.c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + glide);
  const env = g.c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  let out: AudioNode = env;
  osc.connect(env);
  if (lowpass) {
    const f = g.c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = lowpass;
    env.connect(f);
    out = f;
  }
  out.connect(g.dry);
  if (send > 0) {
    const s = g.c.createGain();
    s.gain.value = send;
    out.connect(s);
    s.connect(g.wet);
  }
  osc.start(t);
  osc.stop(t + attack + decay + 0.05);
}

/** A breath of filtered noise: splashes, swishes, the click of wood. */
function hush(
  g: G,
  {
    at = 0,
    decay = 0.12,
    level = 0.05,
    type = "bandpass",
    freq = 1200,
    to,
    q = 0.8,
    send = 0.3,
  }: {
    at?: number;
    decay?: number;
    level?: number;
    type?: BiquadFilterType;
    freq?: number;
    to?: number;
    q?: number;
    send?: number;
  },
) {
  if (!noise) return;
  const t = g.c.currentTime + 0.005 + at;
  const src = g.c.createBufferSource();
  src.buffer = noise;
  const f = g.c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + decay);
  const env = g.c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(f);
  f.connect(env);
  env.connect(g.dry);
  if (send > 0) {
    const s = g.c.createGain();
    s.gain.value = send;
    env.connect(s);
    s.connect(g.wet);
  }
  src.start(t, Math.random() * 0.5);
  src.stop(t + decay + 0.05);
}

/** A struck bar or bell: a fundamental plus a few softer partials. */
function bell(g: G, freq: number, at: number, level: number, decay: number, partials: [number, number][], send = 0.6) {
  tone(g, { freq, at, level, decay, send });
  partials.forEach(([ratio, amount]) =>
    tone(g, { freq: freq * ratio, at, level: level * amount, decay: decay * 0.45, send }),
  );
}

/* ------------------------------------------------------------------ */
/* The four kits                                                       */
/* ------------------------------------------------------------------ */

const KITS: Record<Kit, Record<UiSound, (g: G) => void>> = {
  water: {
    // A small bubble rising as the card leaves the table.
    pickup: (g) => tone(g, { freq: 420, to: 760, glide: 0.07, decay: 0.12, level: 0.12, send: 0.35 }),
    // A drop landing on still water.
    drop: (g) => {
      tone(g, { freq: 1250, to: 420, glide: 0.07, decay: 0.16, level: 0.16, send: 0.45 });
      hush(g, { at: 0.02, decay: 0.09, level: 0.025, freq: 2400, to: 700, q: 0.6 });
    },
    // A drop, then two soft bells across the water.
    complete: (g) => {
      tone(g, { freq: 980, to: 520, glide: 0.06, decay: 0.12, level: 0.12, send: 0.4 });
      bell(g, 783.99, 0.07, 0.11, 1.1, [[2.01, 0.25]]);
      bell(g, 1174.66, 0.19, 0.08, 1.3, [[2.0, 0.2]]);
    },
    uncomplete: (g) => tone(g, { freq: 560, to: 330, glide: 0.12, decay: 0.16, level: 0.08, send: 0.3 }),
    // A wave pulling back.
    trash: (g) => hush(g, { decay: 0.42, level: 0.13, type: "lowpass", freq: 2600, to: 300, q: 0.5, send: 0.4 }),
    // Starting a focus block: a slow swell, then one clear drop.
    start: (g) => {
      hush(g, { decay: 0.7, level: 0.05, type: "lowpass", freq: 400, to: 1400, q: 0.4, send: 0.5 });
      bell(g, 587.33, 0.32, 0.1, 1.4, [[2.0, 0.2]]);
    },
  },
  wood: {
    // A temple block, then a tine: the session begins.
    start: (g) => {
      tone(g, { freq: 330, decay: 0.12, level: 0.16, send: 0.4 });
      hush(g, { decay: 0.04, level: 0.04, freq: 1500, q: 3 });
      bell(g, 659.25, 0.18, 0.13, 1.2, [[2.76, 0.12], [5.4, 0.04]], 0.5);
    },
    pickup: (g) => {
      tone(g, { freq: 980, type: "triangle", decay: 0.05, level: 0.09, send: 0.2 });
      hush(g, { decay: 0.03, level: 0.03, freq: 3200, q: 2 });
    },
    // A soft wooden tock.
    drop: (g) => {
      tone(g, { freq: 440, to: 400, glide: 0.04, decay: 0.09, level: 0.2, send: 0.3 });
      tone(g, { freq: 1210, decay: 0.04, level: 0.05, send: 0.2 });
      hush(g, { decay: 0.035, level: 0.05, freq: 1800, q: 3 });
    },
    // Two kalimba tines.
    complete: (g) => {
      bell(g, 587.33, 0, 0.16, 0.9, [[2.76, 0.12], [5.4, 0.05]], 0.45);
      bell(g, 880, 0.13, 0.13, 1.1, [[2.76, 0.1], [5.4, 0.04]], 0.45);
    },
    uncomplete: (g) => tone(g, { freq: 392, to: 350, glide: 0.05, type: "triangle", decay: 0.09, level: 0.09, send: 0.2 }),
    // Paper folding into a basket.
    trash: (g) => {
      hush(g, { decay: 0.16, level: 0.06, freq: 3000, to: 1200, q: 0.9, send: 0.2 });
      hush(g, { at: 0.12, decay: 0.12, level: 0.05, freq: 1600, to: 600, q: 0.9, send: 0.2 });
      tone(g, { freq: 300, at: 0.2, decay: 0.08, level: 0.08, send: 0.2 });
    },
  },
  keys: {
    // A felt chord to open the session.
    start: (g) => {
      tone(g, { freq: 261.63, decay: 1.2, level: 0.08, lowpass: 1200, send: 0.5 });
      tone(g, { freq: 392, at: 0.06, decay: 1.2, level: 0.07, lowpass: 1400, send: 0.5 });
      tone(g, { freq: 523.25, at: 0.12, decay: 1.3, level: 0.06, lowpass: 1600, send: 0.5 });
    },
    // Felt piano: warm, a little muffled, like a late-night room.
    pickup: (g) => tone(g, { freq: 659.25, type: "triangle", decay: 0.12, level: 0.07, lowpass: 1600, send: 0.35 }),
    drop: (g) => {
      tone(g, { freq: 130.81, to: 110, glide: 0.08, decay: 0.16, level: 0.22, send: 0.25 });
      tone(g, { freq: 523.25, type: "triangle", decay: 0.18, level: 0.06, lowpass: 1400, send: 0.35 });
    },
    // A small major sixth on an electric piano.
    complete: (g) => {
      tone(g, { freq: 523.25, decay: 1.0, level: 0.13, send: 0.55 });
      tone(g, { freq: 1046.5, decay: 0.35, level: 0.03, send: 0.55 });
      tone(g, { freq: 880, at: 0.11, decay: 1.2, level: 0.11, send: 0.55 });
      tone(g, { freq: 1760, at: 0.11, decay: 0.35, level: 0.025, send: 0.55 });
    },
    uncomplete: (g) => tone(g, { freq: 440, to: 392, glide: 0.06, type: "triangle", decay: 0.14, level: 0.06, lowpass: 1400, send: 0.3 }),
    trash: (g) => {
      hush(g, { decay: 0.3, level: 0.05, type: "lowpass", freq: 1800, to: 250, q: 0.5, send: 0.3 });
      tone(g, { freq: 98, at: 0.18, decay: 0.14, level: 0.14, send: 0.2 });
    },
  },
  glass: {
    start: (g) => {
      bell(g, 493.88, 0, 0.07, 1.8, [[2.76, 0.1]], 0.85);
      bell(g, 739.99, 0.2, 0.06, 2.0, [[2.76, 0.08]], 0.85);
    },
    pickup: (g) => tone(g, { freq: 1318.5, decay: 0.18, level: 0.09, send: 0.7 }),
    drop: (g) => bell(g, 987.77, 0, 0.09, 0.5, [[2.76, 0.15]], 0.7),
    // A slow arpeggio of glass: wide and calm.
    complete: (g) => {
      bell(g, 659.25, 0, 0.09, 1.6, [[2.76, 0.12]], 0.8);
      bell(g, 987.77, 0.12, 0.075, 1.6, [[2.76, 0.1]], 0.8);
      bell(g, 1318.5, 0.24, 0.06, 1.8, [[2.76, 0.08]], 0.8);
    },
    uncomplete: (g) => tone(g, { freq: 880, to: 740, glide: 0.1, decay: 0.25, level: 0.05, send: 0.6 }),
    trash: (g) => {
      hush(g, { decay: 0.5, level: 0.09, freq: 4200, to: 600, q: 1.2, send: 0.7 });
      tone(g, { freq: 1567.98, to: 783.99, glide: 0.4, decay: 0.45, level: 0.05, send: 0.7 });
    },
  },
};

function activeKit(): Kit {
  if (typeof document === "undefined") return "water";
  const id = document.documentElement.dataset.oqTheme as FocusThemeId | undefined;
  return (id && KIT_BY_THEME[id]) || "water";
}

/** Plays one interface sound in the active scene's kit. Safe to call anywhere. */
export function playUiSound(sound: UiSound, options: { theme?: FocusThemeId } = {}): void {
  if (!effectsOn()) return;
  // The same sound twice in a blink would only be noise.
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - (lastPlayed.get(sound) ?? -Infinity) < 60) return;
  lastPlayed.set(sound, now);
  try {
    const g = graph();
    if (!g) return;
    const kit = options.theme ? KIT_BY_THEME[options.theme] : activeKit();
    KITS[kit][sound](g);
  } catch {
    /* audio is a nicety; never break the interaction for it */
  }
}

// Dev only: lets the sound kits be auditioned and measured from the console.
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  (window as unknown as { __oqPlay?: typeof playUiSound }).__oqPlay = playUiSound;
}
