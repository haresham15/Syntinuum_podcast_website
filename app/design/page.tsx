import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

const colors: { name: string; value: string; fg: string }[] = [
  { name: "obsidian", value: "#07080A", fg: "#F4F1EA" },
  { name: "obsidian-2", value: "#0E1014", fg: "#F4F1EA" },
  { name: "alabaster", value: "#F4F1EA", fg: "#121316" },
  { name: "alabaster-2", value: "#EAE6DC", fg: "#121316" },
  { name: "ink", value: "#121316", fg: "#F4F1EA" },
  { name: "mist", value: "#9CA1AB", fg: "#07080A" },
  { name: "graphite", value: "#55575E", fg: "#F4F1EA" },
  { name: "amber", value: "#E85D2A", fg: "#07080A" },
  { name: "amber-ink", value: "#B8431A", fg: "#F4F1EA" },
  { name: "cyan", value: "#38BDF8", fg: "#07080A" },
  { name: "cyan-ink", value: "#0369A1", fg: "#F4F1EA" },
  { name: "gold", value: "#D4AF37", fg: "#07080A" },
];

const scale = [
  { cls: "text-hero font-display", label: "text-hero" },
  { cls: "text-display-1 font-display", label: "text-display-1" },
  { cls: "text-display-2 font-display", label: "text-display-2" },
  { cls: "text-body-lg font-sans", label: "text-body-lg" },
  { cls: "text-body font-sans", label: "text-body" },
  { cls: "text-caption font-mono", label: "text-caption (mono)" },
];

function TypeScale() {
  return (
    <div className="space-y-6">
      {scale.map((s) => (
        <div key={s.label}>
          <p className="text-caption font-mono text-(--text-muted) mb-1">{s.label}</p>
          <p className={s.cls}>
            {s.label.includes("hero") || s.label.includes("display")
              ? "Endless evolutions"
              : "Conversations with the people building what comes next."}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function DesignPage() {
  return (
    <main className="font-sans">
      <section data-polarity="dark" className="polarity-transition bg-(--surface) text-(--text) px-6 pb-24 pt-32 md:px-16">
        <div className="mx-auto max-w-6xl space-y-16">
          <header>
            <h1 className="text-display-1 font-display">Design tokens</h1>
            <p className="text-body-lg text-(--text-muted) mt-4 max-w-prose">
              Dev reference for the v4 system. Not indexed.
            </p>
          </header>

          <div>
            <h2 className="text-display-2 font-display mb-6">Color</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {colors.map((c) => (
                <div
                  key={c.name}
                  className="h-28 p-3 flex flex-col justify-end border border-(--hairline)"
                  style={{ background: c.value, color: c.fg }}
                >
                  <span className="text-body font-sans">{c.name}</span>
                  <span className="text-caption font-mono">{c.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-display-2 font-display mb-6">Type, dark polarity</h2>
            <TypeScale />
          </div>

          <div>
            <h2 className="text-display-2 font-display mb-6">Glass over cover art</h2>
            <div
              className="relative h-72 overflow-hidden bg-cover bg-center"
              style={{ backgroundImage: "url(/media/s1/9.png)" }}
            >
              <div className="glass absolute inset-x-8 bottom-8 p-6">
                <p className="text-display-2 font-display">Now playing</p>
                <p className="text-body text-(--text-muted)">Translucent surface, 18px blur, specular rim.</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-display-2 font-display">Grain, hairline, ticks</h2>
            <p className="text-body text-(--text-muted)">
              Grain is the fixed 3% overlay on the whole page. Look at the flat obsidian areas.
            </p>
            <hr className="hairline" />
            <div className="ticks w-full" />
          </div>
        </div>
      </section>

      <section data-polarity="light" className="polarity-transition bg-(--surface) text-(--text) px-6 py-24 md:px-16">
        <div className="mx-auto max-w-6xl space-y-12">
          <h2 className="text-display-2 font-display">Type, light polarity</h2>
          <TypeScale />
          <p className="text-body">
            Accent text on alabaster uses <span className="text-amber-ink">amber-ink</span> and{" "}
            <span className="text-cyan-ink">cyan-ink</span>.
          </p>
          <hr className="hairline" />
          <div className="ticks w-full" />
          <div className="glass p-6">
            <p className="text-body">Glass in the light polarity.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
