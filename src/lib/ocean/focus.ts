export const FOCUS_THEME_IDS = [
  "oceano-quieto",
  "monte-fuji",
  "dirigindo-no-rio",
  "aurora-boreal",
  "varanda-na-savana",
  "nao-me-deixe-sozinho",
  "ultimo-trem-para-casa",
  "debaixo-do-mundo",
  "farol-no-fim-do-mundo",
  "orbita-silenciosa",
] as const;

export type FocusThemeId = (typeof FOCUS_THEME_IDS)[number];

export type ProceduralSound =
  | "ocean"
  | "birds"
  | "office"
  | "car"
  | "cafe"
  | "rain"
  | "binaural"
  | "pad"
  | "none";

export interface FocusTheme {
  id: FocusThemeId;
  name: string;
  tagline: string;
  soundHint: string;
  procedural: ProceduralSound;
}

export const FOCUS_THEMES: FocusTheme[] = [
  {
    id: "oceano-quieto",
    name: "Oceano Quieto",
    tagline: "Um refúgio de frente para o mar, feito para observar as ondas.",
    soundHint: "ondas contínuas e brisa",
    procedural: "ocean",
  },
  {
    id: "monte-fuji",
    name: "Monte Fuji",
    tagline: "Uma casa japonesa tranquila diante do Fuji e de um lago.",
    soundHint: "água, vento e aves distantes",
    procedural: "birds",
  },
  {
    id: "dirigindo-no-rio",
    name: "Dirigindo no Rio",
    tagline: "Uma viagem sem pressa pela orla do Rio no começo da noite.",
    soundHint: "asfalto, motor baixo, vento e mar",
    procedural: "car",
  },
  {
    id: "aurora-boreal",
    name: "Aurora Boreal",
    tagline: "Um motorhome na neve, diante de uma aurora imensa.",
    soundHint: "vento e aquecedor distante",
    procedural: "pad",
  },
  {
    id: "varanda-na-savana",
    name: "Varanda na Savana",
    tagline: "Uma varanda confortável olhando a savana ao longe.",
    soundHint: "vento e aves da savana",
    procedural: "birds",
  },
  {
    id: "nao-me-deixe-sozinho",
    name: "Não me deixe sozinho",
    tagline: "Uma noite acolhedora de trabalho em companhia silenciosa.",
    soundHint: "teclados e murmúrios distantes",
    procedural: "office",
  },
  {
    id: "ultimo-trem-para-casa",
    name: "Último Trem para Casa",
    tagline: "Uma janela de trem quase vazia enquanto a cidade passa.",
    soundHint: "trilhos, vibração e ventilação",
    procedural: "car",
  },
  {
    id: "debaixo-do-mundo",
    name: "Debaixo do Mundo",
    tagline: "Uma sala de observação submarina diante da imensidão azul.",
    soundHint: "água abafada e ambiente submarino",
    procedural: "ocean",
  },
  {
    id: "farol-no-fim-do-mundo",
    name: "Farol no Fim do Mundo",
    tagline: "Um refúgio numa ilha remota, entre o oceano e os penhascos.",
    soundHint: "ondas, vento e chuva fina",
    procedural: "ocean",
  },
  {
    id: "orbita-silenciosa",
    name: "Órbita Silenciosa",
    tagline: "Uma estação espacial minimalista diante da Terra.",
    soundHint: "ventilação e hum suave",
    procedural: "pad",
  },
];

export function isFocusThemeId(value: unknown): value is FocusThemeId {
  return typeof value === "string" && (FOCUS_THEME_IDS as readonly string[]).includes(value);
}

export const FOCUS_PRESETS = [
  { id: "leve", label: "Leve", focus: 15, brk: 5, longBreak: 15 },
  { id: "classico", label: "Clássico", focus: 25, brk: 5, longBreak: 15 },
  { id: "fundo", label: "Fundo", focus: 50, brk: 10, longBreak: 20 },
] as const;

export const FOCUS_SETTINGS_KEY = "oceanquiet.focus.v1";
export const FOCUS_HISTORY_KEY = "oceanquiet.focus-history.v1";

export interface FocusSettings {
  themeId: FocusThemeId;
  focusMinutes: number;
  breakMinutes: number;
  longBreakMinutes: number;
  sessionsUntilLong: number;
  volume: number;
}

export const DEFAULT_FOCUS_SETTINGS: FocusSettings = {
  themeId: "oceano-quieto",
  focusMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  sessionsUntilLong: 4,
  volume: 0.45,
};

/**
 * `theme.png` and `reference.png` are the standard names for new theme folders.
 * Ocean Quiet already has its first artwork under the descriptive filenames below,
 * so it is kept as a supported migration exception instead of duplicating a 2.4 MB
 * image in public.
 */
const THEME_IMAGE_FILENAMES: Record<FocusThemeId, { ui: string; reference: string }> = {
  "oceano-quieto": {
    ui: "ocean-quiet_theme.png",
    reference: "ocean-quiet_reference.png",
  },
  "debaixo-do-mundo": {
    ui: "debaixo-do-mundo_theme.png",
    reference: "debaixo-do-mundo_reference.png",
  },
  "monte-fuji": { ui: "theme.png", reference: "reference.png" },
  "dirigindo-no-rio": { ui: "theme.png", reference: "reference.png" },
  "aurora-boreal": { ui: "theme.png", reference: "reference.png" },
  "varanda-na-savana": { ui: "theme.png", reference: "reference.png" },
  "nao-me-deixe-sozinho": { ui: "theme.png", reference: "reference.png" },
  "ultimo-trem-para-casa": { ui: "theme.png", reference: "reference.png" },
  "farol-no-fim-do-mundo": { ui: "theme.png", reference: "reference.png" },
  "orbita-silenciosa": { ui: "theme.png", reference: "reference.png" },
};

/**
 * Scenes that already have their artwork in /public. The others get a painted
 * gradient built from their palette (see sceneGradient) instead of a broken
 * image. Add a theme here once its theme.png is in its folder.
 */
// Empty for now: the old still images were retired; each scene will get a
// short looping video (loop.mp4 / loop.webm) instead.
const THEMES_WITH_ART: ReadonlySet<FocusThemeId> = new Set<FocusThemeId>([]);

export function themeHasArt(id: FocusThemeId): boolean {
  return THEMES_WITH_ART.has(id);
}

export function themeAssetPaths(id: FocusThemeId) {
  const base = `/focus/themes/${id}`;
  const images = THEME_IMAGE_FILENAMES[id];
  const ui = `${base}/${images.ui}`;
  return {
    /** App-wide visual theme image and Focus fallback when there is no video. */
    ui,
    /** Creative reference only; deliberately not rendered by the app. */
    reference: `${base}/${images.reference}`,
    video: `${base}/loop.webm`,
    videoMp4: `${base}/loop.mp4`,
    audioMp3: `${base}/audio.mp3`,
    audioOgg: `${base}/audio.ogg`,
    /** @deprecated Use `ui`. Kept while callers migrate from the old cover.jpg contract. */
    cover: ui,
  };
}
