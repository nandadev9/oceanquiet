"use client";

import { Music, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";
import { playUiSound, setSoundSettings, useSoundSettings } from "@/lib/ocean/ui-sound";

/**
 * The header's sound menu, next to the scene picker. One general switch, and
 * under it the two kinds of sound: interface effects and ambient music.
 */
export const SoundToggleButton = ({ placement = "bottom" }: { placement?: "bottom" | "top" }) => {
  const { t } = useLanguage();
  const sound = useSoundSettings();
  const [isOpen, setIsOpen] = useState(false);
  const controlRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();
  const audible = sound.master && (sound.effects || sound.ambient);
  const Icon = audible ? Volume2 : VolumeX;

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!controlRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !isOpen) return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const popoverPosition =
    placement === "top" ? "bottom-full right-0 mb-3 origin-bottom-right" : "right-0 top-full mt-3 origin-top-right";

  return (
    <div className="relative" ref={controlRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={popoverId}
        aria-label={t("sound.trigger", { state: t(audible ? "sound.on" : "sound.off") })}
        className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-theme-xs transition duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          audible
            ? "border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:text-primary dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-gray-300"
            : "border-gray-200 bg-gray-50 text-gray-400 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-gray-500"
        }`}
      >
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={t("sound.title")}
          className={`absolute z-99999 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white p-2 shadow-theme-lg motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 dark:border-white/[0.1] dark:bg-gray-900 ${popoverPosition}`}
        >
          <div className="flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 dark:text-white/90">{t("sound.title")}</p>
              <p className="mt-0.5 text-xs leading-snug text-gray-500 dark:text-gray-400">{t("sound.masterHint")}</p>
            </div>
            <Switch
              checked={sound.master}
              label={t("sound.title")}
              onChange={(master) => {
                setSoundSettings({ master });
                if (master) playUiSound("drop");
              }}
            />
          </div>

          <div
            className={`mt-1 space-y-1 border-t border-gray-100 pt-2 transition-opacity duration-[var(--oq-dur-quick)] dark:border-white/[0.08] ${
              sound.master ? "" : "pointer-events-none opacity-40"
            }`}
            aria-disabled={!sound.master}
          >
            <Channel
              icon={Sparkles}
              title={t("sound.effects")}
              hint={t("sound.effectsHint")}
              on={sound.effects}
              volume={sound.effectsVolume}
              disabled={!sound.master}
              volumeLabel={t("sound.volume", { name: t("sound.effects") })}
              onToggle={(effects) => {
                setSoundSettings({ effects });
                if (effects) playUiSound("drop");
              }}
              onVolume={(effectsVolume) => setSoundSettings({ effectsVolume })}
              onVolumeCommit={() => playUiSound("drop")}
            />
            <Channel
              icon={Music}
              title={t("sound.ambient")}
              hint={t("sound.ambientHint")}
              on={sound.ambient}
              volume={sound.ambientVolume}
              disabled={!sound.master}
              volumeLabel={t("sound.volume", { name: t("sound.ambient") })}
              onToggle={(ambient) => setSoundSettings({ ambient })}
              onVolume={(ambientVolume) => setSoundSettings({ ambientVolume })}
            />
          </div>
        </div>
      )}
    </div>
  );
};

function Switch({
  checked,
  label,
  onChange,
  disabled = false,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-[var(--oq-dur-quick)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        checked ? "bg-primary" : "bg-gray-200 dark:bg-white/15"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-[var(--oq-dur-quick)] ease-[var(--oq-ease-out)] ${
          checked ? "translate-x-5" : "translate-x-1"
        }`}
      />
    </button>
  );
}

function Channel({
  icon: Icon,
  title,
  hint,
  on,
  volume,
  disabled,
  volumeLabel,
  onToggle,
  onVolume,
  onVolumeCommit,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  on: boolean;
  volume: number;
  disabled: boolean;
  volumeLabel: string;
  onToggle: (next: boolean) => void;
  onVolume: (next: number) => void;
  onVolumeCommit?: () => void;
}) {
  return (
    <div className="rounded-xl px-3 py-2.5">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
            on ? "bg-primary/15 text-primary" : "bg-gray-100 text-gray-400 dark:bg-white/[0.06] dark:text-gray-500"
          }`}
        >
          <Icon size={15} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-800 dark:text-white/90">{title}</p>
          <p className="mt-0.5 text-xs leading-snug text-gray-500 dark:text-gray-400">{hint}</p>
        </div>
        <Switch checked={on} label={title} onChange={onToggle} disabled={disabled} />
      </div>
      <div className={`mt-2.5 pl-11 ${on ? "" : "pointer-events-none opacity-40"}`}>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          disabled={disabled || !on}
          aria-label={volumeLabel}
          onChange={(e) => onVolume(Number(e.target.value))}
          onPointerUp={onVolumeCommit}
          onKeyUp={onVolumeCommit}
          className="h-1 w-full cursor-pointer accent-primary"
        />
      </div>
    </div>
  );
}
