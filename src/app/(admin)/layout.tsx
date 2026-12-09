"use client";

import { useSidebar } from "@/context/SidebarContext";
import { usePathname } from "next/navigation";
import AuthGuard from "@/components/auth/AuthGuard";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isMobileOpen } = useSidebar();
  const pathname = usePathname();
  const isFocusExperience = pathname === "/foco";

  // The desktop rail floats over the canvas and never shifts content on hover.
  const mainContentMargin = isMobileOpen ? "ml-0" : "lg:ml-[104px]";

  return (
    <AuthGuard>
      <div className="oq-theme-shell min-h-screen xl:flex">
      {/* Sidebar and Backdrop */}
      <AppSidebar />
      <Backdrop />
      {/* Main Content Area */}
      <div
        className={`oq-theme-main min-w-0 flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
      >
        {/* Header */}
        <AppHeader />
        {/* The focus route deliberately uses the whole available canvas for ambient scenes.
            Other screens line up with the floating header's edges (1rem). */}
        <div className={`oq-theme-content ${isFocusExperience ? "max-w-none" : "px-4 pb-10 pt-5 md:pt-6"}`}>
          {children}
        </div>
      </div>
      </div>
    </AuthGuard>
  );
}
