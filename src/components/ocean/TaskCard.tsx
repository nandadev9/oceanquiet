"use client";

import {
  ArrowUp,
  Calendar,
  GripVertical,
  ListChecks,
  Paperclip,
  Star,
} from "lucide-react";
import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { duration, ease, spring } from "@/lib/ocean/motion";
import { playUiSound } from "@/lib/ocean/ui-sound";
import CompleteCheck from "./CompleteCheck";
import { useDragFeel } from "./DragFeel";
import { useI18n } from "@/context/LanguageContext";
import type { Locale } from "@/i18n/translations";
import { useTasks } from "@/context/TasksContext";
import { formatDueLabel } from "@/lib/ocean/dates";
import { setDragTaskId } from "@/lib/ocean/drag";
import { TASK_DRAG_MIME } from "@/lib/ocean/types";
import type { Task } from "@/lib/ocean/types";
import StatusBadge from "./StatusBadge";
import TrashAction from "./TrashAction";

type Variant = "board" | "list" | "priority";

const CARD_COPY: Record<Locale, {
  markDone: string;
  favorite: string;
  unfavorite: string;
  prioritize: string;
  prioritizeTitle: string;
  archive: string;
  archiveTitle: string;
}> = {
  "pt-BR": { markDone: "Marcar como feito", favorite: "Favoritar", unfavorite: "Desfavoritar", prioritize: "Priorizar: enviar para o foco da semana", prioritizeTitle: "Priorizar: vai para o Foco da semana", archive: "Arquivar", archiveTitle: "Arquivar (lixeira 30 dias)" },
  en: { markDone: "Mark as done", favorite: "Add to favorites", unfavorite: "Remove from favorites", prioritize: "Prioritize: send to weekly focus", prioritizeTitle: "Prioritize: moves to weekly focus", archive: "Archive", archiveTitle: "Archive (trash for 30 days)" },
  es: { markDone: "Marcar como hecha", favorite: "Agregar a favoritos", unfavorite: "Quitar de favoritos", prioritize: "Priorizar: enviar al enfoque semanal", prioritizeTitle: "Priorizar: va al enfoque semanal", archive: "Archivar", archiveTitle: "Archivar (papelera durante 30 días)" },
};

interface TaskCardProps {
  task: Task;
  variant?: Variant;
  draggable?: boolean;
  showPrioritize?: boolean;
  onOpen: (taskId: string) => void;
  onDragStart?: (taskId: string) => void;
  onDragEnd?: () => void;
}

