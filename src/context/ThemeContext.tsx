"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_APP_THEME_ID,
  getThemeAppearance,
  isAppThemeId,
  type AppThemeMode,
  type ThemeAppearance,
  sceneGradient,
} from "@/lib/ocean/theme-appearance";
import type { FocusThemeId } from "@/lib/ocean/focus";

export type Theme = AppThemeMode;

export const APP_THEME_STORAGE_KEY = "oceanquiet.app-theme.v1";

type StoredTheme = {
  themeId?: unknown;
};

export type ThemeContextType = {
  /** The selected scene. It is the source of the app's palette and default mode. */
  themeId: FocusThemeId;
  /** The currently applied color scheme, derived from the selected scene. */
  theme: Theme;
  /** Palette and public asset paths for the active scene. */
  activeAppearance: ThemeAppearance;
  /** Selects an app scene and lets that scene control light or dark mode. */
  setThemeId: (themeId: FocusThemeId) => void;
  /**
   * Deprecated compatibility method for legacy sun/moon controls. Scene mode
   * is intentional, so this never overrides the selected theme's appearance.
   */
  toggleTheme: () => void;
  /** True after local storage has been read and the DOM theme has been applied. */
  isInitialized: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function readStoredTheme(): FocusThemeId {
  if (typeof window === "undefined") {
    return DEFAULT_APP_THEME_ID;
  }

  try {
    const raw = window.localStorage.getItem(APP_THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredTheme | string;

      // The first version may have stored only a theme id. Invalid / removed
      // legacy ids gracefully move to Ocean Quiet instead of breaking startup.
      if (typeof parsed === "string") {
        return isAppThemeId(parsed) ? parsed : DEFAULT_APP_THEME_ID;
      }

      if (parsed && typeof parsed === "object") {
        return isAppThemeId(parsed.themeId) ? parsed.themeId : DEFAULT_APP_THEME_ID;
      }
    }

    // Focus had its own chooser before the app theme became global. Reuse a
    // valid choice once, while invalid/removed ids gracefully use Ocean Quiet.
    const legacyFocus = window.localStorage.getItem("oceanquiet.focus.v1");
    if (legacyFocus) {
      const parsed = JSON.parse(legacyFocus) as { themeId?: unknown };
      if (isAppThemeId(parsed.themeId)) return parsed.themeId;
    }
  } catch {
    // Storage is an enhancement: an invalid JSON payload should never block the UI.
  }

  return DEFAULT_APP_THEME_ID;
}

function applyAppearance(appearance: ThemeAppearance, theme: Theme) {
  const root = document.documentElement;
  const { palette } = appearance;

  root.dataset.oqTheme = appearance.id;
  root.dataset.oqThemeMode = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  // Both the raw path and CSS-ready url are exposed. Components can choose an
  // inline backgroundImage or simply consume var(--oq-ui-image) in CSS.
  root.style.setProperty("--oq-theme-id", appearance.id);
  root.style.setProperty("--oq-theme-mode", theme);
  root.style.setProperty("--oq-ui-image-path", appearance.uiImage);
  root.style.setProperty("--oq-ui-image", `url("${appearance.uiImage}")`);
  root.style.setProperty("--oq-reference-image-path", appearance.referenceImage);
  root.style.setProperty("--oq-focus-video-path", appearance.focusVideo);
  root.style.setProperty("--oq-color-page", palette.page);
  root.style.setProperty("--oq-color-surface", palette.surface);
  root.style.setProperty("--oq-color-surface-raised", palette.surfaceRaised);
  root.style.setProperty("--oq-color-sidebar", palette.sidebar);
  root.style.setProperty("--oq-color-text", palette.text);
  root.style.setProperty("--oq-color-muted", palette.muted);
  root.style.setProperty("--oq-color-border", palette.border);
  root.style.setProperty("--oq-color-accent", palette.accent);
  root.style.setProperty("--oq-color-accent-strong", palette.accentStrong);
  root.style.setProperty("--oq-color-accent-soft", palette.accentSoft);
  root.style.setProperty("--oq-color-accent-contrast", palette.accentContrast);
  root.style.setProperty("--oq-color-focus-ring", palette.focusRing);
  root.style.setProperty("--oq-image-overlay", palette.imageOverlay);

  // Short semantic aliases for component CSS. Keep the longer names above as
  // the stable, explicit public contract for custom integrations.
  root.style.setProperty("--oq-page", palette.page);
  root.style.setProperty("--oq-surface", palette.surface);
  root.style.setProperty("--oq-surface-strong", palette.surfaceRaised);
  root.style.setProperty("--oq-border", palette.border);
  root.style.setProperty("--oq-text", palette.text);
  root.style.setProperty("--oq-muted", palette.muted);
  root.style.setProperty("--oq-accent", palette.accent);
  root.style.setProperty("--oq-accent-strong", palette.accentStrong);
  root.style.setProperty("--oq-accent-soft", palette.accentSoft);
  root.style.setProperty("--oq-accent-contrast", palette.accentContrast);
  root.style.setProperty("--oq-sidebar", palette.sidebar);
  root.style.setProperty("--oq-focus-ring", palette.focusRing);
  // Scenes without artwork yet get a painted gradient instead of a missing image.
  root.style.setProperty(
    "--oq-theme-image",
    appearance.hasArt ? `url("${appearance.uiImage}")` : sceneGradient(appearance),
  );
  root.style.setProperty("--oq-overlay", palette.imageOverlay);
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [themeId, setThemeIdState] = useState<FocusThemeId>(DEFAULT_APP_THEME_ID);
  const [isInitialized, setIsInitialized] = useState(false);
  const activeAppearance = useMemo(() => getThemeAppearance(themeId), [themeId]);
  const theme = activeAppearance.mode;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = readStoredTheme();
      setThemeIdState(stored);
      setIsInitialized(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!isInitialized) return;

    applyAppearance(activeAppearance, theme);
    window.localStorage.setItem(
      APP_THEME_STORAGE_KEY,
      JSON.stringify({ themeId }),
    );
  }, [activeAppearance, isInitialized, theme, themeId]);

  const setThemeId = useCallback((nextThemeId: FocusThemeId) => {
    setThemeIdState(isAppThemeId(nextThemeId) ? nextThemeId : DEFAULT_APP_THEME_ID);
  }, []);

  const toggleTheme = useCallback(() => undefined, []);

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        theme,
        activeAppearance,
        setThemeId,
        toggleTheme,
        isInitialized,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
