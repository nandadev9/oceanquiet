"use client";

import { useI18n } from "@/context/LanguageContext";
import UserInfoCard from "./UserInfoCard";
import UserMetaCard from "./UserMetaCard";
import UserPlanCard from "./UserPlanCard";
import ProfileTrashCard from "./ProfileTrashCard";
import { OceanPage } from "@/components/ocean/OceanStyles";
import { PageIntro } from "@/components/ocean/Panel";

export default function ProfilePageContent() {
  const { t } = useI18n();

  return (
    <OceanPage>
      <PageIntro title={t("profile.title")} />
      <div className="grid gap-5 lg:grid-cols-[minmax(260px,1fr)_minmax(0,2fr)] lg:items-start">
        <div className="lg:sticky lg:top-28">
          <UserMetaCard />
        </div>
        <div className="space-y-5">
          <UserInfoCard />
          <UserPlanCard />
          <ProfileTrashCard />
        </div>
      </div>
    </OceanPage>
  );
}
