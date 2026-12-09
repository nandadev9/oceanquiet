"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useTasks } from "@/context/TasksContext";
import { useI18n } from "@/context/LanguageContext";
import type { Locale } from "@/i18n/translations";
import { FOCUS_HISTORY_KEY } from "@/lib/ocean/focus";
import { addDaysISO, todayISO } from "@/lib/ocean/dates";
import Panel, { Eyebrow } from "@/components/ocean/Panel";

/**
 * Insights reads like a short letter about the last two weeks: one sentence
 * that sums it up, two quiet charts, where the energy went, and at most three
 * suggestions. No grid of metric cards.
 */

type FocusLog = { date: string; minutes: number };
type TipId = "tooManyDaily" | "emptyDaily" | "tooManyWeekly" | "bigBacklog" | "onlyWork" | "noCare" | "keepGoing";

type Copy = {
  eyebrow: string;
  title: string;
  summary: (done: number, minutes: number, days: number) => string;
  compare: (diff: number) => string;
  same: string;
  focus: string;
  focusUnit: string;
  completed: string;
  completedUnit: string;
  thisWeek: string;
  lastWeek: string;
  areas: string;
  areasHint: string;
  noAreas: string;
  open: (n: number) => string;
  tips: string;
  tip: Record<TipId, { title: string; text: string }>;
  organize: string;
};

const COPY: Record<Locale, Copy> = {
  "pt-BR": {
    eyebrow: "Últimos 14 dias",
    title: "Como você tem andado",
    summary: (d, m, days) =>
      `Você concluiu ${d} ${d === 1 ? "tarefa" : "tarefas"} e focou ${m} minutos, aparecendo em ${days} ${days === 1 ? "dia" : "dias"} das duas últimas semanas.`,
    compare: (diff) => (diff > 0 ? `${diff} a mais que na semana anterior.` : `${-diff} a menos que na semana anterior, e tudo bem.`),
    same: "O mesmo ritmo da semana anterior.",
    focus: "Minutos de foco",
    focusUnit: "min",
    completed: "Tarefas concluídas",
    completedUnit: "concluídas",
    thisWeek: "Esta semana",
    lastWeek: "Semana anterior",
    areas: "Para onde foi sua energia",
    areasHint: "Cards abertos por área da vida.",
    noAreas: "Nenhum card aberto agora.",
    open: (n) => `${n} ${n === 1 ? "aberto" : "abertos"}`,
    tips: "Sugestões para a próxima semana",
    tip: {
      tooManyDaily: { title: "Hoje está cheio demais", text: "Mais de cinco cards no Foco de hoje viram ruído. Devolva alguns para a semana e deixe só o essencial." },
      emptyDaily: { title: "Escolha um card para hoje", text: "Um único card no Foco de hoje já dá direção ao dia." },
      tooManyWeekly: { title: "A semana está pesada", text: "Mais de dez cards na semana. Mande o que não cabe de volta para a caixa de entrada." },
      bigBacklog: { title: "A caixa de entrada cresceu", text: "Muitos cards esperando. Mande para a lixeira o que perdeu o sentido." },
      onlyWork: { title: "Só trabalho e estudo", text: "Quase tudo é Trabalho ou Estudos. Um card de descanso ou lazer também sustenta o foco." },
      noCare: { title: "Espaço para cuidar de você", text: "Nenhum card de Saúde aberto. Sono, comida e movimento são a base de tudo o resto." },
      keepGoing: { title: "Ritmo saudável", text: "Sua lista está equilibrada. Continue escolhendo poucas coisas por dia." },
    },
    organize: "Organizar na Rotina",
  },
  en: {
    eyebrow: "Last 14 days",
    title: "How you've been doing",
    summary: (d, m, days) =>
      `You finished ${d} ${d === 1 ? "task" : "tasks"} and focused for ${m} minutes, showing up on ${days} ${days === 1 ? "day" : "days"} of the last two weeks.`,
    compare: (diff) => (diff > 0 ? `${diff} more than the week before.` : `${-diff} fewer than the week before, and that's fine.`),
    same: "The same pace as the week before.",
    focus: "Focus minutes",
    focusUnit: "min",
    completed: "Tasks finished",
    completedUnit: "finished",
    thisWeek: "This week",
    lastWeek: "Last week",
    areas: "Where your energy went",
    areasHint: "Open cards by area of life.",
    noAreas: "No open cards right now.",
    open: (n) => `${n} open`,
    tips: "Ideas for next week",
    tip: {
      tooManyDaily: { title: "Today is too full", text: "More than five cards in Today's focus becomes noise. Send some back to the week." },
      emptyDaily: { title: "Pick one card for today", text: "A single card in Today's focus already gives the day a direction." },
      tooManyWeekly: { title: "The week is heavy", text: "More than ten cards this week. Send what doesn't fit back to the inbox." },
      bigBacklog: { title: "The inbox has grown", text: "Many cards are waiting. Move what lost its meaning to the trash." },
      onlyWork: { title: "Only work and study", text: "Almost everything is Work or Study. A card for rest or fun also sustains focus." },
      noCare: { title: "Room to look after yourself", text: "No open Health card. Sleep, food and movement hold everything else up." },
      keepGoing: { title: "A healthy pace", text: "Your list is balanced. Keep choosing a few things a day." },
    },
    organize: "Organize in Routine",
  },
  es: {
    eyebrow: "Últimos 14 días",
    title: "Cómo has estado",
    summary: (d, m, days) =>
      `Terminaste ${d} ${d === 1 ? "tarea" : "tareas"} y te enfocaste ${m} minutos, presente en ${days} ${days === 1 ? "día" : "días"} de las últimas dos semanas.`,
    compare: (diff) => (diff > 0 ? `${diff} más que la semana anterior.` : `${-diff} menos que la semana anterior, y está bien.`),
    same: "El mismo ritmo que la semana anterior.",
    focus: "Minutos de enfoque",
    focusUnit: "min",
    completed: "Tareas terminadas",
    completedUnit: "terminadas",
    thisWeek: "Esta semana",
    lastWeek: "Semana anterior",
    areas: "A dónde fue tu energía",
    areasHint: "Tarjetas abiertas por área de la vida.",
    noAreas: "Ninguna tarjeta abierta ahora.",
    open: (n) => `${n} ${n === 1 ? "abierta" : "abiertas"}`,
    tips: "Ideas para la próxima semana",
    tip: {
      tooManyDaily: { title: "Hoy está demasiado lleno", text: "Más de cinco tarjetas en Enfoque de hoy se vuelve ruido. Devuelve algunas a la semana." },
      emptyDaily: { title: "Elige una tarjeta para hoy", text: "Una sola tarjeta en Enfoque de hoy ya le da dirección al día." },
      tooManyWeekly: { title: "La semana está pesada", text: "Más de diez tarjetas esta semana. Devuelve lo que no cabe a la bandeja." },
      bigBacklog: { title: "La bandeja creció", text: "Muchas tarjetas esperando. Manda a la papelera lo que perdió sentido." },
      onlyWork: { title: "Solo trabajo y estudio", text: "Casi todo es Trabajo o Estudios. Una tarjeta de descanso también sostiene el enfoque." },
      noCare: { title: "Espacio para cuidarte", text: "Ninguna tarjeta de Salud abierta. Sueño, comida y movimiento sostienen todo lo demás." },
      keepGoing: { title: "Un ritmo sano", text: "Tu lista está equilibrada. Sigue eligiendo pocas cosas por día." },
    },
    organize: "Organizar en Rutina",
  },
};

