"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { duration, ease } from "@/lib/ocean/motion";

/**
 * The completion control. Finishing a task is a small moment: a ripple leaves
 * the circle like a drop on water, the circle fills with the scene's light and
 * the check draws itself. Undoing is quiet and quick.
 */
export default function CompleteCheck({
  done,
  onToggle,
  label,
  size = 18,
}: {
  done: boolean;
  onToggle: () => void;
  label: string;
  size?: number;
}) {
  const reduce = useReducedMotion();
  const [ripple, setRipple] = useState(0);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (!done) setRipple((n) => n + 1);
        onToggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      aria-label={label}
      aria-pressed={done}
      className="group/check relative flex-shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      style={{ width: size, height: size }}
    >
      {/* the ripple: one ring per completion */}
      <AnimatePresence>
        {!reduce && ripple > 0 && done && (
          <motion.span
            key={ripple}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full border border-primary"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 2.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.calm * 1.4, ease: ease.out }}
          />
        )}
      </AnimatePresence>

      {/* the ring at rest */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-full border-[1.5px] border-muted-foreground/55 transition-[border-color,transform] duration-[var(--oq-dur-quick)] ease-[var(--oq-ease-out)] group-hover/check:border-primary group-active/check:scale-90"
      />

      {/* the filled state */}
      <motion.span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center rounded-full bg-primary text-primary-foreground"
        initial={false}
        animate={done ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
        transition={
          reduce
            ? { duration: 0 }
            : done
              ? { type: "spring", stiffness: 520, damping: 22, mass: 0.6 }
              : { duration: duration.quick, ease: ease.out }
        }
      >
        <svg viewBox="0 0 16 16" width={size * 0.62} height={size * 0.62} fill="none">
          <motion.path
            d="M3.5 8.4 6.6 11.3 12.6 4.9"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: done ? 1 : 0 }}
            transition={
              reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out, delay: done ? 0.06 : 0 }
            }
          />
        </svg>
      </motion.span>
    </button>
  );
}
