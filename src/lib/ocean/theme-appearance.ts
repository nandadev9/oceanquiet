import {
  FOCUS_THEME_IDS,
  isFocusThemeId,
  themeAssetPaths,
  themeHasArt,
  type FocusThemeId,
} from "./focus";

export type AppThemeMode = "light" | "dark";

/**
 * Semantic colors that can be consumed anywhere in the app through the
 * corresponding --oq-* custom properties.  They deliberately do not mirror
 * Tailwind's gray scale: each focus scene is free to bring its own mood.
 */
export type ThemePalette = {
  page: string;
  surface: string;
  surfaceRaised: string;
  sidebar: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  accentContrast: string;
  focusRing: string;
  imageOverlay: string;
};

export type ThemeAppearance = {
  id: FocusThemeId;
  mode: AppThemeMode;
  /** The image that may be used as the app-wide visual texture or hero. */
  uiImage: string;
  /** Kept for the future reference-image workflow; it is not rendered yet. */
  referenceImage: string;
  /** Shared so the focus scene and the rest of the app agree on the asset. */
  focusVideo: string;
  /** False while the scene has no artwork yet: use sceneGradient() instead. */
  hasArt: boolean;
  palette: ThemePalette;
};

const moonlitOcean: ThemePalette = {
  // Derived from the new Ocean Quiet artwork: a moonlit navy sea with warm lunar highlights.
  page: "#050b18",
  surface: "#0c1b30",
  surfaceRaised: "#132641",
  sidebar: "#071323",
  text: "#f6f1df",
  muted: "#abc3d9",
  border: "#24445f",
  accent: "#f4c866",
  accentStrong: "#e18a42",
  accentSoft: "#263b58",
  accentContrast: "#071426",
  focusRing: "rgba(244, 200, 102, 0.42)",
  imageOverlay: "rgba(3, 9, 22, 0.64)",
};

function appearance(
  id: FocusThemeId,
  mode: AppThemeMode,
  palette: ThemePalette,
): ThemeAppearance {
  // Asset filenames are defined in one place. Ocean Quiet currently has a
  // descriptive filename, while every new folder follows theme.png/reference.png.
  const assets = themeAssetPaths(id);
  return {
    id,
    mode,
    uiImage: assets.ui,
    referenceImage: assets.reference,
    focusVideo: assets.video,
    hasArt: themeHasArt(id),
    palette,
  };
}

const palettes: Record<FocusThemeId, ThemeAppearance> = {
  "oceano-quieto": appearance("oceano-quieto", "dark", moonlitOcean),
  "monte-fuji": appearance("monte-fuji", "light", {
      page: "#f4f5ee", surface: "#fffefb", surfaceRaised: "#fff8f1", sidebar: "#eef2eb",
      text: "#263a3b", muted: "#6c7c76", border: "#d8dfd4", accent: "#5f8990",
      accentStrong: "#3f6970", accentSoft: "#d9eceb", accentContrast: "#ffffff",
      focusRing: "rgba(95, 137, 144, 0.28)", imageOverlay: "rgba(244, 245, 238, 0.8)",
  }),
  "dirigindo-no-rio": appearance("dirigindo-no-rio", "dark", {
      page: "#091a2e", surface: "#102640", surfaceRaised: "#17334d", sidebar: "#0b2037",
      text: "#f2f7fb", muted: "#a4c0d3", border: "#294661", accent: "#65c4df",
      accentStrong: "#f4aa66", accentSoft: "#174c68", accentContrast: "#071925",
      focusRing: "rgba(101, 196, 223, 0.34)", imageOverlay: "rgba(9, 26, 46, 0.76)",
  }),
  "aurora-boreal": appearance("aurora-boreal", "dark", {
      page: "#071625", surface: "#102235", surfaceRaised: "#173047", sidebar: "#0a1b2c",
      text: "#edf8f5", muted: "#a6c4c5", border: "#294859", accent: "#56d6bc",
      accentStrong: "#87d7ff", accentSoft: "#164e54", accentContrast: "#06141c",
      focusRing: "rgba(86, 214, 188, 0.34)", imageOverlay: "rgba(7, 22, 37, 0.78)",
  }),
  "varanda-na-savana": appearance("varanda-na-savana", "light", {
      page: "#f6f0e4", surface: "#fffdfa", surfaceRaised: "#fff6e7", sidebar: "#eee6d3",
      text: "#44362a", muted: "#7e6c58", border: "#e1d4be", accent: "#798a4a",
      accentStrong: "#9b5e3c", accentSoft: "#e7edcf", accentContrast: "#ffffff",
      focusRing: "rgba(121, 138, 74, 0.28)", imageOverlay: "rgba(246, 240, 228, 0.78)",
  }),
  "nao-me-deixe-sozinho": appearance("nao-me-deixe-sozinho", "dark", {
      page: "#17151b", surface: "#251f29", surfaceRaised: "#312938", sidebar: "#1c1820",
      text: "#fbf4eb", muted: "#c4b6ad", border: "#463b4a", accent: "#e5a45c",
      accentStrong: "#9ec5de", accentSoft: "#4b3429", accentContrast: "#1b1620",
      focusRing: "rgba(229, 164, 92, 0.32)", imageOverlay: "rgba(23, 21, 27, 0.78)",
  }),
  "ultimo-trem-para-casa": appearance("ultimo-trem-para-casa", "dark", {
      page: "#101a25", surface: "#192838", surfaceRaised: "#213447", sidebar: "#13212f",
      text: "#f1f5e8", muted: "#b3c0aa", border: "#344558", accent: "#d1a161",
      accentStrong: "#8cae83", accentSoft: "#2c493e", accentContrast: "#121c27",
      focusRing: "rgba(209, 161, 97, 0.32)", imageOverlay: "rgba(16, 26, 37, 0.78)",
  }),
  "debaixo-do-mundo": appearance("debaixo-do-mundo", "dark", {
      page: "#061d27", surface: "#0b2b37", surfaceRaised: "#103946", sidebar: "#071f2a",
      text: "#fff1cb", muted: "#d3c18d", border: "#245563", accent: "#f4c46a",
      accentStrong: "#f28c48", accentSoft: "#3b3424", accentContrast: "#122832",
      focusRing: "rgba(244, 196, 106, 0.36)", imageOverlay: "rgba(3, 21, 29, 0.74)",
  }),
  "farol-no-fim-do-mundo": appearance("farol-no-fim-do-mundo", "dark", {
      page: "#15232d", surface: "#20323e", surfaceRaised: "#2b3d46", sidebar: "#172934",
      text: "#f4f0e8", muted: "#bec5bb", border: "#425663", accent: "#75aaa0",
      accentStrong: "#d8ae67", accentSoft: "#315d5b", accentContrast: "#13212a",
      focusRing: "rgba(216, 174, 103, 0.32)", imageOverlay: "rgba(21, 35, 45, 0.79)",
  }),
  "orbita-silenciosa": appearance("orbita-silenciosa", "dark", {
      page: "#070b16", surface: "#11182b", surfaceRaised: "#18223a", sidebar: "#0a1020",
      text: "#edf4ff", muted: "#a8b7ce", border: "#293957", accent: "#68a9ff",
      accentStrong: "#dbe8ff", accentSoft: "#1c3b68", accentContrast: "#07101f",
      focusRing: "rgba(104, 169, 255, 0.35)", imageOverlay: "rgba(7, 11, 22, 0.82)",
  }),
};