export default function InsightsPage() {
  const { ready, tasks, categories } = useTasks();
  const { locale, dateLocale } = useI18n();
  const copy = COPY[locale];
  const [focusLog, setFocusLog] = useState<FocusLog[]>([]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(FOCUS_HISTORY_KEY) || "[]");
        setFocusLog(Array.isArray(parsed) ? parsed : []);
      } catch {
        setFocusLog([]);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const data = useMemo(() => {
    const today = todayISO();
    const days = Array.from({ length: 14 }, (_, i) => addDaysISO(today, i - 13));
    const perDay = days.map((date) => ({
      date,
      done: tasks.filter((t) => t.status === "done" && t.completedAt?.slice(0, 10) === date).length,
      minutes: focusLog.filter((l) => l.date === date).reduce((s, l) => s + l.minutes, 0),
    }));
    const sum = (list: typeof perDay, key: "done" | "minutes") => list.reduce((s, d) => s + d[key], 0);
    const last = perDay.slice(7);
    const prev = perDay.slice(0, 7);
    const active = tasks.filter((t) => !t.archivedAt);
    const open = active.filter((t) => t.status !== "done");
    const areas = categories
      .map((c) => ({ id: c.id, name: c.name, count: open.filter((t) => t.categoryId === c.id).length }))
      .filter((a) => a.count > 0)
      .sort((a, b) => b.count - a.count);
    const board = (b: string) => open.filter((t) => t.board === b).length;
    const tips: TipId[] = [];
    if (board("daily") > 5) tips.push("tooManyDaily");
    else if (board("daily") === 0) tips.push("emptyDaily");
    if (board("weekly") > 10) tips.push("tooManyWeekly");
    if (board("inbox") > 20) tips.push("bigBacklog");
    const workStudy = open.filter((t) => ["trabalho", "estudos"].includes(t.categoryId)).length;
    if (open.length > 3 && workStudy / open.length > 0.85) tips.push("onlyWork");
    if (open.length > 0 && !open.some((t) => t.categoryId === "saude")) tips.push("noCare");
    if (tips.length === 0) tips.push("keepGoing");
    return {
      perDay,
      done: sum(perDay, "done"),
      minutes: sum(perDay, "minutes"),
      presentDays: perDay.filter((d) => d.done > 0 || d.minutes > 0).length,
      weekDiff: sum(last, "done") - sum(prev, "done"),
      areas,
      openCount: open.length,
      tips: tips.slice(0, 3),
    };
  }, [categories, focusLog, tasks]);

  if (!ready) return <div className="oq-panel h-[60vh] rounded-[28px]" />;

  const maxArea = Math.max(1, ...data.areas.map((a) => a.count));

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel className="lg:col-span-12">
        <Eyebrow>{copy.eyebrow}</Eyebrow>
        <h1 className="font-moment mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{copy.title}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {copy.summary(data.done, data.minutes, data.presentDays)}{" "}
          {data.weekDiff === 0 ? copy.same : copy.compare(data.weekDiff)}
        </p>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <Bars title={copy.focus} unit={copy.focusUnit} values={data.perDay.map((d) => ({ date: d.date, value: d.minutes }))} dateLocale={dateLocale} copy={copy} />
          <Bars title={copy.completed} unit={copy.completedUnit} values={data.perDay.map((d) => ({ date: d.date, value: d.done }))} dateLocale={dateLocale} copy={copy} />
        </div>
      </Panel>

      <Panel className="lg:col-span-5">
        <h2 className="text-base font-semibold text-foreground">{copy.areas}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{copy.areasHint}</p>
        {data.areas.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">{copy.noAreas}</p>
        ) : (
          <ul className="mt-5 space-y-4">
            {data.areas.map((a) => (
              <li key={a.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-foreground">{a.name}</span>
                  <span className="tabular-nums text-muted-foreground">{copy.open(a.count)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(a.count / maxArea) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="lg:col-span-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">{copy.tips}</h2>
          <Link href="/rotina" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            {copy.organize} <ArrowRight size={14} />
          </Link>
        </div>
        <ol className="mt-4 divide-y divide-border/60">
          {data.tips.map((id, i) => (
            <li key={id} className="flex gap-4 py-4">
              <span className="font-moment text-lg font-semibold tabular-nums text-primary">{i + 1}</span>
              <div>
                <p className="text-sm font-semibold text-foreground">{copy.tip[id].title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy.tip[id].text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

function Bars({
  title,
  unit,
  values,
  dateLocale,
  copy,
}: {
  title: string;
  unit: string;
  values: { date: string; value: number }[];
  dateLocale: string;
  copy: Copy;
}) {
  const max = Math.max(1, ...values.map((v) => v.value));
  const total = values.slice(7).reduce((s, v) => s + v.value, 0);
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">
          {copy.thisWeek}: <span className="tabular-nums text-foreground">{total}</span> {unit}
        </p>
      </div>
      <div
        className="mt-4 flex h-32 items-end gap-1.5"
        role="img"
        aria-label={`${title}: ${values.map((v) => `${v.date} ${v.value}`).join(", ")}`}
      >
        {values.map((v, i) => {
          const h = v.value === 0 ? 3 : Math.max(8, Math.round((v.value / max) * 120));
          const thisWeek = i >= 7;
          return (
            <div key={v.date} className="group relative flex flex-1 flex-col items-center justify-end" title={`${v.value} ${unit}`}>
              <span
                className={`w-full max-w-[22px] rounded-full ${thisWeek ? "bg-primary" : "bg-primary/30"}`}
                style={{ height: h }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5">
        {values.map((v) => (
          <span key={v.date} className="flex-1 text-center text-[10px] text-muted-foreground">
            {new Intl.DateTimeFormat(dateLocale, { weekday: "narrow" }).format(new Date(`${v.date}T12:00:00`))}
          </span>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary/30" />{copy.lastWeek}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />{copy.thisWeek}</span>
      </div>
    </div>
  );
}
