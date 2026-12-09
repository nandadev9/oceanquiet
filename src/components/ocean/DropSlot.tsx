"use client";

import { motion, useReducedMotion } from "motion/react";
import { duration, ease, spring } from "@/lib/ocean/motion";

/**
 * The space a list opens for a card that is being carried toward it: it grows
 * in like a wave pulling back from the sand, glows faintly in the scene's light
 * and closes again if the card goes elsewhere.
 */
export default function DropSlot({ height = 72, className = "" }: { height?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      layout={reduce ? false : "position"}
      initial={reduce ? false : { height: 0, opacity: 0 }}
      animate={{ height, opacity: 1 }}
      exit={reduce ? undefined : { height: 0, opacity: 0, transition: { duration: duration.quick, ease: ease.out } }}
      transition={reduce ? { duration: 0 } : { height: spring.layout, opacity: { duration: duration.base, ease: ease.out } }}
      className={`relative overflow-hidden rounded-xl ${className}`}
    >
      <div className="oq-drop-slot absolute inset-0 rounded-xl border border-dashed border-primary/45" />
    </motion.div>
  );
}
