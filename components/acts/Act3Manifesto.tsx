import Image from "next/image";
import Act from "./Act";
import EraMorph from "./EraMorph";
import ManifestoScrub from "./ManifestoScrub";
import BroadcastSectionHeader from "@/components/v5/BroadcastSectionHeader";
import { getAllEpisodes, type Episode } from "@/lib/episodes";
import { seasonSpan } from "@/lib/episode-format";
import { ERAS, ORIGIN_STORY, SIGNATURE_QUOTE, type Era } from "@/lib/content/origin";

/*
 * Act 5: Origin (REFACTORING_COMPLETE). The rebrand story and the signature quote (scroll-lit word by
 * word), then the changelog as a pinned horizontal era scrubber: v1 ADAPT -> v2 ITERATION -> v3
 * SYNTINUUM. Copy comes from lib/content/origin.ts; dates, counts and covers from the episode data.
 * Reduced motion and no-JS readers get the same content as a vertical stack.
 */

const ERA_ACCENT: Record<Era["era"], string> = {
    ADAPT: "text-(--structure)",
    ITERATION: "text-(--structure)",
    SYNTINUUM: "text-(--life)",
};

/** First, middle and last episode of a season, so the covers span it. */
function coverPicks(eps: Episode[]): Episode[] {
    const sorted = [...eps].sort((a, b) => a.episodeNumber - b.episodeNumber);
    const idx = [...new Set([0, Math.floor((sorted.length - 1) / 2), sorted.length - 1])];
    return idx.map((i) => sorted[i]).filter(Boolean);
}

/** v5.5 broadcast valve wireframe; its glass fill fades in with the third era (EraMorph). */
function EraBulb() {
    const bulb = "M60 6 C63 6 65 9 67 14 C94 18 110 40 110 64 C110 82 99 94 91 103 C85 110 82 117 82 126 L38 126 C38 117 35 110 29 103 C21 94 10 82 10 64 C10 40 26 18 53 14 C55 9 57 6 60 6 Z";
    return (
        <svg aria-hidden viewBox="0 0 120 162" className="h-28 w-auto md:h-36">
            <path d={bulb} fill="none" stroke="var(--color-signal)" strokeWidth="1" strokeDasharray="3 3" />
            <g data-era-glass className="opacity-100 group-data-[mode=pin]/era:opacity-0">
                <path d={bulb} fill="color-mix(in oklch, var(--color-signal-deep) 18%, transparent)" stroke="var(--color-signal-bright)" strokeWidth="1.2" />
                <path d="M50 32 C70 44 70 56 50 68 C30 80 30 92 50 104 M70 32 C50 44 50 56 70 68 C90 80 90 92 70 104" fill="none" stroke="var(--color-signal-bright)" strokeWidth="1.4" />
                <rect x="46" y="108" width="28" height="14" rx="1" fill="var(--color-carbon)" stroke="var(--color-signal)" strokeOpacity="0.6" />
            </g>
            {/* Machined base silhouette + solid vermilion calibration ring */}
            <rect x="36" y="128" width="48" height="6" rx="0.5" fill="var(--color-carbon)" stroke="var(--color-signal)" strokeOpacity="0.45" />
            <rect x="35" y="135" width="50" height="3.5" fill="var(--color-vermilion)" />
            <path d="M39 140 H81 L77 154 H43 Z" fill="var(--color-chassis)" stroke="var(--color-signal)" strokeOpacity="0.4" />
        </svg>
    );
}

