import { Figtree, Montserrat } from 'next/font/google';
import type { Metadata } from "next";
import './globals.css';
import "flatpickr/dist/flatpickr.css";
import { SidebarProvider } from '@/context/SidebarContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { TasksProvider } from '@/context/TasksContext';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { DragFeelProvider } from '@/components/ocean/DragFeel';

// UI voice: Figtree, a warm humanist sans that stays legible at small sizes.
// Moment voice: Montserrat, friendly and round (Headspace-like), reserved for
// scene names, greetings and rare "breath" moments (never labels or data).
const uiFont = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
  display: "swap",
});

const displayFont = Montserrat({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "OceanQuiet",
    template: "%s | OceanQuiet",
  },
  description:
    "OceanQuiet: um espaço gentil para organizar a rotina, cultivar foco e acompanhar o bem-estar.",
  applicationName: "OceanQuiet",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`dark ${uiFont.variable} ${displayFont.variable}`}>
      <body className="font-sans dark:bg-gray-900">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <SidebarProvider>
                <TasksProvider>
                  <DragFeelProvider>{children}</DragFeelProvider>
                </TasksProvider>
              </SidebarProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
