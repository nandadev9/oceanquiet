/**
 * Motion vocabulary for OceanQuiet. Mirrors the --oq-ease-* and --oq-dur-*
 * CSS variables in globals.css so CSS transitions and Motion animations feel
 * like the same hand. Durations are in seconds (Motion's unit).
 *
 * Rules of thumb:
 * - press/quick: direct feedback to a pointer or key. Never longer.
 * - base: something changes state on screen (open, swap, settle).
 * - calm: rare, rewarding moments (completing a task, finishing a session).
 * - scene: the world itself (scene crossfades, ambient drifts).
 */
export const ease = {
  out: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  drift: [0.45, 0.05, 0.25, 1],
} as const;

export const duration = {
  press: 0.12,
  quick: 0.18,
  base: 0.26,
  calm: 0.48,
  scene: 1.2,
} as const;

/** Springs for things the hand moves. Soft enough to feel like water, never bouncy-cartoon. */
export const spring = {
  /** A card following the pointer, or settling where it was dropped. */
  settle: { type: "spring", stiffness: 380, damping: 32, mass: 0.9 },
  /** Lifting a card off its column. */
  lift: { type: "spring", stiffness: 520, damping: 30, mass: 0.7 },
  /** Layout shifts: neighbours making room. */
  layout: { type: "spring", stiffness: 300, damping: 34 },
} as const;
