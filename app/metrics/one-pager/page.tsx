import Link from "next/link";
import type { Metadata } from "next";
import { getAllEpisodes } from "@/lib/episodes";
import { metrics, rankings, hostLine, pitchPath, pitchDisplay } from "@/lib/content/metrics";
import { formatReleaseDate, indexLabel } from "@/lib/episode-format";
import { formatAsOf, latestAsOf, pressDescription, recentEpisodes, sourceNotes } from "@/lib/metrics";
import PrintButton from "@/components/metrics/PrintButton";

export const metadata: Metadata = {
    title: "Press One-Pager",
    description: "A printable one-page summary of Syntinuum's reach, rankings and recent episodes.",
    alternates: { canonical: "/metrics/one-pager" },
};

const PRINT_CSS = `
@media print {
  @page { margin: 12mm; }
  html, body { background: #fff !important; padding-bottom: 0 !important; }
  body::before, nav, .deck { display: none !important; }
  .no-print { display: none !important; }
  main { padding: 0 !important; min-height: 0 !important; }
  .sheet { max-width: none !important; zoom: 0.85; }
  .sheet * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet a { text-decoration: none; color: inherit; }
  .avoid-break { break-inside: avoid; }
}
`;

export default async function OnePagerPage() {
    const all = await getAllEpisodes();
    const episodes = recentEpisodes(all, 6);
    const notes = sourceNotes();

    return (
        <main data-polarity="light" className="min-h-screen bg-(--surface) px-4 pb-16 pt-28 text-(--text) sm:px-8">
            <style>{PRINT_CSS}</style>
            <div className="sheet page-container">
                <div className="no-print mb-10 flex flex-wrap items-center justify-between gap-4">
                    <Link href="/metrics" className="inline-flex min-h-11 items-center font-mono text-sm text-(--text-muted) outline-none hover:text-(--text) focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-ink">Back to impact</Link>
                    <PrintButton />
                </div>

                <header className="flex flex-wrap items-end justify-between gap-4 border-b border-(--text) pb-4">
                    <div>
                        <p className="font-mono text-xs uppercase tracking-widest text-amber-ink">Press one-pager</p>
                        <h1 className="mt-1 font-display text-5xl leading-none">Syntinuum</h1>
                    </div>
                    <p className="font-mono text-xs text-(--text-muted)">As of {formatAsOf(latestAsOf())}</p>
                </header>

                <section className="avoid-break mt-6">
                    <p className="text-body">{pressDescription(all)}</p>
                    <p className="mt-2 font-mono text-xs text-(--text-muted)">{hostLine}</p>
                </section>

                <section aria-label="Headline figures" className="avoid-break mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                    {metrics.map((m, i) => (
                        <div key={m.id} className="border-t border-(--hairline) pt-3">
                            <p className="font-display text-4xl leading-none tabular-nums">
                                {m.display}
                                <sup className="ml-0.5 font-mono text-xs print:text-[10px] text-amber-ink">{i + 1}</sup>
                            </p>
                            <p className="mt-1 text-sm leading-snug">{m.label}</p>
                            {m.detail && <p className="mt-1 font-mono text-xs print:text-[10px] leading-snug text-(--text-muted)">{m.detail}</p>}
                        </div>
                    ))}
                </section>

                <div className="mt-8 grid gap-8 sm:grid-cols-2">
                    <section aria-labelledby="op-rankings" className="avoid-break">
                        <h2 id="op-rankings" className="font-mono text-xs uppercase tracking-widest text-(--text-muted)">Rankings</h2>
                        <ul className="mt-3">
                            {rankings.map((r, i) => (
                                <li key={r.label} className="border-t border-(--hairline) py-2">
                                    <p className="font-display text-xl leading-tight">
                                        {r.label}
                                        <sup className="ml-0.5 font-mono text-xs print:text-[10px] text-amber-ink">{metrics.length + i + 1}</sup>
                                    </p>
                                    {r.detail && <p className="text-sm text-(--text-muted)">{r.detail}</p>}
                                    <p className="font-mono text-xs print:text-[10px] text-(--text-muted)">{r.source} · {formatAsOf(r.asOf)}</p>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section aria-labelledby="op-episodes" className="avoid-break">
                        <h2 id="op-episodes" className="font-mono text-xs uppercase tracking-widest text-(--text-muted)">Recent episodes</h2>
                        <ol className="mt-3">
                            {episodes.map((e) => (
                                <li key={e.slug} className="border-t border-(--hairline) py-2">
                                    <p className="font-mono text-xs print:text-[10px] text-(--text-muted)">{indexLabel(e.season, e.episodeNumber)} · {formatReleaseDate(e.releaseDate)}</p>
                                    <p className="text-sm leading-snug">
                                        <span className="font-semibold">{e.title}</span>
                                        {e.guests.length > 0 && <span className="text-(--text-muted)">{` with ${e.guests.map((g) => g.name).join(" & ")}`}</span>}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>

                <section aria-labelledby="op-sources" className="avoid-break mt-8 border-t border-(--hairline) pt-3">
                    <h2 id="op-sources" className="font-mono text-xs print:text-[10px] uppercase tracking-widest text-(--text-muted)">Sources</h2>
                    <ol className="mt-2 columns-1 gap-6 font-mono text-xs print:text-[10px] leading-snug text-(--text-muted) sm:columns-2">
                        {notes.map((s) => (
                            <li key={s.n} className="break-inside-avoid">{s.n}. {s.source}, {formatAsOf(s.asOf)}</li>
                        ))}
                    </ol>
                </section>

                <footer className="mt-6 border-t border-(--text) pt-3 text-sm">
                    Want to be a guest? <Link href={pitchPath} className="font-semibold underline underline-offset-4">{pitchDisplay}</Link>
                </footer>
            </div>
        </main>
    );
}
