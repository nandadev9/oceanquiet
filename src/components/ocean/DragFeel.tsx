"use client";

/**
 * DragFeel: the "ASMR" layer for dragging task cards.
 *
 * The app keeps native HTML5 drag and drop for the logic (columns, the day
 * timeline and the category lists all keep their own onDrop handlers). This
 * layer only replaces how it FEELS:
 *
 * - the browser's translucent drag image is hidden;
 * - a real copy of the card lifts (scale, shadow), follows the pointer through
 *   a spring and leans slightly with the horizontal speed;
 * - on drop it glides into the card's new home and settles, or sinks softly
 *   into the spot where it was dropped (the timeline);
 * - on cancel it floats back to where it came from.
 *
 * Under prefers-reduced-motion none of this runs: native drag is used as is.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { duration, ease } from "@/lib/ocean/motion";
import { playUiSound } from "@/lib/ocean/ui-sound";

type Phase = "idle" | "dragging" | "landing" | "returning";

type DragState = {
  taskId: string;
  html: string;
  width: number;
  height: number;
  phase: Phase;
};

type DragFeelValue = {
  /** Call from a card's onDragStart. Returns false when the feel layer is off. */
  begin: (taskId: string, source: HTMLElement, e: React.DragEvent) => boolean;
  /** Task currently picked up (its card at the origin shows as a soft slot). */
  draggingId: string | null;
  /** Task whose ghost is gliding into place (the real card waits, invisible). */
  landingId: string | null;
};

const DragFeelContext = createContext<DragFeelValue>({
  begin: () => false,
  draggingId: null,
  landingId: null,
});

export function useDragFeel() {
  return useContext(DragFeelContext);
}

// A 1x1 transparent image hides the browser's own drag preview.
let emptyImage: HTMLImageElement | null = null;
function getEmptyImage() {
  if (typeof window === "undefined") return null;
  if (!emptyImage) {
    emptyImage = new Image();
    emptyImage.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  }
  return emptyImage;
}

const FOLLOW = { stiffness: 900, damping: 60, mass: 0.6 };
const SETTLE = { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.9 };

