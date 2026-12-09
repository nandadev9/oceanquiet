"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Moon, Sunrise, X } from "lucide-react";
import { useI18n } from "@/context/LanguageContext";
import { useTasks } from "@/context/TasksContext";
import type { Locale } from "@/i18n/translations";
import { todayISO } from "@/lib/ocean/dates";
import { playUiSound } from "@/lib/ocean/ui-sound";
import Panel, { Eyebrow } from "@/components/ocean/Panel";

/**
 * Two small rituals borrowed from daily planners: open the day by choosing up
 * to three cards, close it by seeing what was done and deciding, without
 * guilt, where the rest goes. Each shows once a day and can be skipped.
 */

const KEY = "oceanquiet.day-ritual.v1";
const MAX_PICKS = 3;

type RitualState = { opened?: string; closed?: string };

type Copy = {
  openEyebrow: string;
  openTitle: string;
  openHint: string;
  openEmpty: string;
  start: string;
  closeEyebrow: string;
  closeTitle: (done: number) => string;
  closeHint: string;
  closeAllDone: string;
  keep: string;
  backToWeek: string;
  skip: string;
};

const COPY: Record<Locale, Copy> = {
  "pt-BR": {
    openEyebrow: "Abrir o dia",
    openTitle: "O que cabe hoje?",
    openHint: "Escolha até três cards. Menos é mais.",
    openEmpty: "Não há cards na semana nem na caixa de entrada. Crie um em Tarefas.",
    start: "Começar o dia",
    closeEyebrow: "Fechar o dia",
    closeTitle: (d) => (d === 0 ? "O dia chegou ao fim." : `Você concluiu ${d} ${d === 1 ? "card" : "cards"} hoje.`),
    closeHint: "O que ficou pode esperar. Onde ele fica melhor?",
    closeAllDone: "Tudo o que você escolheu para hoje foi feito. Descanse.",
    keep: "Fica para amanhã",
    backToWeek: "Devolver para a semana",
    skip: "Agora não",
  },
  en: {
    openEyebrow: "Open the day",
    openTitle: "What fits today?",
    openHint: "Pick up to three cards. Less is more.",
    openEmpty: "There are no cards in the week or the inbox. Create one in Tasks.",
    start: "Start the day",
    closeEyebrow: "Close the day",
    closeTitle: (d) => (d === 0 ? "The day has come to an end." : `You finished ${d} ${d === 1 ? "card" : "cards"} today.`),
    closeHint: "What's left can wait. Where does it fit best?",
    closeAllDone: "Everything you chose for today is done. Rest.",
    keep: "Keep for tomorrow",
    backToWeek: "Back to the week",
    skip: "Not now",
  },
  es: {
    openEyebrow: "Abrir el día",
    openTitle: "¿Qué cabe hoy?",
    openHint: "Elige hasta tres tarjetas. Menos es más.",
    openEmpty: "No hay tarjetas en la semana ni en la bandeja. Crea una en Tareas.",
    start: "Empezar el día",
    closeEyebrow: "Cerrar el día",
    closeTitle: (d) => (d === 0 ? "El día llegó a su fin." : `Terminaste ${d} ${d === 1 ? "tarjeta" : "tarjetas"} hoy.`),
    closeHint: "Lo que quedó puede esperar. ¿Dónde encaja mejor?",
    closeAllDone: "Todo lo que elegiste para hoy está hecho. Descansa.",
    keep: "Queda para mañana",
    backToWeek: "Devolver a la semana",
    skip: "Ahora no",
  },
};

function readState(): RitualState {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}") as RitualState;
  } catch {
    return {};
  }
}

function writeState(patch: RitualState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readState(), ...patch }));
  } catch {
    // Storage full or blocked: the ritual simply shows again.
  }
}

