"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarClock, Play } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/LanguageContext";
import { useTasks } from "@/context/TasksContext";
import type { Locale } from "@/i18n/translations";
import { addDaysISO, formatLongDate, minutesToTimeLabel, nowMinutes, todayISO } from "@/lib/ocean/dates";
import { FOCUS_HISTORY_KEY } from "@/lib/ocean/focus";
import { playUiSound } from "@/lib/ocean/ui-sound";
import type { ScheduleBlock, Task } from "@/lib/ocean/types";
import CompleteCheck from "@/components/ocean/CompleteCheck";
import Panel, { Eyebrow } from "@/components/ocean/Panel";
import DayRitual from "./DayRitual";

/**
 * Home answers one question: "what now?". One panel shows the present (the
 * task to do now and the shape of the day), one the short list for today, one
 * a calm look at the week. No grid of small cards.
 */

type Copy = {
  morning: string;
  afternoon: string;
  evening: string;
  now: string;
  next: string;
  focusOnThis: string;
  markDone: string;
  nothingNow: string;
  nothingNowHint: string;
  planDay: string;
  yourDay: string;
  emptyDay: string;
  openRoutine: string;
  today: string;
  todayEmpty: string;
  organize: string;
  week: string;
  weekSentence: (done: number, minutes: number) => string;
  todaySentence: (done: number, minutes: number) => string;
  doneLabel: string;
  notes: readonly string[];
};

const COPY: Record<Locale, Copy> = {
  "pt-BR": {
    morning: "Bom dia",
    afternoon: "Boa tarde",
    evening: "Boa noite",
    now: "Agora",
    next: "Em seguida",
    focusOnThis: "Focar nisso",
    markDone: "Marcar como feito",
    nothingNow: "Nada pedindo sua atenção agora.",
    nothingNowHint: "Escolha um card para hoje na Rotina. Um só já é o bastante.",
    planDay: "Planejar o dia",
    yourDay: "Seu dia",
    emptyDay: "Nada marcado na rotina de hoje.",
    openRoutine: "Abrir a Rotina",
    today: "Foco de hoje",
    todayEmpty: "A lista de hoje está vazia. Puxe cards da semana na Rotina.",
    organize: "Organizar na Rotina",
    week: "Sua semana",
    weekSentence: (d, m) =>
      `Nos últimos sete dias você concluiu ${d} ${d === 1 ? "tarefa" : "tarefas"} e focou ${m} ${m === 1 ? "minuto" : "minutos"}.`,
    todaySentence: (d, m) => `Hoje: ${d} ${d === 1 ? "feita" : "feitas"} · ${m} min de foco`,
    doneLabel: "concluídas",
    notes: [
      "Você não precisa resolver a semana inteira hoje. Escolha o próximo passo possível.",
      "Um ritmo gentil também é um ritmo produtivo.",
      "Uma lista curta pode ser mais acolhedora que uma lista completa.",
      "Se o plano mudar, você não falhou. Apenas está encontrando outro caminho.",
      "Terminar uma pequena tarefa diz ao seu cérebro: eu consigo continuar.",
      "O que cabe em cinco minutos merece existir.",
    ],
  },
  en: {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
    now: "Now",
    next: "Up next",
    focusOnThis: "Focus on this",
    markDone: "Mark as done",
    nothingNow: "Nothing is asking for your attention right now.",
    nothingNowHint: "Pick a card for today in Routine. One is enough.",
    planDay: "Plan the day",
    yourDay: "Your day",
    emptyDay: "Nothing scheduled in today's routine.",
    openRoutine: "Open Routine",
    today: "Today's focus",
    todayEmpty: "Today's list is empty. Pull cards from the week in Routine.",
    organize: "Organize in Routine",
    week: "Your week",
    weekSentence: (d, m) =>
      `In the last seven days you finished ${d} ${d === 1 ? "task" : "tasks"} and focused for ${m} ${m === 1 ? "minute" : "minutes"}.`,
    todaySentence: (d, m) => `Today: ${d} done · ${m} min of focus`,
    doneLabel: "done",
    notes: [
      "You do not need to solve the whole week today. Choose the next possible step.",
      "A gentle pace is a productive pace too.",
      "A short list can feel more welcoming than a complete one.",
      "If the plan changes, you have not failed. You are finding another path.",
      "Finishing a small task tells your brain: I can keep going.",
      "What fits in five minutes deserves to exist.",
    ],
  },
  es: {
    morning: "Buenos días",
    afternoon: "Buenas tardes",
    evening: "Buenas noches",
    now: "Ahora",
    next: "Después",
    focusOnThis: "Enfocarme en esto",
    markDone: "Marcar como hecha",
    nothingNow: "Nada pide tu atención ahora.",
    nothingNowHint: "Elige una tarjeta para hoy en Rutina. Una basta.",
    planDay: "Planear el día",
    yourDay: "Tu día",
    emptyDay: "Nada agendado en la rutina de hoy.",
    openRoutine: "Abrir Rutina",
    today: "Enfoque de hoy",
    todayEmpty: "La lista de hoy está vacía. Trae tarjetas de la semana en Rutina.",
    organize: "Organizar en Rutina",
    week: "Tu semana",
    weekSentence: (d, m) =>
      `En los últimos siete días terminaste ${d} ${d === 1 ? "tarea" : "tareas"} y te enfocaste ${m} ${m === 1 ? "minuto" : "minutos"}.`,
    todaySentence: (d, m) => `Hoy: ${d} hechas · ${m} min de enfoque`,
    doneLabel: "hechas",
    notes: [
      "No necesitas resolver toda la semana hoy. Elige el próximo paso posible.",
      "Un ritmo amable también es productivo.",
      "Una lista corta puede ser más acogedora que una completa.",
      "Si el plan cambia, no fallaste. Estás encontrando otro camino.",
      "Terminar una tarea pequeña le dice a tu cerebro: puedo seguir.",
      "Lo que cabe en cinco minutos merece existir.",
    ],
  },
};