export default async function Act3Manifesto() {
    const episodes = await getAllEpisodes();
    const eras = ERAS.map((era) => {
        const eps = episodes.filter((e) => e.season === era.season);
        return { ...era, count: eps.length, span: seasonSpan(eps.map((e) => e.releaseDate)), covers: coverPicks(eps) };
    });

    return (
        <Act id="act-origin" label="Origin: from Adapt to Syntinuum" className="pt-24 md:pt-32">
            <div className="page-container px-6 sm:px-10">
                <BroadcastSectionHeader
                    index="05"
                    title="Origin"
                    telemetry={
                        <>
                            REFACTORING_COMPLETE <span className="text-(--structure)">{"//"}</span> ADAPT → SYNTINUUM
                        </>
                    }
                />
                <div className="mt-12 grid gap-10 md:mt-16 lg:grid-cols-12 lg:gap-8">
                    <div className="space-y-4 text-body-lg text-(--text-muted) lg:col-span-4">
                        {ORIGIN_STORY.map((p) => (
                            <p key={p}>{p}</p>
                        ))}
                    </div>
                    <ManifestoScrub className="min-w-0 lg:col-span-8 [container-type:inline-size]">
                        <blockquote>
                            <p data-manifesto className="font-display text-[min(clamp(2rem,1.2rem+3.4vw,4.5rem),9.8cqi)] leading-[0.98] uppercase text-(--text)">
                                {SIGNATURE_QUOTE}
                            </p>
                        </blockquote>
                    </ManifestoScrub>
                </div>
            </div>

            <EraMorph className="mt-16 md:mt-24">
                <div
                    data-era="stage"
                    className="relative isolate overflow-x-clip py-16 md:py-24 group-data-[mode=pin]/era:flex group-data-[mode=pin]/era:h-[100svh] group-data-[mode=pin]/era:flex-col group-data-[mode=pin]/era:pt-24 group-data-[mode=pin]/era:pb-[calc(var(--deck-h,0px)+1.5rem)] md:group-data-[mode=pin]/era:pt-28"
                >
                    {/* The morph: one word behind the row, ADAPT for the first two eras, SYNTINUUM for the third. */}
                    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--deck-h,0px)+1rem)] -z-10 hidden group-data-[mode=pin]/era:block">
                        {(["adapt", "syntinuum"] as const).map((w) => (
                            <span
                                key={w}
                                data-era-word={w}
                                className={`absolute bottom-0 left-6 font-display text-[clamp(5rem,1rem+14vw,15rem)] leading-[0.8] whitespace-nowrap uppercase text-transparent [-webkit-text-stroke:1px_color-mix(in_oklch,var(--structure)_40%,transparent)] sm:left-10 ${w === "syntinuum" ? "opacity-0" : ""}`}
                            >
                                {w}
                            </span>
                        ))}
                    </div>

                    <div className="page-container flex items-end justify-between gap-6 px-6 sm:px-10">
                        <div className="min-w-0">
                            <h3 className="font-display text-display-2 uppercase text-(--text)">Changelog</h3>
                            <div aria-hidden className="mt-6 hidden w-[min(28rem,60vw)] group-data-[mode=pin]/era:block">
                                <div className="relative h-px bg-(--hairline)">
                                    <div data-era="fill" className="absolute inset-0 origin-left bg-(--catalyst)" />
                                </div>
                                <div className="telemetry mt-2 flex justify-between text-caption text-(--text-muted)">
                                    {eras.map((e) => (
                                        <span key={e.version}>{e.version}</span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <EraBulb />
                    </div>

                    <ol
                        data-era="track"
                        className="page-container mt-12 flex flex-col gap-16 px-6 sm:px-10 group-data-[mode=pin]/era:mx-0 group-data-[mode=pin]/era:my-auto group-data-[mode=pin]/era:w-max group-data-[mode=pin]/era:max-w-none group-data-[mode=pin]/era:flex-row group-data-[mode=pin]/era:gap-[8vw] group-data-[mode=pin]/era:px-[max(1.5rem,calc((100%-72rem)/2+2.5rem))]"
                    >
                        {eras.map((era) => (
                            <li key={era.version} className="shrink-0 group-data-[mode=pin]/era:w-[min(84vw,44rem)]">
                                <article aria-labelledby={`era-${era.season}`} className="surface-chassis p-6 md:p-8">
                                    <p className="telemetry flex flex-wrap items-baseline justify-between gap-2 text-caption">
                                        <span className="text-(--catalyst)">{era.version}</span>
                                        <span className={ERA_ACCENT[era.era]}>{era.era}</span>
                                    </p>
                                    <h4 id={`era-${era.season}`} className="mt-4 font-sans text-[clamp(1.5rem,1.1rem+1.8vw,2.5rem)] leading-[1.05] font-semibold tracking-[-0.02em] text-(--text)">
                                        {era.title}
                                    </h4>
                                    <p className="telemetry mt-3 text-caption text-(--text-muted)">
                                        {era.span.toUpperCase()} · {era.count} {era.count === 1 ? "EPISODE" : "EPISODES"}
                                    </p>
                                    <p className="mt-4 max-w-[46ch] text-body text-(--text-muted) md:text-body-lg">{era.line}</p>
                                    <ul className="mt-6 flex max-w-[34rem] items-start gap-3" aria-label={`Season ${era.season} covers`}>
                                        {era.covers.map((ep, i) => (
                                            <li key={ep.slug} className="cover-duotone w-1/3 overflow-hidden rounded-[2px]" style={{ marginTop: `${i * 0.75}rem` }}>
                                                <Image
                                                    src={ep.media.coverImage}
                                                    alt={`Season ${ep.season}, episode ${ep.episodeNumber}: ${ep.title}`}
                                                    width={1280}
                                                    height={720}
                                                    sizes="(min-width: 768px) 11rem, 28vw"
                                                    className="aspect-video h-auto w-full object-cover"
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </article>
                            </li>
                        ))}
                    </ol>
                </div>
            </EraMorph>
        </Act>
    );
}
