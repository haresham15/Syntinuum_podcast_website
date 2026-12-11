# Syntinuum site: design governance (v5 "Bio-Electric Broadcast")

Read this before touching any component. `npm run validate` (run by `prebuild`) enforces the
mechanical bans through `scripts/unslop-check.mjs`; the rest is on review.

Tokens: `app/styles/tokens.css` (OKLCH, primitive → semantic → component). Use semantic or
component tokens in components (`--surface`, `--text`, `--structure`, `--life`, `--catalyst`,
`--cta-bg`), never raw hex. The default Tailwind palette is switched off (`--color-*: initial`).

## Colour

- Canvas is `abyss` #030712 / `carbon` #081020. Never flat #000, `bg-black` or `zinc-950`.
- Blue (`syn-blue` #0066FF fills/beams, `cobalt` #2989FF text) is structure, about 20%.
  #0066FF is 4.2:1 on abyss: never use it for text.
- Green (`syn-green` #00F08C) is living energy: status pulses, waveform peaks, live/new badges, about 12%.
- Vermilion (#FF3B1D) is the catalyst, about 5%: play buttons, playheads, episode index stamps, primary CTAs.
  Text on vermilion is abyss ink (5.6:1). White on vermilion fails (3.6:1).
- Separation law: green and blue may blend with each other (light, shaders, DNA energy).
  Vermilion is always solid, sharp and never inside a gradient or blur.
- Banned anywhere: purple, indigo, violet, fuchsia, pink, including gradient stops.

## Type

- Display: Syne 800, tracking -0.04em, line-height 0.88 (`font-display`, `text-hero`, `text-display-1/2`).
- Structure and body: Space Grotesk (`font-sans`, `text-card-title`).
- Accent: Instrument Serif italic, one word per headline at most (`font-serif-accent italic`).
- Telemetry: JetBrains Mono with tabular figures (`telemetry` utility) for every counter, timecode and episode code.

## Surfaces: every container is one of three

- `surface-chassis`: hardware panel. 2px corners, cobalt hairline, registration brackets, carbon weave.
- `surface-glass-hud`: liquid glass. **Only** the floating nav, the sticky audio deck and the active carousel overlay.
- `surface-poster`: full-bleed artwork with a hard scrim, no inner padding box.

## Hard bans (PR rejection)

- No uniform bento or 3-column card grids. Seasons are horizontal `KineticCarousel`s; about/history/host use
  asymmetric splits (7/5 or 8/4).
- No pill badges. At most one squared metadata tag per card (`chamfer` or `rounded-[2px]`).
  `rounded-full` is for true circles only (play glyph, pulse dot, equalizer).
- No card soup (`rounded-2xl border-white/10 bg-white/5 p-6 hover:scale-105`).
- No centered eyebrow + title + paragraph stacks. Headlines align left, telemetry aligns right
  (`BroadcastSectionHeader`: `justify-between items-end border-b`).
- No blocking loaders. No TBA or placeholder episodes.
- One WebGL context per page (the hero). Everything else is DOM, CSS 3D or SVG.
- Every animation respects `prefers-reduced-motion`; everything is readable without JS.

## Facts

Episode facts come from `lib/episodes.ts`; metrics from `lib/content/metrics.ts`; protocol copy from
`lib/content/origin.ts`. Never hard-code a number or claim in a component. There is no live stream:
never label anything "live".
