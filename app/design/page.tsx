import type { Metadata } from "next";
import BroadcastSectionHeader from "@/components/v5/BroadcastSectionHeader";
import KineticCarousel from "@/components/v5/KineticCarousel";
import EpisodeCard from "@/components/v5/EpisodeCard";
import PitchCard from "@/components/v5/PitchCard";
import { PreviewStatus } from "@/components/acts/HearPreviewButton";
import { getEpisodesBySeason } from "@/lib/episodes";

export const metadata: Metadata = { robots: { index: false } };

// Source hex for each primitive in app/styles/tokens.css (the tokens themselves are OKLCH).
const colors: { name: string; hex: string; role: string; fg: string }[] = [
  { name: "abyss", hex: "#030712", role: "canvas 62%", fg: "var(--color-ink)" },
  { name: "carbon", hex: "#081020", role: "raised canvas", fg: "var(--color-ink)" },
  { name: "chassis", hex: "#060D1C", role: "hardware surface", fg: "var(--color-ink)" },
  { name: "signal-deep", hex: "#058490", role: "signal fills / borders", fg: "var(--color-ink)" },
  { name: "signal-mid", hex: "#04B2BC", role: "signal gradient anchor", fg: "var(--color-abyss)" },
  { name: "signal", hex: "#02CAC8", role: "structure (text-safe)", fg: "var(--color-abyss)" },
  { name: "signal-bright", hex: "#17E8D9", role: "life / peaks", fg: "var(--color-abyss)" },
  { name: "signal-core", hex: "#80F6E6", role: "3D hot core", fg: "var(--color-abyss)" },
  { name: "vermilion", hex: "#FF3B1D", role: "catalyst 5%", fg: "var(--color-abyss)" },
  { name: "ink", hex: "#F3F7FF", role: "type", fg: "var(--color-abyss)" },
  { name: "steel", hex: "#8A9BB8", role: "muted type", fg: "var(--color-abyss)" },
];

const scale = [
  { cls: "text-hero font-display", label: "text-hero · Syne 800", sample: "SYNTINUUM" },
  { cls: "text-display-1 font-display", label: "text-display-1 · Syne 800", sample: "SEASON 03" },
  { cls: "text-display-2 font-display", label: "text-display-2 · Syne 800", sample: "ARCHIVE" },
  { cls: "text-card-title font-sans font-semibold", label: "text-card-title · Space Grotesk 600", sample: "Edthena: an AI coach for teachers" },
  { cls: "text-body-lg font-sans", label: "text-body-lg · Space Grotesk", sample: "Conversations with the people building new technology." },
  { cls: "text-body font-sans", label: "text-body · Space Grotesk", sample: "Recorded while the work is still in progress." },
  { cls: "text-caption telemetry", label: "text-caption · JetBrains Mono tabular", sample: "S03 // E04 · 00:50:56 · STATUS: ONLINE" },
];

