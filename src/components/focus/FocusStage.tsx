"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SkipForward,
  Maximize2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useTasks } from "@/context/TasksContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import type { TranslationKey } from "@/i18n/translations";
import { AmbientEngine, playChime } from "@/lib/ocean/ambient";
import { playUiSound, setSoundSettings, useSoundSettings } from "@/lib/ocean/ui-sound";
import { getThemeAppearance, sceneGradient } from "@/lib/ocean/theme-appearance";
import CompleteCheck from "@/components/ocean/CompleteCheck";
import {
  DEFAULT_FOCUS_SETTINGS,
  FOCUS_PRESETS,
  FOCUS_HISTORY_KEY,
  FOCUS_SETTINGS_KEY,
  FOCUS_THEMES,
  isFocusThemeId,
  themeAssetPaths,
  type FocusSettings,
  type FocusThemeId,
} from "@/lib/ocean/focus";
import type { Task } from "@/lib/ocean/types";
import OceanAssistant from "@/components/ocean/OceanAssistant";

type Phase = "focus" | "break" | "longBreak";

const presetLabelKeys: Record<(typeof FOCUS_PRESETS)[number]["id"], TranslationKey> = {
  leve: "focus.preset.leve",
  classico: "focus.preset.classico",
  fundo: "focus.preset.fundo",
};

const themeLabelKeys: Record<FocusThemeId, { name: TranslationKey; sound: TranslationKey }> = {
  "oceano-quieto": { name: "focus.theme.oceano-quieto.name", sound: "focus.theme.oceano-quieto.sound" },
  "monte-fuji": { name: "focus.theme.monte-fuji.name", sound: "focus.theme.monte-fuji.sound" },
  "dirigindo-no-rio": { name: "focus.theme.dirigindo-no-rio.name", sound: "focus.theme.dirigindo-no-rio.sound" },
  "aurora-boreal": { name: "focus.theme.aurora-boreal.name", sound: "focus.theme.aurora-boreal.sound" },
  "varanda-na-savana": { name: "focus.theme.varanda-na-savana.name", sound: "focus.theme.varanda-na-savana.sound" },
  "nao-me-deixe-sozinho": { name: "focus.theme.nao-me-deixe-sozinho.name", sound: "focus.theme.nao-me-deixe-sozinho.sound" },
  "ultimo-trem-para-casa": { name: "focus.theme.ultimo-trem-para-casa.name", sound: "focus.theme.ultimo-trem-para-casa.sound" },
  "debaixo-do-mundo": { name: "focus.theme.debaixo-do-mundo.name", sound: "focus.theme.debaixo-do-mundo.sound" },
  "farol-no-fim-do-mundo": { name: "focus.theme.farol-no-fim-do-mundo.name", sound: "focus.theme.farol-no-fim-do-mundo.sound" },
  "orbita-silenciosa": { name: "focus.theme.orbita-silenciosa.name", sound: "focus.theme.orbita-silenciosa.sound" },
};

function loadSettings(): FocusSettings {
  if (typeof window === "undefined") return DEFAULT_FOCUS_SETTINGS;
  try {
    const raw = window.localStorage.getItem(FOCUS_SETTINGS_KEY);
    if (!raw) return DEFAULT_FOCUS_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<FocusSettings>;
    return {
      ...DEFAULT_FOCUS_SETTINGS,
      ...parsed,
      // Themes removed from the catalog gracefully return to Ocean Quiet.
      themeId: isFocusThemeId(parsed.themeId) ? parsed.themeId : DEFAULT_FOCUS_SETTINGS.themeId,
    };
  } catch {
    return DEFAULT_FOCUS_SETTINGS;
  }
}

