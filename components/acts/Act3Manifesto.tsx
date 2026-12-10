import Image from "next/image";
import Act from "./Act";
import EraMorph from "./EraMorph";
import ManifestoScrub from "./ManifestoScrub";
import { getAllEpisodes, type Episode } from "@/lib/episodes";
import { seasonSpan } from "@/lib/episode-format";

/*
 * Act 3 merges three legacy sections: About (the manifesto), HistorySwitch (Adapt to Syntinuum)
 * and Episodes (the v1/v2/v3 changelog). Names, the rename and the quote come from those
 * sections; dates, counts and covers come from the episode data.
 */

// DRAFT FOR USER REVIEW (built from About.tsx).
const MANIFESTO =
    "Syntinuum, formerly Adapt, is a podcast about inventions in their earliest form, while their makers are still stress-testing them. " +
    "Haresh Murugesan, a computer science engineering student at Ohio State, talks with the people building them as they test how those inventions might change the world. " +
    "Each episode documents that progress, to encourage the next generation of builders to keep going.";

// DRAFT FOR USER REVIEW (built from Episodes.tsx and HistorySwitch.tsx).
const ERAS: { season: 1 | 2 | 3; version: string; name: string; description: string }[] = [
    {
        season: 1,
        version: "v1.0",
        name: "Adapt: Implementing Innovations",
        description: "The first season, under the name Adapt, set the show's base standards: lessons from leaders in implementation.",
    },
    {
        season: 2,
        version: "v2.0",
        name: "The Next Iteration",
        description: "Still called Adapt. New guests, higher-fidelity production and deeper analysis of the product innovations shaping today's world.",
    },
    {
        season: 3,
        version: "v3.0",
        name: "Syntinuum: Endless Evolutions",
        description: "Renamed Syntinuum, the continuum of synthesis. Adapt was one lesson among many from the leaders on the show.",
    },
];

/** First, middle and last episode of a season, so the covers span it. */
function coverPicks(eps: Episode[]): Episode[] {
    const sorted = [...eps].sort((a, b) => a.episodeNumber - b.episodeNumber);
    const idx = [...new Set([0, Math.floor((sorted.length - 1) / 2), sorted.length - 1])];
    return idx.map((i) => sorted[i]).filter(Boolean);
}


export default async function Act3Manifesto() {
    const episodes = await getAllEpisodes();
    const eras = ERAS.map((era) => {
        const eps = episodes.filter((e) => e.season === era.season);
        return { ...era, count: eps.length, span: seasonSpan(eps.map((e) => e.releaseDate)), covers: coverPicks(eps) };
    });

    return (
        <>
            <Act id="act-manifesto" polarity="light" label="About the show" className="py-32 md:py-48">
                <div className="page-container px-6 sm:px-10">
                    <h2 className="sr-only">About the show</h2>
                    <ManifestoScrub>
                        <p
                            data-manifesto
                            className="max-w-[30ch] font-display text-[clamp(2rem,1.25rem+3.2vw,4rem)] leading-[1.1] tracking-[-0.02em] text-(--text)"
                        >
                            {MANIFESTO}
                        </p>
                    </ManifestoScrub>
                </div>
            </Act>

            <Act id="act-eras" polarity="dark" label="From Adapt to Syntinuum">
                <EraMorph>
                    <div
                        data-era="stage"
                        className={`relative isolate overflow-x-clip py-24 md:py-32 group-data-[mode=pin]/era:flex group-data-[mode=pin]/era:h-[100svh] group-data-[mode=pin]/era:flex-col group-data-[mode=pin]/era:pt-24 group-data-[mode=pin]/era:pb-[calc(var(--deck-h,0px)+1.5rem)] md:group-data-[mode=pin]/era:pt-28`}
                    >
                        {/* The morph: one word behind the row, Adapt for the first two eras, Syntinuum for the third. */}
                        <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-[calc(var(--deck-h,0px)+1rem)] -z-10 hidden group-data-[mode=pin]/era:block`}>
                            {(["adapt", "syntinuum"] as const).map((w) => (
                                <span
                                    key={w}
                                    data-era-word={w}
                                    className={`absolute bottom-0 left-6 whitespace-nowrap font-display text-[clamp(6rem,2rem+16vw,17rem)] leading-[0.8] tracking-[-0.04em] text-(--text)/[0.06] sm:left-10 ${w === "syntinuum" ? "opacity-0" : ""}`}
                                >
                                    {w === "adapt" ? "Adapt" : "Syntinuum"}
                                </span>
                            ))}
                        </div>

                        <div className="page-container px-6 sm:px-10">
                            <h2 className="font-display text-display-2 text-(--text)">From Adapt to Syntinuum</h2>
                            <div aria-hidden className={`mt-6 hidden max-w-md group-data-[mode=pin]/era:block`}>
                                <div className="relative h-px bg-(--hairline)">
                                    <div data-era="fill" className="absolute inset-0 origin-left bg-(--amber-text)" />
                                </div>
                                <div className="mt-2 flex justify-between font-mono text-caption text-(--text-muted)">
                                    {eras.map((e) => (
                                        <span key={e.version}>{e.version}</span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <ol
                            data-era="track"
                            className={`page-container mt-14 flex flex-col gap-20 px-6 sm:px-10 group-data-[mode=pin]/era:mx-0 group-data-[mode=pin]/era:my-auto group-data-[mode=pin]/era:w-max group-data-[mode=pin]/era:max-w-none group-data-[mode=pin]/era:flex-row group-data-[mode=pin]/era:gap-[10vw] group-data-[mode=pin]/era:px-[max(1.5rem,calc((100%-72rem)/2+2.5rem))]`}
                        >
                            {eras.map((era) => (
                                <li key={era.version} className={`shrink-0 group-data-[mode=pin]/era:w-[min(84vw,44rem)]`}>
                                    <article aria-labelledby={`era-${era.season}`}>
                                        <p className="font-mono text-body text-(--amber-text)">
                                            {era.version} <span className="text-(--text-muted)">/ Season {era.season}</span>
                                        </p>
                                        <h3 id={`era-${era.season}`} className="mt-3 max-w-[18ch] font-display text-[clamp(1.75rem,1.2rem+2.4vw,3.25rem)] leading-[1.02] tracking-[-0.02em] text-(--text)">
                                            {era.name}
                                        </h3>
                                        <p className="mt-3 font-mono text-caption text-(--text-muted)">
                                            {era.span} · {era.count} {era.count === 1 ? "episode" : "episodes"}
                                        </p>
                                        <p className="mt-4 max-w-[46ch] text-body text-(--text-muted) md:text-body-lg">{era.description}</p>
                                        <ul className="mt-6 flex max-w-[34rem] items-start gap-3" aria-label={`Season ${era.season} covers`}>
                                            {era.covers.map((ep, i) => (
                                                <li key={ep.slug} className="w-1/3" style={{ marginTop: `${i * 0.75}rem` }}>
                                                    <Image
                                                        src={ep.media.coverImage}
                                                        alt={`Season ${ep.season}, episode ${ep.episodeNumber}: ${ep.title}`}
                                                        width={1280}
                                                        height={720}
                                                        sizes="(min-width: 768px) 11rem, 28vw"
                                                        className="aspect-video h-auto w-full rounded-sm border border-(--hairline) object-cover"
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
        </>
    );
}
