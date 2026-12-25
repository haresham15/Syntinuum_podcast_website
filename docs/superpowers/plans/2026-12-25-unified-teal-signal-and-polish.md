# Unified Teal Signal & Darkroom Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the separate Syntinuum blue (`#0066FF` / `#2989FF`) and green (`#00F08C` / `#10E58B`) accent families with a single, mathematically calibrated **unified bio-teal / seafoam-cyan** signal ramp across CSS tokens, 3D WebGL shaders, SVG posters, episode cards, waveforms, OG cards, and docs—plus remove `.hero-glow` soft radial blobs and add optional per-episode `accentHex` hairline signals.

**Architecture:** All styling flows from a three-tier OKLCH token sheet (`app/styles/tokens.css`: primitive → semantic → component). By introducing unified teal primitives (`--color-signal-deep`, `--color-signal-mid`, `--color-signal`, `--color-signal-bright`, `--color-signal-core`) and mapping the existing semantic tokens (`--structure`, `--structure-fill`, `--life`) onto them, every component updates harmoniously without breaking layout structure or `unslop-check.mjs` invariants. Hardcoded shader hexes and SVG/Canvas references update to match the exact same ramp.

**Tech Stack:** Next.js 16.5.3 (Turbopack), React 19, Tailwind CSS v4 (`@theme`), Three.js 0.187 / React Three Fiber 9.8, GSAP 3.15, Playwright QA, `node --experimental-strip-types --test`.

**Spec:** User request (2026-12-25): *"Mix the blue and green and replace but update styling accordingly. Write a implementation plan, Git push the changes but keep vercel untouched."* Builds on `main` (`0b29e3f`) and `CLAUDE.md` v5 governance.

---

## Color Calibration (Verified In-Gamut sRGB & WCAG AA/AAA)

Mixing Blue (`oklch(56.35% 0.2408 260.82)` / `#0066FF`) and Green (`oklch(83.90% 0.2070 155.11)` / `#00F08C`) in perceptual OKLCH space produces a cohesive oceanic-teal → seafoam-cyan ramp:

| Token | OKLCH | sRGB Hex | Gamut | Contrast vs `abyss` (`#030712`) | Contrast vs `carbon` (`#081020`) | Role |
|---|---|---|---|---|---|---|
| `--color-signal-deep` | `oklch(56.0% 0.095 206)` | `#058490` | In-gamut | **4.52:1** (AA) | 4.26:1 (non-text/borders) | Structural fills, borders, deep shader base |
| `--color-signal-mid` | `oklch(68.0% 0.112 199)` | `#04B2BC` | In-gamut | **~7.4:1** (AAA) | **~7.0:1** (AA) | Primary gradient anchor, beam base, active fill |
| `--color-signal` | `oklch(76.0% 0.130 193)` | `#02CAC8` | In-gamut | **9.86:1** (AAA) | **9.31:1** (AAA) | Text-safe structural accent, rules, brackets |
| `--color-signal-bright` | `oklch(84.0% 0.145 186)` | `#17E8D9` | In-gamut | **13.02:1** (AAA) | **12.29:1** (AAA) | Living peaks, italic serif accent, active tags |
| `--color-signal-core` | `oklch(90.0% 0.110 184)` | `#80F6E6` | In-gamut | **15.57:1** (AAA) | **14.70:1** (AAA) | 3D filament hot core & specular edge only |

Unchanged anchor tokens:
- Canvas: `--color-abyss` (`#030712`), `--color-carbon` (`#081020`), `--color-chassis` (`#060D1C`).
- Ink: `--color-ink` (`#F3F7FF`), `--color-steel` (`#8A9BB8`, 7.1:1 on abyss).
- Catalyst: `--color-vermilion` (`#FF3B1D`, solid/sharp/unblended, abyss ink `#030712` text at 5.6:1).

## Global Constraints

- One WebGL context per page (hero `HelixCanvas` only). No second `<Canvas>`.
- Vermilion (`#FF3B1D`) remains solid, sharp, never inside a gradient or blur, always paired with abyss ink text.
- Zero purple/indigo/violet/fuchsia/pink hues (hues `255–345°` banned by `unslop-check.mjs` and `scripts/audit/unslop-audit.js`). All new signal hues (`184–206°`) sit safely outside that band.
- Keep `rounded-[2px]` / `chamfer` geometry; `rounded-full` for true circles only.
- Respect `prefers-reduced-motion` on all transitions/shaders/scroll scrubs.
- Do **not** trigger a Vercel deployment on git push until the ignore rule or dashboard pause is configured (see Task 7).