export const APP_THEME_APPEARANCES = palettes;
export const DEFAULT_APP_THEME_ID: FocusThemeId = "oceano-quieto";

export function getThemeAppearance(value: unknown): ThemeAppearance {
  const id = isFocusThemeId(value) ? value : DEFAULT_APP_THEME_ID;
  return APP_THEME_APPEARANCES[id];
}

export function isAppThemeId(value: unknown): value is FocusThemeId {
  return isFocusThemeId(value);
}

export { FOCUS_THEME_IDS };

/** A hex colour with an alpha, for gradients: alpha("#65c4df", 0.3). */
function alpha(hex: string, a: number) {
  const n = Math.round(Math.min(1, Math.max(0, a)) * 255);
  return `${hex.slice(0, 7)}${n.toString(16).padStart(2, "0")}`;
}

/**
 * A painted stand-in for scenes that have no artwork yet: a sky that deepens
 * toward the top, a warm glow where the scene's light would be, and a band of
 * colour at the horizon. Built only from the scene's palette, so it already
 * feels like that place. Returns a CSS background-image value.
 */
export function sceneGradient(appearance: ThemeAppearance, variant: "app" | "scene" = "app"): string {
  const p = appearance.palette;
  // The Focus scene always carries white text, so light scenes are painted
  // at dusk there: their own earth and light colours, deepened.
  const dusk = variant === "scene" && appearance.mode === "light";
  const dark = appearance.mode === "dark" || dusk;
  const top = dusk ? p.text : dark ? p.page : p.surfaceRaised;
  const mid = dusk ? p.accentStrong : p.surface;
  const band = dusk ? p.accent : p.surfaceRaised;
  const bottom = dusk ? p.text : p.page;
  return [
    `radial-gradient(ellipse 34% 30% at 70% 34%, ${alpha(dusk ? p.accentSoft : p.accent, dark ? 0.42 : 0.38)} 0%, ${alpha(p.accent, 0)} 70%)`,
    `radial-gradient(ellipse 70% 40% at 18% 96%, ${alpha(p.accentStrong, dark ? 0.26 : 0.22)} 0%, ${alpha(p.accentStrong, 0)} 70%)`,
    `radial-gradient(ellipse 120% 22% at 50% 62%, ${alpha(dusk ? p.accent : p.accentSoft, dusk ? 0.55 : dark ? 0.9 : 0.85)} 0%, ${alpha(p.accentSoft, 0)} 70%)`,
    `linear-gradient(180deg, ${top} 0%, ${mid} 52%, ${band} 62%, ${bottom} 100%)`,
  ].join(", ");
}