export function DragFeelProvider({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const [state, setState] = useState<DragState | null>(null);
  const [mounted, setMounted] = useState(false);
  const stateRef = useRef<DragState | null>(null);
  stateRef.current = state;

  const grab = useRef({ dx: 0, dy: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const lastPoint = useRef({ x: 0, y: 0 });

  // Raw pointer target, smoothed by a spring so the card trails the hand like
  // something with a little weight in water.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const x = useSpring(tx, FOLLOW);
  const y = useSpring(ty, FOLLOW);
  const vx = useVelocity(x);
  const rotate = useTransform(vx, [-1600, 0, 1600], [-5, 0, 5], { clamp: true });
  const scale = useMotionValue(1);
  const lift = useMotionValue(0); // 0 resting, 1 lifted: drives the shadow
  const opacity = useMotionValue(1);
  const shadow = useTransform(
    lift,
    [0, 1],
    [
      "0 1px 2px rgba(0,0,0,0.0), 0 0px 0px rgba(0,0,0,0)",
      "0 2px 6px rgba(0,0,0,0.25), 0 26px 48px -18px rgba(0,0,0,0.7)",
    ],
  );

  useEffect(() => setMounted(true), []);

  const finish = useCallback(() => {
    setState(null);
  }, []);

  const begin = useCallback<DragFeelValue["begin"]>(
    (taskId, source, e) => {
      if (reduce) return false;
      const img = getEmptyImage();
      if (img) e.dataTransfer.setDragImage(img, 0, 0);

      const rect = source.getBoundingClientRect();
      grab.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
      origin.current = { x: rect.left, y: rect.top };
      lastPoint.current = { x: e.clientX, y: e.clientY };

      tx.jump(rect.left);
      ty.jump(rect.top);
      x.jump(rect.left);
      y.jump(rect.top);
      scale.jump(1);
      lift.jump(0);
      opacity.jump(1);

      setState({
        taskId,
        html: source.outerHTML,
        width: rect.width,
        height: rect.height,
        phase: "dragging",
      });

      // Lift: a small, quick swell, like picking a card up off the table.
      animate(scale, 1.035, { type: "spring", stiffness: 520, damping: 26, mass: 0.7 });
      animate(lift, 1, { duration: duration.quick, ease: ease.out });
      playUiSound("pickup");
      return true;
    },
    [reduce, tx, ty, x, y, scale, lift, opacity],
  );

  // Follow the pointer while a feel-drag is active.
  useEffect(() => {
    if (!state || state.phase !== "dragging") return;

    const onOver = (e: DragEvent) => {
      if (e.clientX === 0 && e.clientY === 0) return;
      lastPoint.current = { x: e.clientX, y: e.clientY };
      tx.set(e.clientX - grab.current.dx);
      ty.set(e.clientY - grab.current.dy);
    };

    const onEnd = (e: DragEvent) => {
      const current = stateRef.current;
      if (!current) return;
      const dropped = e.dataTransfer?.dropEffect && e.dataTransfer.dropEffect !== "none";

      if (!dropped) {
        // Cancelled: float back home.
        setState({ ...current, phase: "returning" });
        tx.set(origin.current.x);
        ty.set(origin.current.y);
        animate(scale, 1, SETTLE);
        animate(lift, 0, { duration: duration.base, ease: ease.out });
        window.setTimeout(finish, 380);
        return;
      }

      setState({ ...current, phase: "landing" });
      playUiSound("drop");
      const point = lastPoint.current;

      // Wait two frames so React has rendered the card in its new home.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const target = findLanding(current.taskId, point);
          if (target) {
            const r = target.getBoundingClientRect();
            tx.set(r.left);
            ty.set(r.top);
            animate(scale, 1, SETTLE);
            animate(lift, 0, { duration: duration.calm, ease: ease.out });
            window.setTimeout(finish, 360);
          } else {
            // Dropped somewhere that is not a card list (the timeline):
            // sink softly into the spot.
            animate(scale, 0.86, { duration: duration.base, ease: ease.out });
            animate(opacity, 0, { duration: duration.base, ease: ease.out });
            animate(lift, 0, { duration: duration.base, ease: ease.out });
            window.setTimeout(finish, Math.round(duration.base * 1000) + 40);
          }
        }),
      );
    };

    document.addEventListener("dragover", onOver, true);
    document.addEventListener("dragend", onEnd, true);
    return () => {
      document.removeEventListener("dragover", onOver, true);
      document.removeEventListener("dragend", onEnd, true);
    };
  }, [state, tx, ty, scale, lift, opacity, finish]);

  const value = useMemo<DragFeelValue>(
    () => ({
      begin,
      draggingId: state && state.phase !== "landing" ? state.taskId : null,
      landingId: state && state.phase === "landing" ? state.taskId : null,
    }),
    [begin, state],
  );

  return (
    <DragFeelContext.Provider value={value}>
      {children}
      {mounted && state &&
        createPortal(
          <motion.div
            aria-hidden
            className="pointer-events-none fixed left-0 top-0 z-[100000] rounded-xl"
            style={{
              x,
              y,
              rotate,
              scale,
              opacity,
              width: state.width,
              height: state.height,
              boxShadow: shadow,
              transformOrigin: `${grab.current.dx}px ${grab.current.dy}px`,
            }}
          >
            <div
              className="oq-drag-ghost h-full w-full"
              // The ghost is a visual snapshot of the real card, so it looks
              // exactly like what the user picked up.
              dangerouslySetInnerHTML={{ __html: state.html }}
            />
          </motion.div>,
          document.body,
        )}
    </DragFeelContext.Provider>
  );
}

/**
 * Where should the ghost land? The real card for this task inside the drop
 * zone under the drop point. If the zone shows no card for it (the timeline
 * turns a task into a block), there is nothing to glide to.
 */
function findLanding(taskId: string, point: { x: number; y: number }): HTMLElement | null {
  const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-drop-zone]"));
  const zone = zones.find((z) => {
    const r = z.getBoundingClientRect();
    return point.x >= r.left && point.x <= r.right && point.y >= r.top && point.y <= r.bottom;
  });
  if (!zone) return null;
  return zone.querySelector<HTMLElement>(`[data-task-card="${CSS.escape(taskId)}"]`);
}