## Review Focus

1. **Legacy primitive removal without missed utilities:** Any Tailwind utility like `from-syn-green to-syn-blue` (`Navbar.tsx`) or `var(--color-syn-blue)` must be updated before deleting old `@theme` primitives so no rule silently resolves to transparent.
2. **Darkroom contrast after removing `.hero-glow`:** Dropping radial CSS blobs must keep `SYNTINUUM`, `endless evolutions`, hero body copy, and the glass valve silhouette crisp and readable at both `1440×900` and `390×844`.
3. **GLSL ES safety:** Every `pow()` base in `HelixCanvas.tsx` stays clamped `max(..., 1e-4)` or uses `x * x` when migrating shader uniforms from `uBlue`/`uGreen` to `uSignalDeep`/`uSignal`/`uSignalBright`.
4. **Episode `accentHex` banned-hue filter:** Several episodes in `lib/content/episodes.ts` have muted purple/slate `accentHex` values (`#565D84`, `#726076`, `#655676`). Any helper applying `accentHex` must validate hue outside `255–345°` and fall back to `var(--structure)` (`#02CAC8`) so `unslop-audit.js` stays green.
5. **Vercel push safety:** Neither connected Vercel project (`syntinuumpodcast`, `syntinuum-podcast-website`) has a `vercel.json` ignore rule yet; pushing `main` before installing an ignore guard would immediately trigger Production builds on both.

---

### Task 1: Replace Token System & Governance Docs

**Files:**
- Modify: `app/styles/tokens.css`
- Modify: `app/globals.css`
- Modify: `CLAUDE.md`
- Modify: `app/design/page.tsx`

**Interfaces:**
- Produces CSS primitives: `--color-signal-deep`, `--color-signal-mid`, `--color-signal`, `--color-signal-bright`, `--color-signal-core` (and removes `--color-syn-blue`, `--color-cobalt`, `--color-syn-green`, `--color-bio`).
- Preserves semantic tokens: `--structure` (`var(--color-signal)`), `--structure-fill` (`var(--color-signal-deep)`), `--life` (`var(--color-signal-bright)`), `--chassis-border`, `--chassis-bracket`.

- [ ] **Step 1: Update `@theme` primitives and surface utilities in `app/styles/tokens.css`**
  - Replace blue/green primitives with the 5 in-gamut teal tokens from the table above.
  - Update `--chassis-border` (`oklch(76.0% 0.130 193 / 0.28)`), `--chassis-bracket` (`oklch(76.0% 0.130 193 / 0.78)`).
  - Update `surface-glass-hud` inner specular edge hints to teal (`oklch(84.0% 0.145 186 / 0.28)` and `oklch(56.0% 0.095 206 / 0.40)`).
  - Update `perimeter-beam` conic-gradient to sweep `signal-deep → signal-bright → signal-mid → transparent → signal-deep`.
  - Update `cover-duotone::before` wash from `--color-syn-blue` to `--color-signal-deep` (`opacity: 0.78`).
- [ ] **Step 2: Clean `app/globals.css` (drop `.hero-glow` blob, update pulse dot)**
  - Remove the dual-radial `.hero-glow` background wash so the Obsidian/Abyss stage stays flat and darkroom-clean.
  - Update `::selection` to `background: var(--color-signal-bright); color: var(--color-abyss);`.
  - Update `@keyframes pulse-dot` shadow from hue `155.11` to `186` (`oklch(84.0% 0.145 186 / 0.5)`).
- [ ] **Step 3: Update `CLAUDE.md` colour governance and `app/design/page.tsx` swatch specimen table**
  - Reflect the unified Bio-Teal Signal system (`signal-deep` / `signal-mid` / `signal` / `signal-bright` / `signal-core`) + Abyss/Carbon canvas + solid Vermilion catalyst.
- [ ] **Step 4: Run `npm run validate`**
  - Expected: `content ok: 20 episodes`, `unslop ok: 71 files`.

---

### Task 2: Update 3D Hero Broadcast Valve & Fallback Poster

**Files:**
- Modify: `components/hero/HelixCanvas.tsx`
- Modify: `components/hero/HelixPoster.tsx`
- Modify: `components/hero/HeroSculpture.tsx`
- Modify: `components/acts/Act1Hero.tsx`