function formatMmSs(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function phaseDuration(phase: Phase, settings: FocusSettings) {
  if (phase === "focus") return settings.focusMinutes * 60 * 1000;
  if (phase === "break") return settings.breakMinutes * 60 * 1000;
  return settings.longBreakMinutes * 60 * 1000;
}

export default function FocusStage() {
  const { t } = useLanguage();
  const { themeId, setThemeId } = useTheme();
  const { ready, tasksByBoard, getCategory, toggleDone, setStatus } = useTasks();
  const daily = tasksByBoard("daily");
  const [settings, setSettings] = useState<FocusSettings>(DEFAULT_FOCUS_SETTINGS);
  const [phase, setPhase] = useState<Phase>("focus");
  const [remaining, setRemaining] = useState(DEFAULT_FOCUS_SETTINGS.focusMinutes * 60 * 1000);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  // Ambient music follows the app-wide sound switches (header sound menu).
  const sound = useSoundSettings();
  const muted = !sound.master || !sound.ambient;
  const ambientVolume = sound.ambientVolume;
  const [showSettings, setShowSettings] = useState(false);
  const [loadedVideoThemeId, setLoadedVideoThemeId] = useState<FocusThemeId | null>(null);
  const [hydrated, setHydrated] = useState(false);
  // While a block runs and nobody touches anything, the interface steps back
  // and leaves only the scene and the timer. Any movement brings it back.
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!running) return;
    let timer = window.setTimeout(() => setIdle(true), 6000);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 6000);
    };
    const events = ["pointermove", "pointerdown", "keydown", "touchstart", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
      setIdle(false);
    };
  }, [running]);

  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef(new AmbientEngine());
  const soundStarted = useRef(false);
  const remainingRef = useRef(remaining);
  const phaseRef = useRef(phase);
  const completedRef = useRef(completed);
  const settingsRef = useRef(settings);

  useEffect(() => {
    remainingRef.current = remaining;
    phaseRef.current = phase;
    completedRef.current = completed;
    settingsRef.current = settings;
  }, [remaining, phase, completed, settings]);

  // The app-wide theme is the source of truth. `settings.themeId` remains in the
  // saved Focus settings so people coming from the previous version keep a valid
  // settings payload while they migrate to the shared theme preference.
  const activeThemeId = isFocusThemeId(themeId) ? themeId : settings.themeId;
  const theme = FOCUS_THEMES.find((t) => t.id === activeThemeId) ?? FOCUS_THEMES[0];
  const assets = themeAssetPaths(theme.id);
  const appearance = getThemeAppearance(theme.id);
  const selected = daily.find((t) => t.id === selectedId) ?? daily[0] ?? null;

  // Coming from Home with "Focus on this": start with that card selected.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("task");
    if (id) setSelectedId(id);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const loaded = loadSettings();
      setSettings(loaded);
      setRemaining(loaded.focusMinutes * 60 * 1000);
      setHydrated(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(FOCUS_SETTINGS_KEY, JSON.stringify(settings));
  }, [settings, hydrated]);

  const videoOk = loadedVideoThemeId === theme.id;

  const startSound = useCallback(async () => {
    if (muted) return;
    soundStarted.current = true;
    await engineRef.current.start(theme, ambientVolume);
  }, [muted, theme, ambientVolume]);

  useEffect(() => {
    if (!soundStarted.current) return;
    if (muted) {
      engineRef.current.stop();
      return;
    }
    engineRef.current.start(theme, ambientVolume);
    // Volume changes go through setVolume below, without restarting the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, muted]);

  useEffect(() => {
    const engine = engineRef.current;
    return () => {
      engine.stop();
    };
  }, []);

  useEffect(() => {
    engineRef.current.setVolume(muted ? 0 : ambientVolume);
  }, [ambientVolume, muted]);

  const advancePhase = () => {
    playChime();
    const current = phaseRef.current;
    const s = settingsRef.current;
    if (current === "focus") {
      const nextCount = completedRef.current + 1;
      setCompleted(nextCount);
      try {
        const raw = window.localStorage.getItem(FOCUS_HISTORY_KEY);
        const history = raw ? JSON.parse(raw) : [];
        const now = new Date();
        const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        window.localStorage.setItem(
          FOCUS_HISTORY_KEY,
          JSON.stringify([...history, { date, minutes: s.focusMinutes }].slice(-365))
        );
      } catch {
        // Focus history is optional when browser storage is unavailable.
      }
      const nextPhase: Phase = nextCount % s.sessionsUntilLong === 0 ? "longBreak" : "break";
      setPhase(nextPhase);
      setRemaining(phaseDuration(nextPhase, s));
    } else {
      setPhase("focus");
      setRemaining(phaseDuration("focus", s));
    }
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const next = remainingRef.current - 250;
      if (next <= 0) {
        advancePhase();
        return;
      }
      remainingRef.current = next;
      setRemaining(next);
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);

  const applyPreset = (focus: number, brk: number, longBreak: number) => {
    const next = { ...settings, focusMinutes: focus, breakMinutes: brk, longBreakMinutes: longBreak };
    setSettings(next);
    if (!running) {
      setPhase("focus");
      setRemaining(focus * 60 * 1000);
    }
  };

  const handleStart = async () => {
    playUiSound("start");
    await startSound();
    if (selected && phase === "focus") setStatus(selected.id, "doing");
    setRunning(true);
  };

  const handleReset = () => {
    setRunning(false);
    setRemaining(phaseDuration(phase, settings));
  };

  const handleSkip = () => {
    advancePhase();
  };

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
      setFullscreen(true);
    } else {
      await document.exitFullscreen();
      setFullscreen(false);
    }
  };

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const total = phaseDuration(phase, settings);
  const progress = total === 0 ? 0 : 1 - remaining / total;
  const radius = 138;
  const circ = 2 * Math.PI * radius;
  const phaseLabel =
    phase === "focus"
      ? t("focus.phase.focus")
      : phase === "break"
        ? t("focus.phase.break")
        : t("focus.phase.longBreak");
  // Focus glows in the scene's own light; breaks are a quieter white.
  const ringColor = phase === "focus" ? "var(--oq-accent)" : "rgba(255,255,255,0.85)";
  const ringGlow = phase === "focus" ? "color-mix(in srgb, var(--oq-accent) 55%, transparent)" : "rgba(255,255,255,0.35)";

  const openTasks = useMemo(() => daily.filter((t) => t.status !== "done"), [daily]);

  if (!ready || !hydrated) {
    return <div className="h-[calc(100dvh-76px)] min-h-[520px] bg-slate-900" />;
  }

  return (
    <div
      ref={stageRef}
      data-idle={idle || undefined}
      className={`oq-focus-stage relative min-h-[560px] overflow-hidden text-white ${
        fullscreen ? "h-dvh min-h-dvh" : "h-[calc(100dvh-76px)]"
      }`}
    >
      {/* The scene: artwork (and its video loop, when there is one), or a
          painted gradient from the scene's palette while it has no art yet. */}
      <div className="absolute inset-0" style={{ backgroundImage: sceneGradient(appearance, "scene") }} />
      {appearance.hasArt && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assets.ui} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {/* The scene's looping video fades in over the painted scene once it can play. */}
      <video
        key={theme.id}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          videoOk ? "opacity-100" : "opacity-0"
        }`}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={() => setLoadedVideoThemeId(theme.id)}
        onError={() => setLoadedVideoThemeId(null)}
      >
        <source src={assets.video} type="video/webm" />
        <source src={assets.videoMp4} type="video/mp4" />
      </video>
      {/* Light veil: darker at the edges, clear in the middle where the scene lives. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_60%_45%,transparent_0%,rgba(0,0,0,0.35)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/60 to-transparent" />

      <div className="relative z-10 flex h-full flex-col">
        <header className="oq-idle-hide flex items-start justify-between gap-4 px-4 pt-5 sm:px-8">
          <div className="min-w-0 max-w-xl">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70 [text-shadow:0_1px_8px_rgba(0,0,0,0.5)]">
              {t("focus.heading")}
            </p>
            <OceanAssistant tone="onDark" className="mb-0 [text-shadow:0_1px_10px_rgba(0,0,0,0.55)]">
              {openTasks.length === 0 ? t("focus.assistantEmpty") : t("focus.assistant")}
            </OceanAssistant>
          </div>
          <div className="oq-glass-dark flex flex-shrink-0 items-center gap-0.5 rounded-full p-1">
            <IconButton
              label={muted ? t("focus.enableSound") : t("focus.mute")}
              onClick={() =>
                muted ? setSoundSettings({ master: true, ambient: true }) : setSoundSettings({ ambient: false })
              }
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </IconButton>
            <IconButton label={t("focus.adjustTimes")} active={showSettings} onClick={() => setShowSettings((v) => !v)}>
              <Settings2 size={17} />
            </IconButton>
            <IconButton label={fullscreen ? t("focus.exitFullscreen") : t("focus.fullscreen")} onClick={toggleFullscreen}>
              {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </IconButton>
          </div>
        </header>

        {showSettings && (
          <div className="oq-glass-dark mx-4 mt-3 max-w-xl rounded-2xl p-4 sm:mx-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">{t("focus.pomodoroPace")}</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {FOCUS_PRESETS.map((p) => {
                const on = settings.focusMinutes === p.focus && settings.breakMinutes === p.brk;
                return (
                  <button
                    key={p.id}
                    onClick={() => applyPreset(p.focus, p.brk, p.longBreak)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-[var(--oq-dur-quick)] ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/15 bg-white/10 hover:bg-white/20"
                    }`}
                  >
                    {t(presetLabelKeys[p.id])} · {p.focus}/{p.brk}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <NumberField
                label={t("focus.minutes")}
                value={settings.focusMinutes}
                onChange={(focusMinutes) => {
                  setSettings((s) => ({ ...s, focusMinutes }));
                  if (!running && phase === "focus") setRemaining(focusMinutes * 60 * 1000);
                }}
              />
              <NumberField
                label={t("focus.break")}
                value={settings.breakMinutes}
                onChange={(breakMinutes) => setSettings((s) => ({ ...s, breakMinutes }))}
              />
              <NumberField
                label={t("focus.longBreak")}
                value={settings.longBreakMinutes}
                onChange={(longBreakMinutes) => setSettings((s) => ({ ...s, longBreakMinutes }))}
              />
            </div>
            <label className="mt-4 flex items-center gap-3 text-sm text-white/80">
              <span className="w-16 text-[11px] uppercase tracking-wide text-white/55">{t("focus.sound")}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={ambientVolume}
                onChange={(e) => setSoundSettings({ ambientVolume: Number(e.target.value) })}
                className="flex-1 accent-primary"
              />
            </label>
          </div>
        )}

        <div className="oq-scroll flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-5 sm:px-8 lg:grid lg:grid-cols-[minmax(260px,330px)_1fr] lg:overflow-visible">
          {/* Today's cards: a small glass card that hugs its list, not a wall. */}
          <aside className="oq-idle-hide oq-glass-dark order-2 flex max-h-[44dvh] flex-shrink-0 flex-col self-stretch overflow-hidden rounded-2xl lg:order-none lg:min-h-0 lg:max-h-full lg:self-start">
            <div className="flex items-baseline justify-between gap-3 px-4 pb-2 pt-3.5">
              <h2 className="text-sm font-semibold">{t("focus.todayFocus")}</h2>
              <span className="text-[11px] text-white/55">{t("focus.openTasks", { count: openTasks.length })}</span>
            </div>
            <div className="oq-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto px-2 pb-2">
              {daily.length === 0 && (
                <p className="px-3 py-8 text-center text-sm leading-relaxed text-white/65">{t("focus.emptyTasks")}</p>
              )}
              {daily.map((task, index) => (
                <FocusTaskRow
                  key={task.id}
                  task={task}
                  index={index + 1}
                  categoryName={getCategory(task.categoryId)?.name}
                  selected={selected?.id === task.id}
                  onSelect={() => setSelectedId(task.id)}
                  onToggle={() => {
                    playUiSound(task.status === "done" ? "uncomplete" : "complete");
                    toggleDone(task.id);
                  }}
                />
              ))}
            </div>
            <div className="border-t border-white/10 px-4 py-2.5 text-[11px] text-white/55">
              {completed === 1
                ? t("focus.completedBlock", { count: completed })
                : t("focus.completedBlocks", { count: completed })}
            </div>
          </aside>

          {/* The timer: one glass disc in the scene, the controls right under it. */}
          <div className="flex min-h-[380px] flex-shrink-0 flex-col items-center justify-center pb-2">
            <div className="oq-glass-dark relative flex h-[300px] w-[300px] flex-shrink-0 items-center justify-center rounded-full">
              <svg width="300" height="300" viewBox="0 0 300 300" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <circle cx="150" cy="150" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - progress)}
                  style={{ stroke: ringColor, filter: `drop-shadow(0 0 10px ${ringGlow})` }}
                  className="transition-[stroke-dashoffset] duration-300 ease-linear"
                />
              </svg>
              <div className="relative flex flex-col items-center px-10 text-center">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/70">{phaseLabel}</p>
                <p
                  className="font-moment text-[64px] font-semibold leading-none tracking-tight tabular-nums"
                  role="timer"
                  aria-live="off"
                >
                  {formatMmSs(remaining)}
                </p>
                <p className="mt-3 line-clamp-2 max-w-[200px] text-sm leading-snug text-white/80">
                  {phase === "focus" ? selected?.title || t("focus.chooseTask") : t("focus.breathe")}
                </p>
              </div>
            </div>

            <div className="oq-idle-hide mt-6 flex items-center gap-2.5">
              <button
                onClick={handleSkip}
                className="oq-glass-dark flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-[var(--oq-dur-quick)] hover:bg-white/15 active:scale-95"
                aria-label={t("focus.skipBlock")}
                title={t("focus.skip")}
              >
                <SkipForward size={16} />
              </button>
              {running ? (
                <button
                  onClick={() => setRunning(false)}
                  className="inline-flex min-w-[148px] items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] transition-transform duration-[var(--oq-dur-quick)] hover:bg-white/90 active:scale-[0.97]"
                >
                  <Pause size={16} /> {t("focus.pause")}
                </button>
              ) : (
                <button
                  onClick={handleStart}
                  className="inline-flex min-w-[148px] items-center justify-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-[0_10px_30px_-10px_var(--oq-accent)] transition-transform duration-[var(--oq-dur-quick)] hover:brightness-105 active:scale-[0.97]"
                >
                  <Play size={16} fill="currentColor" /> {t("focus.start")}
                </button>
              )}
              <button
                onClick={handleReset}
                className="oq-glass-dark flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-[var(--oq-dur-quick)] hover:bg-white/15 active:scale-95"
                aria-label={t("focus.resetBlock")}
                title={t("focus.reset")}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Scenes: covers to switch the place you are focusing in. */}
        <div className="oq-idle-hide px-4 pb-5 sm:px-8">
          <div className="oq-scroll flex gap-2.5 overflow-x-auto pb-1" role="group" aria-label={t("themePicker.availableThemes")}>
            {FOCUS_THEMES.map((item) => {
              const active = item.id === theme.id;
              const look = getThemeAppearance(item.id);
              return (
                <button
                  key={item.id}
                  aria-pressed={active}
                  onClick={() => {
                    setThemeId(item.id);
                    setSettings((s) => ({ ...s, themeId: item.id as FocusThemeId }));
                  }}
                  className={`group relative h-[68px] w-36 flex-shrink-0 overflow-hidden rounded-xl text-left transition-[transform,box-shadow] duration-[var(--oq-dur-base)] ease-[var(--oq-ease-out)] hover:-translate-y-0.5 ${
                    active
                      ? "ring-2 ring-white/90 ring-offset-2 ring-offset-black/40"
                      : "ring-1 ring-white/15 hover:ring-white/40"
                  }`}
                >
                  {look.hasArt ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={look.uiImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <span className="absolute inset-0" style={{ backgroundImage: sceneGradient(look, "scene") }} />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span className="absolute bottom-1.5 left-2.5 right-2">
                    <span className="block truncate text-[11px] font-semibold">{t(themeLabelKeys[item.id].name)}</span>
                    <span className="block truncate text-[10px] text-white/70">{t(themeLabelKeys[item.id].sound)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  active = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-[var(--oq-dur-quick)] ${
        active ? "bg-white/25" : "hover:bg-white/15"
      }`}
    >
      {children}
    </button>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="block text-[11px] uppercase tracking-wide text-white/50 mb-1">{label}</span>
      <input
        type="number"
        min={1}
        max={120}
        value={value}
        onChange={(e) => onChange(Math.min(120, Math.max(1, Number(e.target.value) || 1)))}
        className="w-full rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-sm outline-none focus:border-white/40"
      />
    </label>
  );
}

function FocusTaskRow({
  task,
  index,
  categoryName,
  selected,
  onSelect,
  onToggle,
}: {
  task: Task;
  index: number;
  categoryName?: string;
  selected: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const { t } = useLanguage();
  const done = task.status === "done";
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group flex cursor-pointer items-start gap-2.5 rounded-xl border px-2.5 py-2.5 transition-colors duration-[var(--oq-dur-quick)] ${
        selected ? "border-primary/70 bg-white/[0.12]" : "border-transparent hover:bg-white/[0.07]"
      }`}
    >
      <span className={`w-4 pt-0.5 text-[11px] font-semibold tabular-nums ${selected ? "text-primary" : "text-white/45"}`}>
        {index}
      </span>
      {/* The scene is always dark here, so the check's ring is drawn in white. */}
      <span className="mt-px" style={{ "--color-muted-foreground": "rgba(255,255,255,0.75)" } as React.CSSProperties}>
        <CompleteCheck done={done} onToggle={onToggle} label={t("focus.markDone")} size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm leading-snug ${done ? "text-white/55" : "text-white"}`}>
          <span className={`oq-strike ${done ? "oq-strike-on" : ""}`}>{task.title}</span>
        </p>
        {categoryName && <p className="mt-0.5 text-[11px] text-white/55">{categoryName}</p>}
      </div>
    </div>
  );
}
