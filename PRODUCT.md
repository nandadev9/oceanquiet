# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who work from home in tech (developers, analysts and neighbouring roles), many of them with ADHD or other difficulty holding focus. They keep the app open through the workday, beside their real work, and come back to it to decide what is next, to start a focus block, or simply to calm down. Many of them regulate by watching the sea or by driving; a still, moving scene helps them settle.

They care about how their tools look. A focus app they find beautiful is one they keep open, and one they want to show (screenshots, Instagram, setups).

## Product Purpose

Help people with trouble focusing do the few things that matter today, without the anxiety of seeing everything at once. Success is a user who opens the app, sees only what they prioritized, starts a focus block inside a calm scene, and finishes the day having moved their priorities, not their backlog.

## Positioning

The backlog lives in a different place from the priorities. Tasks (the capture-everything backlog) is a separate screen; Routine and Focus show only what the user pulled into "today" and "this week". Seeing less is the feature: it narrows attention to what was chosen and lowers the anxiety a long list creates.

Around that mechanism, every screen is a window onto a scene (a moonlit sea, an undersea lounge, a night train), with its own sound. The scene is the reason to stay; the separation is the reason it works.

## Operating Context

- A long workday at home, on a desktop or laptop, often with the app in a second window or a second monitor.
- Rituals: capture ideas into Tasks, pull a few into "Foco da semana" and "Foco de hoje", lay them on the day's timeline in Rotina, run timed focus blocks in Foco with the scene and its ambient sound, write in the Journal (Jornada), and look back in Insights.
- Moving cards between lists and completing them is the most repeated physical gesture in the product; it is meant to feel satisfying, close to ASMR.

## Capabilities and Constraints

- Next.js 16 + React 19 + Tailwind v4 web app; data is stored locally in the browser (localStorage); sign-in is local.
- Screens: Início, Rotina, Tarefas, Foco, Calendário, Jornada, Insights, Lixeira (30-day trash), Ajuda, Perfil. Languages: pt-BR (primary), en, es.
- Themes are scenes, each with an id under `public/focus/themes/<id>/`, a palette in `src/lib/ocean/theme-appearance.ts`, optional loop video and ambient audio; the contract is in `public/focus/themes/FORMATO.md`.
- Undecided: the product name. "OceanQuiet" is the name of one scene and is provisional.

## Brand Commitments

- Ten scenes, by id: oceano-quieto, monte-fuji, dirigindo-no-rio, aurora-boreal, varanda-na-savana, nao-me-deixe-sozinho, ultimo-trem-para-casa, debaixo-do-mundo, farol-no-fim-do-mundo, orbita-silenciosa.
- The app must be "aesthetic": calm, atmospheric, worth sharing. Animations simple but open to imagination; focus-frequency sound.
- Copy is gentle and short, and never shames the user for what is left undone.

## Evidence on Hand

- Scene art exists for Oceano Quieto (`public/focus/themes/oceano-quieto/ocean-quiet_theme.png`) and Debaixo do Mundo (`public/focus/themes/debaixo-do-mundo/debaixo-do-mundo_theme.png`). The other eight scenes have no art yet; do not present placeholders as finished art.
- No testimonials, user counts or press exist. Do not invent them.

## Product Principles

1. Show less. Each screen shows only what the user chose for that moment; the backlog stays out of sight until asked for.
2. The scene is the room. Interface sits inside the scene, never on top of it like a dashboard.
3. Every gesture answers. Picking up, dropping and completing a card each give a small, pleasant response in motion and sound.
4. Calm over clever. Motion and sound soothe; nothing blinks, nags or competes with the task.
5. Never punish. Unfinished work is moved or rescheduled, not flagged in red.

## Accessibility & Inclusion

- Designed for people with ADHD: low visual noise, one obvious next action per screen, no autoplaying distractions beyond the chosen scene.
- Respect `prefers-reduced-motion` everywhere (scenes rest, cards move without flourish) and offer mute for every sound.
- Text contrast at least 4.5:1 over every scene, including light scenes.
