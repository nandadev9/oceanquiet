"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Trash2 } from "lucide-react";
import { useI18n } from "@/context/LanguageContext";
import type { Locale } from "@/i18n/translations";
import { duration, ease } from "@/lib/ocean/motion";
import { playUiSound } from "@/lib/ocean/ui-sound";

const COPY: Record<Locale, { label: string; title: string }> = {
  "pt-BR": { label: "Mover para a lixeira", title: "Mover para a lixeira (fica lá por 30 dias)" },
  en: { label: "Move to trash", title: "Move to trash (kept for 30 days)" },
  es: { label: "Mover a la papelera", title: "Mover a la papelera (se guarda 30 días)" },
};

/**
 * The trash for a finished card. It only appears once the card is done, lit
 * so it reads as the natural next step. Nothing is deleted here: the card goes
 * to the trash, and only the trash can delete for good.
 */
export default function TrashAction({
  show,
  onTrash,
  size = 14,
  className = "",
}: {
  show: boolean;
  onTrash: () => void;
  size?: number;
  className?: string;
}) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.button
          key="trash"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playUiSound("trash");
            onTrash();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          draggable={false}
          aria-label={copy.label}
          title={copy.title}
          className={`flex flex-shrink-0 items-center justify-center rounded-md bg-primary/15 p-1 text-primary transition-colors duration-[var(--oq-dur-quick)] hover:bg-rose-500/15 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: reduce ? 1 : 0.6, transition: { duration: reduce ? 0 : duration.quick, ease: ease.out } }}
          transition={
            reduce
              ? { duration: 0 }
              : { opacity: { duration: duration.quick, ease: ease.out, delay: 0.18 }, scale: { type: "spring", stiffness: 520, damping: 24, mass: 0.6, delay: 0.18 } }
          }
        >
          <Trash2 size={size} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
