"use client";

import { Check, Moon, Palette, Sun } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { useTheme } from "@/context/ThemeContext";
import { useLanguage } from "@/context/LanguageContext";
import type { TranslationKey } from "@/i18n/translations";
import { FOCUS_THEMES } from "@/lib/ocean/focus";
import { getThemeAppearance } from "@/lib/ocean/theme-appearance";
import { playUiSound } from "@/lib/ocean/ui-sound";

type ThemeToggleButtonProps = {
  placement?: "bottom" | "top";
};

const themeNameKeys: Record<
  (typeof FOCUS_THEMES)[number]["id"],
  TranslationKey
> = {
  "oceano-quieto": "focus.theme.oceano-quieto.name",
  "monte-fuji": "focus.theme.monte-fuji.name",
  "dirigindo-no-rio": "focus.theme.dirigindo-no-rio.name",
  "aurora-boreal": "focus.theme.aurora-boreal.name",
  "varanda-na-savana": "focus.theme.varanda-na-savana.name",
  "nao-me-deixe-sozinho": "focus.theme.nao-me-deixe-sozinho.name",
  "ultimo-trem-para-casa": "focus.theme.ultimo-trem-para-casa.name",
  "debaixo-do-mundo": "focus.theme.debaixo-do-mundo.name",
  "farol-no-fim-do-mundo": "focus.theme.farol-no-fim-do-mundo.name",
  "orbita-silenciosa": "focus.theme.orbita-silenciosa.name",
};

export const ThemeToggleButton = ({
  placement = "bottom",
}: ThemeToggleButtonProps) => {
  const { themeId, theme, setThemeId } = useTheme();
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const controlRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();

  const activeTheme = FOCUS_THEMES.find((item) => item.id === themeId) ?? FOCUS_THEMES[0];
  const activeThemeLabel = t(themeNameKeys[activeTheme.id]);
  const isDark = theme === "dark";
  const AppearanceIcon = isDark ? Moon : Sun;

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!controlRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !isOpen) return;

      setIsOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const selectTheme = (nextThemeId: (typeof FOCUS_THEMES)[number]["id"]) => {
    setThemeId(nextThemeId);
    // A taste of the new scene's interface sounds.
    playUiSound("complete", { theme: nextThemeId });
    setIsOpen(false);

    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const popoverPosition =
    placement === "top"
      ? "bottom-full right-0 mb-3 origin-bottom-right"
      : "right-0 top-full mt-3 origin-top-right";

  return (
    <div className="relative" ref={controlRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={popoverId}
        aria-label={t("themePicker.triggerLabel", {
          theme: activeThemeLabel,
          appearance: t(isDark ? "themePicker.dark" : "themePicker.light"),
        })}
        className="group relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-theme-xs transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-500/20 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-gray-300 dark:hover:border-brand-400/40 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
      >
        <Palette size={18} strokeWidth={1.8} aria-hidden="true" />
        <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-gray-900 text-white dark:border-gray-900 dark:bg-amber-200 dark:text-gray-900">
          <AppearanceIcon size={9} strokeWidth={2.5} aria-hidden="true" />
        </span>
      </button>

      {isOpen && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={t("themePicker.dialogLabel")}
          className={`absolute z-99999 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white p-2 shadow-theme-lg motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 dark:border-white/[0.1] dark:bg-gray-900 ${popoverPosition}`}
        >
          <div className="flex items-center justify-between gap-3 px-3 py-2.5">
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white/90">
                {t("themePicker.dialogLabel")}
              </p>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {activeThemeLabel}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isDark
                  ? "bg-slate-800 text-slate-200"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              <AppearanceIcon size={12} aria-hidden="true" />
              {t(isDark ? "themePicker.dark" : "themePicker.light")}
            </span>
          </div>

          <div
            className="max-h-[min(58vh,31rem)] space-y-1 overflow-y-auto p-1"
            role="group"
            aria-label={t("themePicker.availableThemes")}
          >
            {FOCUS_THEMES.map((item) => {
              const isSelected = item.id === themeId;
              const itemAppearance = getThemeAppearance(item.id);
              const itemMode = itemAppearance.mode;
              const ItemAppearanceIcon = itemMode === "dark" ? Moon : Sun;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => selectTheme(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${
                    isSelected
                      ? "bg-primary/15 text-gray-900 dark:text-white"
                      : "text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/[0.05]"
                  }`}
                >
                  <span
                    className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isSelected
                        ? "bg-white text-brand-600 shadow-theme-xs dark:bg-white/10 dark:text-brand-300"
                        : "bg-gray-100 text-gray-500 dark:bg-white/[0.08] dark:text-gray-400"
                    }`}
                  >
                    <ItemAppearanceIcon size={16} aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 right-1 h-2 w-2 rounded-full border border-white/80 shadow-sm"
                      style={{ backgroundColor: itemAppearance.palette.accent }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {t(themeNameKeys[item.id])}
                    </span>
                  </span>
                  {isSelected ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white dark:bg-brand-400 dark:text-gray-950">
                      <Check size={14} strokeWidth={2.75} aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-gray-400 dark:text-gray-500">
                      <ItemAppearanceIcon size={12} aria-hidden="true" />
                      <span>
                        {t(itemMode === "dark" ? "themePicker.dark" : "themePicker.light")}
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

        </div>
      )}
    </div>
  );
};