**Interfaces:**
- Consumes: `heroSignal`, `audioStore`, `getEnvelope`.
- Keeps single WebGL context, `WEBGL_3D` / `VECTOR_REF` / `PULSE_TX` labels, full GPU resource disposal, `pow()` safety clamps, and `webglcontextlost`/`webglcontextrestored` handling.

- [ ] **Step 1: Re-grade `HelixCanvas.tsx` shader palette & studio lightformers to unified teal**
  - Replace `GREEN` / `BLUE` / `COBALT` constants with `SIGNAL_DEEP = "#058490"`, `SIGNAL = "#02CAC8"`, `SIGNAL_BRIGHT = "#17E8D9"`, `SIGNAL_CORE = "#80F6E6"`.
  - Update `FILAMENT_FRAG`, `GLASS_FRAG`, `SPINE_FRAG`, `MOTE_FRAG`, `HALO_FRAG` uniforms (`uSignalDeep`, `uSignal`, `uSignalBright`, `uSignalCore`) so the filament reads as a cohesive deep-teal → electric-aqua → seafoam-white incandescent core.
  - Replace the two side `Lightformer` strips with a dark-studio asymmetric teal/cool-white key + rim rig (`#02CAC8` key, `#17E8D9` rim, `#F3F7FF` overhead hairline ring).
  - Replace point lights with matching `#17E8D9` core + `#058490` lower bounce.
  - Update `rungs`, `nodes`, `crownRing`, and `telRing` colors to match the teal ramp.
- [ ] **Step 2: Update `HelixPoster.tsx` SVG gradients and strokes**
  - Replace all `var(--color-syn-blue)` / `var(--color-syn-green)` / `var(--color-cobalt)` references with `--color-signal-deep`, `--color-signal`, `--color-signal-bright`, `--color-signal-core`.
- [ ] **Step 3: Remove soft backdrop radial glow in `HeroSculpture.tsx` and unused `<div className="hero-glow">` in `Act1Hero.tsx`**
  - Keep the crisp hairline registration brackets (`OPTIC_VALVE // 01`, `WEBGL_3D`, `CLICK TO PULSE`, `360° BOROSILICATE`).
  - Let the pulse state brighten the corner bracket border color (`border-(--life)`) instead of a diffuse circular blob.

---

### Task 3: Migrate Remaining UI Components & OG Card

**Files:**
- Modify: `components/layout/Navbar.tsx`
- Modify: `components/player/WaveformScrubber.tsx`
- Modify: `components/v5/EpisodeCard.tsx`
- Modify: `components/v5/ArchiveViews.tsx`
- Modify: `components/acts/Act3Manifesto.tsx`
- Modify: `components/acts/Act6Host.tsx`
- Modify: `components/acts/Act7Curtain.tsx`
- Modify: `app/api/og/route.tsx`

- [ ] **Step 1: `Navbar.tsx`** — Change scroll-progress hairline gradient `from-syn-green to-syn-blue` → `from-signal-bright to-signal-deep`.
- [ ] **Step 2: `WaveformScrubber.tsx`** — Read `--color-signal-bright` / `--color-signal-deep` / `--color-vermilion` / `--text-muted` with matching fallbacks `#17e8d9` / `#058490` / `#ff3b1d` / `#8a9bb8`.
- [ ] **Step 3: `EpisodeCard.tsx`** — Update `MiniWaveform` gradient fills from `syn-green` + `cobalt` to `signal-bright` → `signal-mid` → `text-muted`.
- [ ] **Step 4: `ArchiveViews.tsx`** — Replace split green/blue ambient hover washes with one restrained monochrome teal directional rim tint (`color-mix(in oklch, var(--color-signal-deep) 14%, transparent)`).
- [ ] **Step 5: `Act3Manifesto.tsx` (`EraBulb`)** — Replace `var(--color-cobalt)` / `var(--color-syn-blue)` / `var(--color-syn-green)` with unified teal tokens.
- [ ] **Step 6: `Act6Host.tsx`** — Replace dual-rim blue/green portrait screen overlays with a single refined editorial teal rim key (`--color-signal-deep` left, subtle `--color-signal-bright` edge highlight right).
- [ ] **Step 7: `Act7Curtain.tsx`** — Update pointer-tracked wordmark spotlight gradient from `syn-green` + `syn-blue` to `signal-core` → `signal` → `signal-deep` → `ink`.
- [ ] **Step 8: `app/api/og/route.tsx`** — Replace `#0066FF` / `#2989FF` / `#00F08C` literals with `#058490` / `#02CAC8` / `#17E8D9` (keeping `#030712` abyss canvas, solid `#FF3B1D` vermilion index badge with `#030712` ink).
- [ ] **Step 9: Grep verification**
  - Run `Select-String` across `app/`, `components/`, `scripts/` confirming **zero** leftover references to `syn-blue`, `syn-green`, `--color-cobalt`, `--color-bio`, `#0066ff`, `#00f08c`, `#2989ff`, `#10e58b`.