export default function TaskCard({
  task,
  variant = "board",
  draggable = true,
  showPrioritize = false,
  onOpen,
  onDragStart,
  onDragEnd,
}: TaskCardProps) {
  const { getCategory, toggleDone, toggleFavorite, prioritize, archiveTask, setDraggingTaskId } = useTasks();
  const { dateLocale, locale } = useI18n();
  const copy = CARD_COPY[locale];
  const cat = getCategory(task.categoryId);
  const didDrag = useRef(false);
  const reduce = useReducedMotion();
  const { begin, draggingId, landingId } = useDragFeel();
  const isDone = task.status === "done";
  const isPickedUp = draggingId === task.id;
  const isLanding = landingId === task.id;
  const [glow, setGlow] = useState(0);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    didDrag.current = true;
    e.dataTransfer.setData(TASK_DRAG_MIME, task.id);
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "copyMove";
    begin(task.id, e.currentTarget, e);
    setDraggingTaskId(task.id);
    setDragTaskId(task.id);
    onDragStart?.(task.id);
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDragTaskId(null);
    onDragEnd?.();
  };

  const handleClick = () => {
    if (didDrag.current) {
      didDrag.current = false;
      return;
    }
    onOpen(task.id);
  };

  const handleToggleDone = () => {
    if (!isDone) {
      setGlow((n) => n + 1);
      playUiSound("complete");
    } else {
      playUiSound("uncomplete");
    }
    toggleDone(task.id);
  };

  // The card's place in its list. Neighbours glide when a card arrives or
  // leaves; the card itself fades to a soft slot while it is being carried.
  const shellProps = {
    layout: reduce ? false : ("position" as const),
    transition: { layout: spring.layout },
    initial: reduce ? false : { opacity: 0, scale: 0.98 },
    animate: { opacity: isLanding ? 0 : 1, scale: 1 },
    exit: reduce ? undefined : { opacity: 0, scale: 0.98, transition: { duration: duration.quick, ease: ease.out } },
    "data-task-card": task.id,
  };

  const title = (
    <span
      className={cn(
        "oq-strike",
        isDone ? "oq-strike-on text-muted-foreground" : variant === "priority" ? "text-foreground" : "text-foreground/90",
      )}
    >
      {task.title}
    </span>
  );

  if (variant === "list") {
    return (
      <motion.div {...shellProps} className="relative">
        <div
          draggable={draggable}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onClick={handleClick}
          className={cn(
            "group relative flex items-center gap-3 px-5 py-3.5 cursor-pointer",
            "transition-[background-color,opacity,transform] duration-[var(--oq-dur-quick)] ease-[var(--oq-ease-out)]",
            "hover:bg-foreground/[0.035]",
            task.favorite && "bg-primary/[0.05]",
            isPickedUp && "opacity-30 scale-[0.985]",
          )}
        >
          {draggable && <GripVertical size={15} className="flex-shrink-0 cursor-grab text-muted-foreground/45" />}
          <CompleteCheck done={isDone} onToggle={handleToggleDone} label={copy.markDone} size={17} />
          <span className="min-w-0 flex-1 truncate text-sm">{title}</span>
          <StatusBadge status={task.status} />
          {task.subtasks.length > 0 && (
            <span className="inline-flex flex-shrink-0 items-center gap-1 text-xs text-muted-foreground">
              <ListChecks size={12} />
              {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
            </span>
          )}
          {task.dueDate && (
            <span className="inline-flex flex-shrink-0 items-center gap-1 text-xs text-muted-foreground">
              <Calendar size={12} />
              {formatDueLabel(task.dueDate, dateLocale)}
            </span>
          )}
          <CardActions
            task={task}
            showPrioritize={showPrioritize}
            onToggleFavorite={() => toggleFavorite(task.id)}
            onPrioritize={() => prioritize(task.id)}
            onArchive={() => archiveTask(task.id)}
          />
          <CompletionGlow trigger={glow} />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div {...shellProps} className="relative">
      <div
        draggable={draggable}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleClick}
        className={cn(
          "group relative overflow-hidden rounded-xl border bg-card p-3 backdrop-blur-md",
          "cursor-grab active:cursor-grabbing",
          "transition-[transform,border-color,background-color,opacity] duration-[var(--oq-dur-quick)] ease-[var(--oq-ease-out)]",
          "hover:-translate-y-px hover:border-primary/35 hover:bg-secondary/80",
          task.favorite ? "border-primary/30" : "border-border/70",
          isPickedUp && "opacity-30 scale-[0.98] border-dashed border-primary/50 hover:translate-y-0",
        )}
      >
        <div className="flex items-start gap-2.5">
          {draggable && <GripVertical size={14} className="mt-0.5 flex-shrink-0 text-muted-foreground/45" />}
          <span className="mt-px">
            <CompleteCheck done={isDone} onToggle={handleToggleDone} label={copy.markDone} size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium leading-snug">{title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {cat && (
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${cat.color.badge}`}>
                  {cat.name}
                </span>
              )}
              <StatusBadge status={task.status} />
              {task.dueDate && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Calendar size={11} />
                  {formatDueLabel(task.dueDate, dateLocale)}
                </span>
              )}
              {task.subtasks.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <ListChecks size={11} />
                  {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
                </span>
              )}
              {task.links.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Paperclip size={11} />
                  {task.links.length}
                </span>
              )}
            </div>
          </div>
          <CardActions
            task={task}
            showPrioritize={showPrioritize}
            onToggleFavorite={() => toggleFavorite(task.id)}
            onPrioritize={() => prioritize(task.id)}
            onArchive={() => archiveTask(task.id)}
          />
        </div>
        <CompletionGlow trigger={glow} />
      </div>
    </motion.div>
  );
}

/**
 * A wash of the scene's light that sweeps across the card once when a task is
 * completed, like moonlight passing over water.
 */
function CompletionGlow({ trigger }: { trigger: number }) {
  const reduce = useReducedMotion();
  if (reduce || trigger === 0) return null;
  return (
    <motion.span
      key={trigger}
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
      style={{
        background:
          "linear-gradient(100deg, transparent 0%, color-mix(in srgb, var(--oq-accent) 22%, transparent) 45%, color-mix(in srgb, var(--oq-accent) 8%, transparent) 60%, transparent 100%)",
        backgroundSize: "220% 100%",
      }}
      initial={{ backgroundPositionX: "120%", opacity: 1 }}
      animate={{ backgroundPositionX: "-60%", opacity: 0 }}
      transition={{ duration: duration.calm * 2, ease: ease.drift, opacity: { duration: duration.calm * 2, ease: [0.6, 0, 0.8, 0.4] } }}
    />
  );
}

function CardActions({
  task,
  showPrioritize,
  onToggleFavorite,
  onPrioritize,
  onArchive,
}: {
  task: Task;
  showPrioritize: boolean;
  onToggleFavorite: () => void;
  onPrioritize: () => void;
  onArchive: () => void;
}) {
  const { locale } = useI18n();
  const copy = CARD_COPY[locale];
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  return (
    <div className="flex flex-col items-center gap-1 flex-shrink-0">
      <button
        onClick={(e) => {
          stop(e);
          onToggleFavorite();
        }}
        className={`p-0.5 rounded ${
          task.favorite
            ? "text-amber-500"
            : "text-muted-foreground/60 opacity-0 group-hover:opacity-100 hover:text-amber-400"
        } transition-opacity`}
        aria-label={task.favorite ? copy.unfavorite : copy.favorite}
        title={task.favorite ? copy.unfavorite : copy.favorite}
      >
        <Star size={14} fill={task.favorite ? "currentColor" : "none"} />
      </button>
      {showPrioritize && task.board === "inbox" && (
        <button
          onClick={(e) => {
            stop(e);
            onPrioritize();
          }}
          className="p-0.5 rounded text-muted-foreground/60 opacity-0 group-hover:opacity-100 hover:text-primary transition-opacity"
          aria-label={copy.prioritize}
          title={copy.prioritizeTitle}
        >
          <ArrowUp size={14} />
        </button>
      )}
      <TrashAction show={task.status === "done"} onTrash={onArchive} size={13} />
    </div>
  );
}
