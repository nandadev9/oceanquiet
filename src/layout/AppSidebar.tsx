"use client";

import React, { useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Brain, Home } from "lucide-react";
import {
  CalenderIcon,
  TaskIcon,
  TimeIcon,
  UserCircleIcon,
} from "../icons";
import { useSidebar } from "../context/SidebarContext";
import { useI18n } from "@/context/LanguageContext";
import type { TranslationKey } from "@/i18n/translations";

type NavItem = {
  nameKey: TranslationKey;
  icon: React.ReactNode;
  path: string;
};

const navItems: NavItem[] = [
  { icon: <Home className="h-5 w-5" />, nameKey: "navigation.home", path: "/" },
  { icon: <TimeIcon />, nameKey: "navigation.routine", path: "/rotina" },
  { icon: <TaskIcon />, nameKey: "navigation.tasks", path: "/tasks" },
  { icon: <Brain className="h-5 w-5" />, nameKey: "navigation.focus", path: "/foco" },
  { icon: <CalenderIcon />, nameKey: "navigation.calendar", path: "/calendario" },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    nameKey: "navigation.insights",
    path: "/insights",
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen } = useSidebar();
  const { t } = useI18n();
  const pathname = usePathname();
  const isOpen = isExpanded || isMobileOpen;
  const isCompact = !isOpen;
  const isActive = useCallback((path: string) => path === pathname, [pathname]);

  return (
    <aside
      className={`oq-theme-sidebar fixed inset-y-3 left-3 z-999999 flex h-[calc(100dvh-1.5rem)] flex-col rounded-[28px] border px-3 py-3 text-gray-900 shadow-[0_24px_72px_-28px_rgba(15,23,42,0.58)] transition-[width,transform,background-color,border-color] duration-300 ease-out dark:text-white/90 ${
        isOpen ? "w-[278px]" : "w-[78px]"
      } ${
        isMobileOpen
          ? "translate-x-0"
          : "-translate-x-[calc(100%+1rem)] lg:translate-x-0"
      }`}
    >
      <div
        className={`mb-5 flex h-12 shrink-0 items-center border-b border-gray-200/80 pb-4 dark:border-white/10 ${
          isOpen ? "px-2" : "justify-center"
        }`}
      >
        <Link
          href="/"
          aria-label="OceanQuiet"
          className="inline-flex rounded-2xl focus-visible:outline-none"
        >
          {isOpen ? (
            <>
              <Image
                className="dark:hidden"
                src="/images/logo/oceanquiet-logo.svg"
                alt="OceanQuiet"
                width={168}
                height={34}
                priority
              />
              <Image
                className="hidden dark:block"
                src="/images/logo/oceanquiet-logo-dark.svg"
                alt="OceanQuiet"
                width={168}
                height={34}
                priority
              />
            </>
          ) : (
            <span className="block h-9 w-9" aria-hidden="true">
              <Image
                src="/images/logo/oceanquiet-icon.svg"
                alt=""
                width={36}
                height={36}
                priority
              />
            </span>
          )}
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto no-scrollbar">
        <nav aria-label={t("navigation.menu")}>
          {isOpen && (
            <h2 className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-gray-500">
              {t("navigation.menu")}
            </h2>
          )}

          <ul className="flex flex-col gap-2">
            {navItems.map((nav) => {
              const active = isActive(nav.path);
              const label = t(nav.nameKey);
              const tooltipId = `sidebar-tooltip-${nav.path.replace("/", "") || "home"}`;

              return (
                <li key={nav.path} className="group relative">
                  <Link
                    href={nav.path}
                    aria-current={active ? "page" : undefined}
                    aria-label={isCompact ? label : undefined}
                    aria-describedby={isCompact ? tooltipId : undefined}
                    className={`relative flex h-12 w-full items-center rounded-2xl text-sm font-medium transition-all duration-200 focus-visible:outline-none ${
                      isOpen ? "gap-3 px-3" : "justify-center"
                    } ${
                      active
                        ? "bg-brand-500 text-white shadow-[0_12px_26px_-14px_var(--oq-accent-strong)]"
                        : "text-gray-500 hover:bg-white/65 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-brand-300"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        active
                          ? "bg-white/15 text-current"
                          : "bg-gray-100/80 text-current group-hover:bg-brand-50 dark:bg-white/[0.07] dark:group-hover:bg-brand-500/15"
                      }`}
                    >
                      {nav.icon}
                    </span>
                    {isOpen && <span className="truncate">{label}</span>}
                  </Link>

                  {isCompact && (
                    <span
                      id={tooltipId}
                      role="tooltip"
                      className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-[60] -translate-x-2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-gray-200 bg-white/95 px-3 py-2 text-xs font-semibold text-gray-700 opacity-0 shadow-lg backdrop-blur-sm transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 dark:border-white/10 dark:bg-gray-900/95 dark:text-gray-100"
                    >
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="mt-auto shrink-0 border-t border-gray-200/80 pt-4 dark:border-white/10">
        {(() => {
          const active = pathname === "/profile";
          const label = t("navigation.profile");
          const tooltipId = "sidebar-tooltip-profile";

          return (
            <div className="group relative">
              <Link
                href="/profile"
                aria-current={active ? "page" : undefined}
                aria-label={isCompact ? label : undefined}
                aria-describedby={isCompact ? tooltipId : undefined}
                className={`flex h-12 w-full items-center rounded-2xl text-sm font-medium transition-all duration-200 focus-visible:outline-none ${
                  isOpen ? "gap-3 px-2" : "justify-center"
                } ${
                  active
                    ? "bg-brand-500 text-white shadow-[0_12px_26px_-14px_var(--oq-accent-strong)]"
                    : "text-gray-600 hover:bg-white/65 hover:text-brand-600 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-brand-300"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? "bg-white/15 text-current"
                      : "bg-gray-100/80 text-current dark:bg-white/[0.07]"
                  }`}
                >
                  <UserCircleIcon />
                </span>
                {isOpen && (
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{label}</span>
                    <span className="block truncate text-[11px] opacity-65">
                      {t("navigation.accountAndPlan")}
                    </span>
                  </span>
                )}
              </Link>

              {isCompact && (
                <span
                  id={tooltipId}
                  role="tooltip"
                  className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-[60] -translate-x-2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-gray-200 bg-white/95 px-3 py-2 text-xs font-semibold text-gray-700 opacity-0 shadow-lg backdrop-blur-sm transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 dark:border-white/10 dark:bg-gray-900/95 dark:text-gray-100"
                >
                  {label}
                </span>
              )}
            </div>
          );
        })()}
      </div>
    </aside>
  );
};

export default AppSidebar;
