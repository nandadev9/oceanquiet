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
      className={`flex flex-col min-h-[280px] xl:min-h-0 h-[360px] xl:h-full border-t xl:border-t-0 xl:border-l border-gray-100 dark:border-gray-800 transition-colors duration-[var(--oq-dur-base)] ease-[var(--oq-ease-out)] ${
        over ? "bg-primary/[0.05]" : ""
      }`}
    >
      <header className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-gray-800">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-gray-800 dark:text-white/90 truncate">{title}</h2>
        </div>
        <span className="text-xs font-semibold text-gray-400 bg-gray-50 dark:bg-white/5 rounded-full px-2 py-0.5 flex-shrink-0">
          {tasks.length}
        </span>
      </header>
      <div className="oq-scroll flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[120px]">
        {tasks.length === 0 && !carryingIn && (
          <p className="text-xs text-gray-400 text-center px-3 py-8 leading-relaxed">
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