export default function DayRitual({ hour }: { hour: number | null }) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const { tasks, tasksByBoard, setBoard, getCategory } = useTasks();
  const [state, setState] = useState<RitualState | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const today = todayISO();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setState(readState()));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const daily = tasksByBoard("daily");
  const openDaily = daily.filter((t) => t.status !== "done");
  const candidates = useMemo(
    () =>
      [...tasksByBoard("weekly"), ...tasksByBoard("inbox").filter((t) => t.favorite), ...tasksByBoard("inbox")]
        .filter((t, i, all) => t.status !== "done" && all.findIndex((x) => x.id === t.id) === i)
        .slice(0, 6),
    [tasksByBoard],
  );
  const doneToday = tasks.filter((t) => t.status === "done" && t.completedAt?.slice(0, 10) === today).length;

  if (state === null || hour === null) return null;

  const mode: "open" | "close" | null =
    hour >= 17 && state.closed !== today && (daily.length > 0 || doneToday > 0)
      ? "close"
      : hour >= 5 && hour < 14 && state.opened !== today && openDaily.length === 0
        ? "open"
        : null;

  const finish = (patch: RitualState) => {
    writeState(patch);
    setState((s) => ({ ...s, ...patch }));
  };

  const skipToday = () => finish(mode === "open" ? { opened: today } : { closed: today });

  const togglePick = (id: string) =>
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_PICKS ? p : [...p, id]));

  const startDay = () => {
    picks.forEach((id) => setBoard(id, "daily"));
    if (picks.length) playUiSound("start");
    finish({ opened: today });
  };

  const backToWeek = () => {
    openDaily.forEach((t) => setBoard(t.id, "weekly"));
    playUiSound("drop");
    finish({ closed: today });
  };

  return (
    <AnimatePresence initial={false}>
      {mode && (
        <motion.div
          key={mode}
          className="lg:col-span-12"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <Panel>

            {mode === "open" ? (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center">
                <div>
                  <Eyebrow className="flex items-center gap-2 text-primary">
                    <Sunrise size={14} /> {copy.openEyebrow}
                  </Eyebrow>
                  <h2 className="font-moment mt-2 text-2xl font-semibold text-foreground">{copy.openTitle}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{copy.openHint}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                  {candidates.length > 0 && (
                    <button
                      type="button"
                      onClick={startDay}
                      disabled={picks.length === 0}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-[transform,opacity] duration-[var(--oq-dur-quick)] active:scale-[0.97] disabled:opacity-40"
                    >
                      {copy.start} {picks.length > 0 && <span className="tabular-nums">· {picks.length}/{MAX_PICKS}</span>}
                    </button>
                  )}
                    <button
                      type="button"
                      onClick={skipToday}
                      className="inline-flex items-center gap-1 rounded-full px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X size={14} /> {copy.skip}
                    </button>
                  </div>
                </div>
                {candidates.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{copy.openEmpty}</p>
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {candidates.map((t) => {
                      const on = picks.includes(t.id);
                      const full = !on && picks.length >= MAX_PICKS;
                      return (
                        <li key={t.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            disabled={full}
                            onClick={() => togglePick(t.id)}
                            className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition-colors duration-[var(--oq-dur-quick)] disabled:opacity-40 ${
                              on ? "border-primary/60 bg-primary/15 text-foreground" : "border-border/70 text-foreground hover:bg-muted/60"
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                on ? "border-primary bg-primary text-primary-foreground" : "border-border"
                              }`}
                            >
                              {on && <Check size={12} strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1 truncate">{t.title}</span>
                            <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                              {getCategory(t.categoryId)?.name}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <div className="max-w-2xl">
                <Eyebrow className="flex items-center gap-2 text-primary">
                  <Moon size={14} /> {copy.closeEyebrow}
                </Eyebrow>
                <h2 className="font-moment mt-2 text-2xl font-semibold text-foreground">{copy.closeTitle(doneToday)}</h2>
                {openDaily.length === 0 ? (
                  <>
                    <p className="mt-1 text-sm text-muted-foreground">{copy.closeAllDone}</p>
                    <button
                      type="button"
                      onClick={() => finish({ closed: today })}
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground active:scale-[0.97]"
                    >
                      <Check size={15} /> OK
                    </button>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-muted-foreground">{copy.closeHint}</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {openDaily.map((t) => (
                        <li key={t.id} className="rounded-full border border-border/70 px-3 py-1 text-sm text-foreground">
                          {t.title}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => finish({ closed: today })}
                        className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground active:scale-[0.97]"
                      >
                        {copy.keep}
                      </button>
                      <button
                        type="button"
                        onClick={backToWeek}
                        className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted active:scale-[0.97]"
                      >
                        {copy.backToWeek}
                      </button>
                      <button
                      type="button"
                      onClick={skipToday}
                      className="inline-flex items-center gap-1 rounded-full px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X size={14} /> {copy.skip}
                    </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </Panel>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
