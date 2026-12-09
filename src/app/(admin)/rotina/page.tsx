"use client";

import { useState } from "react";
import DayTimeline from "@/components/ocean/DayTimeline";
import { PageIntro } from "@/components/ocean/Panel";
import { OceanPage } from "@/components/ocean/OceanStyles";
import PriorityColumn from "@/components/ocean/PriorityColumn";
import TaskModal from "@/components/ocean/TaskModal";
import { useI18n, useLanguage } from "@/context/LanguageContext";
import { useTasks } from "@/context/TasksContext";
import { formatLongDate, todayISO } from "@/lib/ocean/dates";

export default function RotinaPage() {
  const { t } = useLanguage();
  const { dateLocale } = useI18n();
  const { ready, tasksByBoard } = useTasks();
  const weeklyCount = tasksByBoard("weekly").length;
  const dailyCount = tasksByBoard("daily").length;
  const [date, setDate] = useState(todayISO);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const openTask = (id: string) => {
    setOpenTaskId(id);
    setModalOpen(true);
  };

  if (!ready) {
    return (
      <OceanPage>
        <div className="oq-panel h-[60vh] rounded-[28px]" />
      </OceanPage>
    );
  }

  return (
    <OceanPage>
      <PageIntro
        eyebrow={formatLongDate(todayISO(), dateLocale)}
        title={t("routine.title")}
        hint={weeklyCount === 0 && dailyCount === 0 ? t("routine.assistantEmpty") : t("routine.assistant")}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
        <div className="oq-panel overflow-hidden rounded-[28px] xl:sticky xl:top-28 xl:h-[calc(100dvh-8.5rem)]">
          <DayTimeline date={date} onDateChange={setDate} onOpenTask={openTask} />
        </div>
        <div className="flex flex-col gap-5">
          <PriorityColumn
            board="daily"
            date={date}
            title={t("routine.focusToday")}
            emptyText={t("routine.emptyFocusToday")}
            onOpenTask={openTask}
          />
          <PriorityColumn
            board="weekly"
            date={date}
            title={t("routine.focusWeekly")}
            emptyText={t("routine.emptyFocusWeekly")}
            onOpenTask={openTask}
          />
        </div>
      </div>

      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setOpenTaskId(null);
        }}
        taskId={openTaskId}
        scheduleDate={date}
      />
    </OceanPage>
  );
}
