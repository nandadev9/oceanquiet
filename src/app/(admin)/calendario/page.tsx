"use client";

import OceanCalendar from "@/components/ocean/OceanCalendar";
import { OceanPage } from "@/components/ocean/OceanStyles";
import { PageIntro } from "@/components/ocean/Panel";
import { useLanguage } from "@/context/LanguageContext";
import { useTasks } from "@/context/TasksContext";

export default function CalendarioPage() {
  const { t } = useLanguage();
  const { ready } = useTasks();

  if (!ready) {
    return (
      <OceanPage>
        <div className="oq-panel h-64 rounded-[28px]" />
      </OceanPage>
    );
  }

  return (
    <OceanPage>
      <PageIntro title={t("calendar.title")} />
      <OceanCalendar />
    </OceanPage>
  );
}
