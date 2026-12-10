import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Download } from "lucide-react";
import { getAllEpisodes } from "@/lib/episodes";
import { metrics, rankings, platformSplit, hostLine, pitchPath } from "@/lib/content/metrics";
import type { Metric } from "@/lib/content/metrics";
import { formatAsOf, guestOrganizations, latestAsOf, pressDescription, sourceNotes } from "@/lib/metrics";
import PlatformBars from "@/components/metrics/PlatformBars";

export const metadata: Metadata = {
    title: "Impact & Press Kit",
    description: "Where Syntinuum is heard and by how many people: verified reach, ratings, rankings and a press kit with a printable one-pager.",
    alternates: { canonical: "/metrics" },
};

// Asymmetric 12-column placement. Reach leads; the rest vary in span and type size.
const LAYOUT: Record<string, { span: string; num: string }> = {
    reach: { span: "lg:col-span-6 lg:row-span-2", num: "text-hero" },
    shortform: { span: "lg:col-span-6 lg:col-start-7", num: "text-display-1" },
    youtube: { span: "lg:col-span-6 lg:col-start-7", num: "text-display-1" },
    rating: { span: "lg:col-span-3", num: "text-display-2" },
    followers: { span: "lg:col-span-3", num: "text-display-2" },
    episodes: { span: "lg:col-span-3", num: "text-display-2" },
    countries: { span: "lg:col-span-3", num: "text-display-2" },
};

function MetricFigure({ m, n }: { m: Metric; n: number }) {
    const l = LAYOUT[m.id] ?? { span: "lg:col-span-4", num: "text-display-2" };
    return (
        <div className={`border-t border-(--hairline) pt-6 ${l.span}`}>
            <p className={`font-display tabular-nums text-(--text) ${l.num}`}>
                {m.display}
                <sup className="ml-1 align-super font-mono text-xs tracking-normal">
                    <a href={`#src-${n}`} aria-label={`Source ${n}`} className="inline-flex min-h-11 min-w-11 items-center justify-start -my-[15px] -mr-[30px] text-amber outline-none hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber">{n}</a>
                </sup>
            </p>
            <p className="mt-3 text-body-lg">{m.label}</p>
            {m.detail && <p className="mt-2 font-mono text-sm text-(--text-muted)">{m.detail}</p>}
            {m.id === "reach" && (
                <dl className="mt-10 max-w-md font-mono text-sm">
                    {platformSplit.map((p) => (
                        <div key={p.label} className="flex justify-between gap-6 border-t border-(--hairline) py-2">
                            <dt className="text-(--text-muted)">{p.label}</dt>
                            <dd className="tabular-nums">{p.value.toLocaleString("en-US")}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </div>
    );
}

export default async function MetricsPage() {
    const episodes = await getAllEpisodes();
    const orgs = guestOrganizations(episodes);
    const notes = sourceNotes();
    const asOf = formatAsOf(latestAsOf());

    return (
        <main className="bg-(--surface) text-(--text)">
            <header data-polarity="dark" className="bg-(--surface) px-4 pb-16 pt-32 sm:px-8">
                <div className="page-container">
                    <p className="font-mono text-sm uppercase tracking-widest text-amber">Syntinuum</p>
                    <h1 className="mt-3 font-display text-display-1 text-balance">Impact</h1>
                    <p className="mt-6 max-w-2xl text-body-lg text-(--text-muted)">Where Syntinuum is heard, and by how many people.</p>
                    <p className="mt-6 font-mono text-sm text-(--text-muted)">As of {asOf}</p>
                </div>
            </header>

            <section data-polarity="dark" aria-label="Headline figures" className="bg-(--surface) px-4 pb-24 sm:px-8">
                <div className="page-container grid items-start gap-x-12 gap-y-12 md:grid-cols-2 lg:grid-cols-12">
                    {metrics.map((m, i) => (
                        <MetricFigure key={m.id} m={m} n={i + 1} />
                    ))}
                </div>
            </section>

            <section data-polarity="dark" aria-labelledby="rankings" className="bg-(--surface) px-4 pb-24 sm:px-8">
                <div className="page-container">
                    <h2 id="rankings" className="font-display text-display-2">Rankings</h2>
                    <ul className="mt-10 border-b border-(--hairline)">
                        {rankings.map((r, i) => (
                            <li key={r.label} className="grid gap-2 border-t border-(--hairline) py-6 md:grid-cols-[1fr_auto] md:items-baseline md:gap-12">
                                <div>
                                    <p className="font-display text-3xl leading-tight">
                                        {r.label}
                                        <sup className="ml-1 font-mono text-xs"><a href={`#src-${metrics.length + i + 1}`} aria-label={`Source ${metrics.length + i + 1}`} className="inline-flex min-h-11 min-w-11 items-center justify-start -my-[15px] -mr-[30px] text-amber outline-none hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber">{metrics.length + i + 1}</a></sup>
                                    </p>
                                    {r.detail && <p className="mt-1 text-body text-(--text-muted)">{r.detail}</p>}
                                </div>
                                <p className="font-mono text-sm text-(--text-muted)">{r.source} · {formatAsOf(r.asOf)}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section data-polarity="dark" aria-labelledby="split" className="bg-(--surface) px-4 pb-24 sm:px-8">
                <div className="page-container">
                    <h2 id="split" className="mb-10 font-display text-display-2">Platform split</h2>
                    <div className="max-w-3xl">
                        <PlatformBars data={platformSplit} />
                    </div>
                </div>
            </section>

            <section data-polarity="light" aria-labelledby="press" className="bg-(--surface) px-4 py-24 text-(--text) sm:px-8">
                <div className="page-container grid gap-16 lg:grid-cols-[1.1fr_1fr]">
                    <div>
                        <h2 id="press" className="font-display text-display-2">Press kit</h2>
                        <p className="mt-8 max-w-xl text-body-lg">{pressDescription(episodes)}</p>
                        <p className="mt-6 font-mono text-sm text-(--text-muted)">{hostLine}</p>
                        <div className="mt-10 flex flex-wrap gap-4">
                            <Link href="/metrics/one-pager" className="inline-flex items-center gap-2 rounded-full bg-(--text) px-6 py-3 font-mono text-sm text-(--surface) outline-none transition-opacity hover:opacity-85 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-ink">
                                <Download size={16} aria-hidden />
                                Download one-pager
                            </Link>
                            <Link href={pitchPath} className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-sm text-(--text) outline-none ring-1 ring-(--text)/40 transition-colors hover:bg-(--surface-raised) focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-ink">
                                Pitch a guest
                                <ArrowUpRight size={16} aria-hidden />
                            </Link>
                        </div>
                    </div>
                    <div>
                        <h3 className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">Guest organizations</h3>
                        <ul className="mt-6 columns-1 gap-8 text-body sm:columns-2">
                            {orgs.map((o) => (
                                <li key={o} className="break-inside-avoid border-t border-(--hairline) py-2">{o}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section data-polarity="dark" aria-labelledby="sources" className="bg-(--surface) px-4 py-20 sm:px-8">
                <div className="page-container">
                    <h2 id="sources" className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">Sources</h2>
                    <ol className="mt-8 space-y-3 font-mono text-sm text-(--text-muted)">
                        {notes.map((s) => (
                            <li key={s.n} id={`src-${s.n}`} className="grid scroll-mt-28 grid-cols-[2rem_1fr] gap-2 target:text-(--text)">
                                <span className="tabular-nums text-amber">{s.n}</span>
                                <span>{s.source} · as of {formatAsOf(s.asOf)}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
        </main>
    );
}
