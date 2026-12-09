---
name: OceanQuiet (provisional name)
description: A focus app where every screen is a window onto a calm scene.
colors:
  scene-page: "#050b18"
  scene-surface: "#0c1b30"
  scene-surface-raised: "#132641"
  scene-border: "#24445f"
  scene-text: "#f6f1df"
  scene-muted: "#abc3d9"
  scene-accent: "#f4c866"
  scene-accent-strong: "#e18a42"
  scene-accent-soft: "#263b58"
  scene-accent-contrast: "#071426"
  destructive: "#e8735f"
typography:
  moment:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
  timer:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "5rem"
    fontWeight: 300
    lineHeight: 1
    letterSpacing: "-0.03em"
rounded:
  sm: "8px"
  md: "11px"
  lg: "14px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.scene-accent}"
    textColor: "{colors.scene-accent-contrast}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
  button-quiet:
    backgroundColor: "{colors.scene-surface-raised}"
    textColor: "{colors.scene-text}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
  task-card:
    backgroundColor: "{colors.scene-surface}"
    textColor: "{colors.scene-text}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
---

# Design System: OceanQuiet (provisional name)

## Overview

Every screen is a window onto a scene. The scene (a moonlit sea, an undersea lounge, a night train) fills the background and sets the whole palette; the interface is a thin, tinted layer of glass that sits inside it. The feeling is a quiet room at night with a view: low light, one warm lamp, the sea moving outside.

The scenes are the product's visual world, set by the brief and the theme contract in `public/focus/themes/FORMATO.md`. They are not decoration on a dashboard; they are the room the work happens in. Practical consequence: the interface takes all of its colour from the active scene and owns no fixed brand hue.

This is an app the user works in for hours (Operate). Ambition shows as calm, precision and a few rewarding moments, not as effects everywhere.

**The Window Rule.** If a screen could be screenshotted without the scene and still look finished, the interface is too heavy. Let the scene show through.

**The One Lamp Rule.** Each scene has exactly one warm accent. It marks the next action and the current selection, and nothing else.

## Colors

Colours are per scene. The frontmatter shows Oceano Quieto (the default scene); every other scene supplies the same roles from `src/lib/ocean/theme-appearance.ts`. ThemeProvider writes them as `--oq-*` CSS variables at runtime, and Tailwind exposes them as semantic tokens (`bg-background`, `bg-card`, `text-muted-foreground`, `bg-primary`, `border-border`, `ring-ring`).

### Primary

- **Scene accent** (`scene-accent`, `bg-primary`): the lamp. Primary buttons, the selected item, the running timer, focus rings. Text on it is `scene-accent-contrast` (`text-primary-foreground`), never white.
- **Scene accent strong** (`scene-accent-strong`, `text-highlight`): a deeper ember for hover and for the moment a task is completed.

### Neutral

- **Scene page** (`bg-background`): what shows where the art does not.
- **Scene surface** (`bg-card`, 78% opaque): glass panels and cards; the scene stays visible through it.
- **Scene surface raised** (`bg-secondary`, `bg-popover`): menus, popovers, a lifted card.
- **Scene text / muted** (`text-foreground`, `text-muted-foreground`): copy, tinted from the scene, never pure white or neutral grey.
- **Scene border** (`border-border`): hairlines, used sparingly.

### Named Rules

**The No Violet Rule.** No indigo, violet or purple in the interface. The template's indigo was removed; category colours are the only fixed hues, and they stay small (a dot, a chip).

**The No Red Guilt Rule.** Overdue or unfinished work is never painted red. Red (`destructive`) is only for destroying data.

## Typography

Two voices, Figtree (UI) and Montserrat (moments), loaded with `next/font` in `src/app/layout.tsx`.

- **UI voice, Figtree** (`font-sans`): every label, button, card title, number and paragraph. Warm, humanist, legible at 13px.
- **Moment voice, Montserrat** (`font-moment`): only scene names, the greeting on Início and the "breath" moments (a session finished, a day closed). Friendly and round, in the spirit of Headspace; large, semibold, rarely more than six words. Chosen by Fernanda over a serif, which read as "AI-made".

### Hierarchy

- **Moment** (Montserrat 600, 2.5rem, line-height 1.1, tracking -0.025em): scene name, greeting.
- **Title** (Figtree 600, 1.375rem): screen and panel titles.
- **Body** (Figtree 400, 0.9375rem, line-height 1.55): descriptions, assistant lines.
- **Label** (Figtree 500, 0.8125rem): chips, metadata, buttons.
- **Timer** (Figtree 300, 5rem, tabular figures): the focus countdown.

**The Moment Rule.** The moment voice never appears in a button, a label, a chip or a number. If it does, it stops being a moment.

## Layout

Fixed rem type, product density. A slim floating navigation rail on the left and a light header float over the scene; content panels float inside it with 16px to 24px gutters, so the scene frames them. On Foco the scene takes the full viewport and the interface shrinks to the timer, the current card and the scene picker.

## Elevation & Depth

Depth comes from glass, not from shadows stacked on cards: a panel is the scene surface at 78% opacity with `backdrop-filter: blur(12–18px)`. A card that is lifted (being dragged) gets a real shadow with offset and soft blur, tinted by the scene, plus a small scale-up; at rest, cards have no shadow.

## Shapes

Gently rounded (cards 14px, menus 11px, chips 8px); buttons and the timer controls are pills. No sharp corners, no blobs.

## Components

### Buttons

- **Primary**: pill, scene accent background, contrast text. One per screen area.
- **Quiet**: pill, raised surface, scene text. Everything else.
- Every button presses (scale 0.97, 120ms) and answers hover within 180ms.

### Cards / Containers

- **Task card**: glass surface, title in Figtree 500, category as a small dot plus name. At rest: flat. Picked up: lifts (scale 1.03, shadow, slight tilt toward the pointer), follows the pointer one to one. Dropped: settles with a soft spring while neighbours make room. Completed: the check draws itself, the card glows in the scene accent and leaves gently.
- Never a card inside a card.

### Navigation

Floating rail with icon buttons; the current page is marked with the scene accent behind its icon.

## Motion

Motion tokens live in `globals.css` (`--oq-ease-*`, `--oq-dur-*`) and `src/lib/ocean/motion.ts` (Motion springs).

- **press 120ms / quick 180ms**: answers to the pointer.
- **base 260ms**: state changes (open, swap, settle).
- **calm 480ms**: rewarding moments (complete, finish).
- **scene 1200ms**: the world itself (scene crossfade, ambient drift).
- Ease-out (`0.23, 1, 0.32, 1`) for anything the user triggers; springs for anything the hand moves.
- Under `prefers-reduced-motion`, scenes rest and cards move without lift, tilt or bounce.

## Do's and Don'ts

### Do:

- **Do** take every colour from the active scene's tokens (`bg-card`, `text-muted-foreground`, `bg-primary`).
- **Do** keep the scene visible on every screen.
- **Do** give each card gesture (pick up, drop, complete) its own small motion and, in stage 3, its own sound.
- **Do** theme selection, caret, scrollbars and focus rings from the scene.

### Don't:

- **Don't** use indigo, violet, purple or Tailwind's default grey as a fixed colour.
- **Don't** put white text on the scene accent.
- **Don't** stack cards inside cards or add shadows to cards at rest.
- **Don't** add eyebrow labels in small caps above headings.
- **Don't** animate on page load or on keyboard shortcuts.