export default function DesignPage() {
  const s3 = [...getEpisodesBySeason(3)].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  const s2 = [...getEpisodesBySeason(2)].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  return (
    <main className="font-sans">
      <section className="bg-(--surface) px-6 pb-24 pt-32 text-(--text) md:px-16">
        <div className="mx-auto max-w-6xl space-y-20">
          <header className="flex items-end justify-between border-b border-(--hairline) pb-6">
            <h1 className="font-display text-display-1">TOKENS</h1>
            <p className="telemetry text-caption text-(--text-muted)">v5.6 // BIO-TEAL · NOINDEX</p>
          </header>

          <div>
            <h2 className="mb-6 font-display text-display-2">COLOUR</h2>
            <div className="grid grid-cols-2 gap-px bg-(--hairline) md:grid-cols-5">
              {colors.map((c) => (
                <div
                  key={c.name}
                  className="flex h-32 flex-col justify-end p-3"
                  style={{ background: `var(--color-${c.name})`, color: c.fg }}
                >
                  <span className="text-body font-semibold">{c.name}</span>
                  <span className="telemetry text-caption">{c.hex} · {c.role}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-6 font-display text-display-2">TYPE</h2>
            <div className="space-y-8">
              {scale.map((s) => (
                <div key={s.label}>
                  <p className="telemetry mb-1 text-caption text-(--text-muted)">{s.label}</p>
                  <p className={s.cls}>{s.sample}</p>
                </div>
              ))}
              <p className="font-display text-display-2">
                INGESTED LIKE A <span className="font-serif-accent font-normal italic normal-case tracking-normal">film</span>
              </p>
            </div>
          </div>

          <div>
            <h2 className="mb-6 font-display text-display-2">SURFACES</h2>
            <div className="grid gap-6 md:grid-cols-12">
              <div className="surface-chassis p-6 md:col-span-5">
                <p className="telemetry text-caption text-(--structure)">.surface-chassis</p>
                <p className="mt-3 text-body text-(--text-muted)">Hardware panel: 2px corners, teal hairline, registration brackets, carbon weave.</p>
              </div>
              <div
                className="relative h-64 overflow-hidden bg-cover bg-center md:col-span-7"
                style={{ backgroundImage: "url(/media/s3/3.webp)" }}
              >
                <div className="surface-glass-hud absolute inset-x-6 bottom-6 p-5">
                  <p className="telemetry text-caption text-(--life)">.surface-glass-hud</p>
                  <p className="mt-2 text-body">Nav, audio deck and active carousel overlay only.</p>
                </div>
              </div>
              <div className="surface-poster cover-duotone aspect-[4/5] md:col-span-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/media/s2/3.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 z-[2] p-5">
                  <p className="telemetry text-caption text-(--text-muted)">.surface-poster + .cover-duotone (hover)</p>
                </div>
              </div>
              <div className="perimeter-beam surface-chassis relative grid place-items-center p-6 md:col-span-4">
                <p className="telemetry text-caption">.perimeter-beam</p>
              </div>
              <div className="flex flex-col items-start gap-4 md:col-span-4">
                <span className="inline-flex min-h-12 items-center gap-2 bg-(--cta-bg) px-6 font-semibold text-(--cta-ink)">▶ PLAY</span>
                <span className="inline-flex min-h-12 items-center border border-(--structure) px-6 font-semibold">EXPLORE SEASONS</span>
                <span className="chamfer telemetry bg-(--surface-raised) px-2 py-1 text-caption text-(--life)">AI &amp; DATA</span>
              </div>
            </div>
          </div>

          <BroadcastSectionHeader
            index="03"
            title="Season 03"
            accent="growing"
            telemetry={<>SECTION_HEADER // LEFT TITLE · RIGHT TELEMETRY<br />04 TRANSMISSIONS</>}
          />

          <div className="space-y-6">
            <h2 className="font-display text-display-2">GRAIN · HAIRLINE · TICKS</h2>
            <p className="text-body text-(--text-muted)">Grain is the fixed 3% overlay on the whole page.</p>
            <hr className="hairline" />
            <div className="ticks w-full" />
          </div>
        </div>
      </section>

      <section aria-label="Carousel specimens" className="space-y-24 pb-32">
        <KineticCarousel
          label="Season 3 (flagship specimen)"
          variant="flagship"
          heading={<p className="font-display text-display-2 uppercase">S03 <span className="text-(--text-muted)">{"// flagship"}</span></p>}
        >
          {s3.map((ep, i) => (
            <EpisodeCard key={ep.slug} episode={ep} priority={i === 0} preview />
          ))}
          <PitchCard next={`EP_${String(s3.length + 1).padStart(2, "0")}`} />
        </KineticCarousel>
        <KineticCarousel
          label="Season 2 (deck specimen)"
          heading={<p className="font-display text-display-2 uppercase">S02 <span className="text-(--text-muted)">{"// deck"}</span></p>}
        >
          {s2.map((ep) => (
            <EpisodeCard key={ep.slug} episode={ep} sizes="(min-width: 1024px) 340px, (min-width: 640px) 300px, 64vw" />
          ))}
        </KineticCarousel>
        <PreviewStatus />
      </section>
    </main>
  );
}