---

### Task 4: Optional Safe Per-Episode `accentHex` Signal Helper (TDD)

**Files:**
- Create: `lib/episode-accent.ts`
- Test: `lib/episode-accent.test.mjs`
- Modify: `app/episodes/[slug]/page.tsx`
- Modify: `components/player/PlayerDeck.tsx`

**Interfaces:**
- Produces: `safeEpisodeAccent(hex?: string): string | null` — parses `#RRGGBB`, computes HSL hue, returns `hex` only if valid and hue is strictly outside the banned `255–345°` band (otherwise returns `null`, letting CSS fall back to `var(--structure)`).

- [ ] **Step 1: Write failing unit tests in `lib/episode-accent.test.mjs`**
  - Asserts valid non-banned accents (`#5A96A7`, `#C28161`, `#3F7592`, `#7E837A`) pass through.
  - Asserts purple/indigo/magenta/violet accents (`#565D84`, `#726076`, `#655676`, `#BD00FF`) return `null`.
  - Asserts malformed/missing inputs return `null`.
- [ ] **Step 2: Run test to verify FAIL** (`node --experimental-strip-types --test lib/episode-accent.test.mjs`).
- [ ] **Step 3: Implement `safeEpisodeAccent` in `lib/episode-accent.ts`**.
- [ ] **Step 4: Run test to verify PASS**.
- [ ] **Step 5: Wire restrained hairline signal into `/episodes/[slug]/page.tsx` header top rule and `PlayerDeck.tsx` desktop edge hairline** using `style={{ "--ep-accent": safeEpisodeAccent(episode.accentHex) ?? "var(--structure)" }}`.

---

### Task 5: Full Verification & Visual QA Gate

- [ ] **Step 1:** Run `npm run validate && npm run typecheck && npm test && npm run lint && npm run build`.
  - Expected: `validate` OK, `typecheck` 0 errors, tests all green (167+ plus new accent tests), `lint` 0 errors / 0 warnings, `next build` 32/32 static pages.
- [ ] **Step 2:** Start `npx next start -p 3001`, run `scripts/audit/unslop-audit.js` on `/`, verify `failures: []`, `0` console/CSP errors, `overflow: false` at `1440×900` and `390×844`.
- [ ] **Step 3:** Capture and visually inspect screenshots: Hero WebGL (`1440×900`), Hero Mobile (`390×844`), Season 03 Cartridge Cards, Host Dossier, `/episodes/s3-e4`, `/api/og` card, and `/design` token sheet.

---

### Task 6: Draft Copy Sign-Off (Requires User Input Before Editing)

- [ ] Review and approve or edit:
  - `lib/content/origin.ts` (`HOST_MANIFESTO`, `ERAS` lines)
  - `lib/content/platforms.ts` (`X_HANDLE` / `X_URL` currently `@AdaptPodcastCo`)
- Do not invent facts or rewrite personal host statements without explicit approval.

---

### Task 7: Safe Git Push Without Touching Vercel Deploys

Because **both** `syntinuumpodcast` and `syntinuum-podcast-website` are linked to GitHub (`haresham15/Syntinuum_podcast_website`) and currently have **no `vercel.json` ignore rule**, a normal `git push` triggers automatic Vercel builds immediately.

- [ ] **Step 1 (Recommended — repo-level guard):** Add `vercel.json` with:
  ```json
  {
    "ignoreCommand": "bash -c 'echo \"$VERCEL_GIT_COMMIT_MESSAGE\" | grep -qiF \"[skip deploy]\" && exit 0 || exit 1'"
  }
  ```
- [ ] **Step 2:** Commit with `[skip deploy]` in the commit message (e.g., `chore: add vercel skip-deploy guard [skip deploy]`). Note: Vercel will still log a *Canceled/Skipped* webhook event unless Git auto-deploys are paused in Vercel Project Settings → Git.
- [ ] **Step 3:** Push to a non-production branch (`git push origin v5-bio-electric`) or `main` only after confirming the user accepts a Skipped/Canceled webhook event (or pauses Git integration in Vercel Dashboard first for 100% zero webhook activity).
