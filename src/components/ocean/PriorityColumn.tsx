"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import DropSlot from "./DropSlot";
import { useLanguage } from "@/context/LanguageContext";
import { useTasks } from "@/context/TasksContext";
import { TASK_DRAG_MIME, type TaskBoard } from "@/lib/ocean/types";
import TaskCard from "./TaskCard";
import { CARRY_EVENT } from "./DayTimeline";

interface PriorityColumnProps {
  board: Exclude<TaskBoard, "inbox">;
  title: string;
  emptyText?: string;
  onOpenTask: (id: string) => void;
  /** The day shown in the routine: tasks placed on it leave the column. */
  date?: string;
}

export default function PriorityColumn({
  board,
  title,
  emptyText,
  onOpenTask,
  date,
}: PriorityColumnProps) {
  const { t } = useLanguage();
  const { tasksByBoard, setBoard, draggingTaskId, slotForTaskOnDate } = useTasks();
  // A task placed in the day's routine lives there, not here, so the columns
  // shrink as the day fills. Dragging it back out of the routine returns it.
  const tasks = tasksByBoard(board).filter((t) => !date || !slotForTaskOnDate(t.id, date));
  const [isOver, setIsOver] = useState(false);
  // A block carried out of the day timeline (pointer drag, not native drag).
  const [timelineCarry, setTimelineCarry] = useState<string | null>(null);
  useEffect(() => {
    const onCarry = (e: Event) => {
      const { zone, taskId } = (e as CustomEvent<{ zone: string | null; taskId: string | null }>).detail;
      setTimelineCarry(zone === board ? taskId : null);
    };
    window.addEventListener(CARRY_EVENT, onCarry);
    return () => window.removeEventListener(CARRY_EVENT, onCarry);
  }, [board]);
  const over = isOver || !!timelineCarry;
  const incomingId = timelineCarry ?? (isOver ? draggingTaskId : null);
  const carryingIn = !!incomingId && !tasks.some((t) => t.id === incomingId);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsOver(true);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsOver(false);
    const id = e.dataTransfer.getData(TASK_DRAG_MIME) || e.dataTransfer.getData("text/plain");
    if (id) setBoard(id, board);
  };

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsOver(false);
      }}
      onDrop={handleDrop}
      data-drop-zone={board}
      className={`oq-panel flex flex-col rounded-[28px] transition-[background-color,box-shadow] duration-[var(--oq-dur-base)] ease-[var(--oq-ease-out)] ${
        over ? "ring-2 ring-primary/50" : ""
      }`}
    >
      <header className="flex items-center justify-between px-5 pt-5 pb-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground truncate">{title}</h2>
        </div>
        <span className="text-xs font-semibold tabular-nums text-muted-foreground bg-muted rounded-full px-2 py-0.5 flex-shrink-0">
          {tasks.length}
        </span>
      </header>
      <div className="px-3 pb-3 pt-1 space-y-2">
        {tasks.length === 0 && !carryingIn && (
          <p className="mx-2 rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm leading-relaxed text-muted-foreground">
            {emptyText ?? t("routine.dropTaskHere")}
          </p>
        )}
        <AnimatePresence initial={false}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} variant="priority" onOpen={onOpenTask} />
          ))}
          {carryingIn && <DropSlot key="drop-slot" height={76} />}
        </AnimatePresence>
      </div>
    </section>
  );
}