type FocusLog = { date: string; minutes: number };

function readFocusLog(): FocusLog[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FOCUS_HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function OceanHome() {
  const { user } = useAuth();
  const { locale, dateLocale } = useI18n();
  const copy = COPY[locale];
  const { ready, tasks, tasksByBoard, scheduleForDate, getTask, getCategory, toggleDone } = useTasks();
  const [now, setNow] = useState<number | null>(null);
  const [focusLog, setFocusLog] = useState<FocusLog[]>([]);
  const today = todayISO();

  useEffect(() => {
    const tick = () => setNow(nowMinutes());
    // Read the clock and the focus history after mount (both are client-only).
    const frame = window.requestAnimationFrame(() => {
      tick();
      setFocusLog(readFocusLog());
    });
    const id = window.setInterval(tick, 30_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(id);
    };
  }, []);

  const daily = tasksByBoard("daily");
  const blocks = useMemo(
    () => [...scheduleForDate(today)].sort((a, b) => a.startMinutes - b.startMinutes),
    [scheduleForDate, today],
  );

  // What is "now": the task in the block happening now, otherwise the first
  // open card of today, otherwise the next block of the day.
  const present = useMemo(() => {
    const minute = now ?? 0;
    const current = blocks.find((b) => b.startMinutes <= minute && minute < b.startMinutes + b.durationMinutes);
    const currentTask = current?.taskId ? getTask(current.taskId) : undefined;
    if (current && (!currentTask || currentTask.status !== "done")) return { block: current, task: currentTask };
    const firstOpen = daily.find((t) => t.status !== "done");
    if (firstOpen) return { block: undefined, task: firstOpen };
    const upcoming = blocks.find((b) => b.startMinutes > minute);
    if (upcoming) return { block: upcoming, task: upcoming.taskId ? getTask(upcoming.taskId) : undefined };
    return null;
  }, [blocks, daily, getTask, now]);

  const upNext = useMemo(() => {
    const minute = now ?? 0;
    return blocks
      .filter((b) => b.startMinutes > minute && b.id !== present?.block?.id)
      .filter((b) => !b.taskId || getTask(b.taskId)?.status !== "done")
      .slice(0, 2);
  }, [blocks, getTask, now, present]);

  const stats = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6));
    const doneOn = (d: string) => tasks.filter((t) => t.status === "done" && t.completedAt?.slice(0, 10) === d).length;
    const minutesOn = (d: string) => focusLog.filter((l) => l.date === d).reduce((s, l) => s + l.minutes, 0);
    const perDay = days.map((d) => ({ date: d, done: doneOn(d), minutes: minutesOn(d) }));
    return {
      perDay,
      weekDone: perDay.reduce((s, d) => s + d.done, 0),
      weekMinutes: perDay.reduce((s, d) => s + d.minutes, 0),
      todayDone: doneOn(today),
      todayMinutes: minutesOn(today),
    };
  }, [focusLog, tasks, today]);

  if (!ready) return <div className="oq-panel h-[60vh] rounded-[28px]" />;

  const hour = now === null ? 9 : Math.floor(now / 60);
  const greeting = hour < 12 ? copy.morning : hour < 18 ? copy.afternoon : copy.evening;
  const firstName = user?.name?.split(" ")[0];
  const note = copy.notes[new Date(`${today}T12:00:00`).getDate() % copy.notes.length];

  const toggle = (task: Task) => {
    playUiSound(task.status === "done" ? "uncomplete" : "complete");
    toggleDone(task.id);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* 0. Open or close the day, once a day, when it is the moment. */}
      <DayRitual hour={now === null ? null : Math.floor(now / 60)} />

      {/* 1. The present: greeting, what to do now, and the shape of the day. */}
      <Panel className="lg:col-span-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
          <div className="min-w-0">
            <Eyebrow>{formatLongDate(today, dateLocale)}</Eyebrow>
            <h1 className="font-moment mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {greeting}
              {firstName ? `, ${firstName}` : ""}.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{copy.todaySentence(stats.todayDone, stats.todayMinutes)}</p>

            <div className="mt-8 rounded-3xl border border-primary/25 bg-primary/[0.07] p-5 sm:p-6">
              {present?.task || present?.block ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                    </span>
                    <Eyebrow className="text-primary">{copy.now}</Eyebrow>
                    {present.block && (
                      <span className="text-xs text-muted-foreground">
                        {minutesToTimeLabel(present.block.startMinutes)} –{" "}
                        {minutesToTimeLabel(present.block.startMinutes + present.block.durationMinutes)}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    {present.task && (
                      <span className="mt-1.5">
                        <CompleteCheck
                          done={present.task.status === "done"}
                          onToggle={() => toggle(present.task!)}
                          label={copy.markDone}
                          size={22}
                        />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-moment text-2xl font-semibold leading-tight text-foreground sm:text-[28px]">
                        {present.task?.title ?? present.block?.title}
                      </p>
                      {present.task && getCategory(present.task.categoryId) && (
                        <p className="mt-1 text-sm text-muted-foreground">{getCategory(present.task.categoryId)?.name}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href={present.task ? `/foco?task=${encodeURIComponent(present.task.id)}` : "/foco"}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_10px_30px_-12px_var(--oq-accent)] transition-transform duration-[var(--oq-dur-quick)] hover:brightness-105 active:scale-[0.97]"
                    >
                      <Play size={15} fill="currentColor" /> {copy.focusOnThis}
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <Eyebrow className="text-primary">{copy.now}</Eyebrow>
                  <p className="font-moment mt-3 text-xl font-semibold text-foreground">{copy.nothingNow}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{copy.nothingNowHint}</p>
                  <Link
                    href="/rotina"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform duration-[var(--oq-dur-quick)] active:scale-[0.97]"
                  >
                    {copy.planDay} <ArrowRight size={15} />
                  </Link>
                </>
              )}
            </div>
          </div>

          <DayStrip blocks={blocks} now={now} getTask={getTask} copy={copy} upNextIds={upNext.map((b) => b.id)} />
        </div>
      </Panel>

      {/* 2. Today's short list. */}
      <Panel className="lg:col-span-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">{copy.today}</h2>
          <Link href="/rotina" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            {copy.organize} <ArrowRight size={14} />
          </Link>
        </div>
        {daily.length === 0 ? (
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{copy.todayEmpty}</p>
        ) : (
          <ul className="mt-4 divide-y divide-border/60">
            {daily.map((task) => {
              const done = task.status === "done";
              const cat = getCategory(task.categoryId);
              return (
                <li key={task.id} className="flex items-center gap-3 py-3">
                  <CompleteCheck done={done} onToggle={() => toggle(task)} label={copy.markDone} size={18} />
                  <span className={`min-w-0 flex-1 truncate text-sm ${done ? "text-muted-foreground" : "text-foreground"}`}>
                    <span className={`oq-strike ${done ? "oq-strike-on" : ""}`}>{task.title}</span>
                  </span>
                  {cat && <span className="hidden text-xs text-muted-foreground sm:inline">{cat.name}</span>}
                  {!done && (
                    <Link
                      href={`/foco?task=${encodeURIComponent(task.id)}`}
                      aria-label={`${copy.focusOnThis}: ${task.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary"
                    >
                      <Play size={13} fill="currentColor" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {/* 3. The week, said in a sentence, with one quiet chart. */}
      <Panel className="flex flex-col lg:col-span-5">
        <h2 className="text-base font-semibold text-foreground">{copy.week}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {copy.weekSentence(stats.weekDone, stats.weekMinutes)}
        </p>
        <WeekBars perDay={stats.perDay} dateLocale={dateLocale} label={copy.doneLabel} />
        <p className="mt-auto border-t border-border/60 pt-4 text-sm italic leading-relaxed text-muted-foreground">
          {note}
        </p>
      </Panel>
    </div>
  );
}

function DayStrip({
  blocks,
  now,
  getTask,
  copy,
  upNextIds,
}: {
  blocks: ScheduleBlock[];
  now: number | null;
  getTask: (id: string) => Task | undefined;
  copy: Copy;
  upNextIds: string[];
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <Eyebrow>{copy.yourDay}</Eyebrow>
        <Link href="/rotina" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          {copy.openRoutine} <ArrowRight size={12} />
        </Link>
      </div>
      {blocks.length === 0 ? (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
          <CalendarClock size={18} className="shrink-0" />
          {copy.emptyDay}
        </div>
      ) : (
        <ol className="relative mt-4 space-y-1 border-l border-border/70 pl-5">
          {blocks.map((b) => {
            const task = b.taskId ? getTask(b.taskId) : undefined;
            const end = b.startMinutes + b.durationMinutes;
            const minute = now ?? -1;
            const isNow = b.startMinutes <= minute && minute < end;
            const isPast = end <= minute || task?.status === "done";
            const isNext = upNextIds.includes(b.id);
            return (
              <li key={b.id} className="relative py-1.5">
                <span
                  className={`absolute -left-[25px] top-3 h-2.5 w-2.5 rounded-full border-2 ${
                    isNow ? "border-primary bg-primary" : isPast ? "border-border bg-border" : "border-primary/60 bg-transparent"
                  }`}
                />
                <div className={`flex items-baseline gap-3 ${isPast && !isNow ? "opacity-50" : ""}`}>
                  <span className="w-11 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {minutesToTimeLabel(b.startMinutes)}
                  </span>
                  <span
                    className={`min-w-0 truncate text-sm ${
                      isNow ? "font-semibold text-primary" : "text-foreground"
                    } ${task?.status === "done" ? "line-through" : ""}`}
                  >
                    {task?.title ?? b.title}
                  </span>
                  {isNext && <span className="shrink-0 text-[11px] text-muted-foreground">· {copy.next}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function WeekBars({
  perDay,
  dateLocale,
  label,
}: {
  perDay: { date: string; done: number; minutes: number }[];
  dateLocale: string;
  label: string;
}) {
  const max = Math.max(1, ...perDay.map((d) => d.done));
  return (
    <div className="mt-6 mb-6 flex h-28 items-end gap-2" role="img" aria-label={perDay.map((d) => `${d.date}: ${d.done} ${label}`).join(", ")}>
      {perDay.map((d, i) => {
        const isToday = i === perDay.length - 1;
        const h = d.done === 0 ? 4 : Math.max(10, Math.round((d.done / max) * 88));
        return (
          <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-[11px] tabular-nums text-muted-foreground">{d.done || ""}</span>
            <span
              className={`w-full max-w-[28px] rounded-full transition-[height] duration-[var(--oq-dur-calm)] ease-[var(--oq-ease-out)] ${
                isToday ? "bg-primary" : "bg-primary/35"
              }`}
              style={{ height: h }}
            />
            <span className={`text-[11px] ${isToday ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
              {new Intl.DateTimeFormat(dateLocale, { weekday: "narrow" }).format(new Date(`${d.date}T12:00:00`))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
