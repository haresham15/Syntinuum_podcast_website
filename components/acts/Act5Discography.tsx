import Link from "next/link";
import { Suspense } from "react";
import Act from "./Act";
import DiscographyIndex from "./DiscographyIndex";
import PlayEpisodeButton from "@/components/player/PlayEpisodeButton";
import { getAllEpisodes, toCard, toPlayerEpisode } from "@/lib/episodes";
import { formatMinutes, indexLabel } from "@/lib/episode-format";
import { catalogDomains } from "@/lib/metrics";
import type { Episode } from "@/lib/episodes";

/*
 * Act 5: the full discography as a thin editorial index, newest first, grouped by season. The whole
 * list is server markup (every row visible with no JS); DiscographyIndex only adds the domain chips,
 * the URL state, the FLIP filtering and the cursor cover preview on top of it.
 */

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text)";

/** "2025" or "2025–2026" from release dates (UTC). */
function yearSpan(dates: string[]): string {
    const years = dates.map((d) => new Date(d).getUTCFullYear());
    const lo = Math.min(...years);
    const hi = Math.max(...years);
    return lo === hi ? String(lo) : `${lo}–${hi}`;
}

function Row({ ep }: { ep: Episode }) {
    const card = toCard(ep);
    return (
        <li
            data-row={ep.slug}
            data-domains={ep.domains.join("|")}
            data-cover={card.coverImage}
            className="group/row relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 border-t border-(--hairline) data-off:hidden"
        >
            <Link
                href={`/episodes/${ep.slug}`}
                className={`grid items-baseline gap-x-6 gap-y-1 py-5 md:grid-cols-[5.5rem_minmax(0,1fr)_11rem_12rem_4.5rem] md:py-6 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover/row:translate-x-2 motion-safe:group-focus-within/row:translate-x-2 ${focusRing}`}
            >
                <span className="font-mono text-sm text-(--amber-text) md:text-[0.8125rem]">{indexLabel(ep.season, ep.episodeNumber).replace(" · ", "·")}</span>
                <span className="font-display text-[clamp(1.5rem,1.1rem+1.4vw,2.5rem)] leading-[1.08] tracking-[-0.015em] text-(--text)">{card.title}</span>
                <span className="text-sm text-(--text-muted)">{card.guestNames}</span>
                <span className="font-mono text-xs text-(--text-muted)">{ep.domains.join(" · ")}</span>
                <span className="font-mono text-xs text-(--text-muted) md:text-right">{formatMinutes(ep.durationSeconds)}</span>
            </Link>
            <PlayEpisodeButton
                episode={toPlayerEpisode(ep)}
                label=""
                ariaLabel={`Play ${card.title}`}
                className={`inline-flex size-11 items-center justify-center rounded-sm border border-(--hairline) text-(--text) transition-colors hover:border-(--text) hover:bg-(--surface-raised) ${focusRing}`}
            />
        </li>
    );
}

export default async function Act5Discography() {
    const episodes = [...(await getAllEpisodes())].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    if (!episodes.length) return null;
    const seasons = [...new Set(episodes.map((e) => e.season))].sort((a, b) => b - a);
    const domains = catalogDomains(episodes);
    const items = episodes.map((e) => ({ slug: e.slug, domains: e.domains as string[] }));

    // Reserved height for the chips + count row (filled client-side), so hydration doesn't shift the list.
    const slotClass = "min-h-[220px] sm:min-h-[168px] lg:min-h-[116px]";
    const list = (
        <div data-index-list>
            {seasons.map((s) => {
                const rows = episodes.filter((e) => e.season === s);
                return (
                    <div key={s} data-season-group={s} role="group" aria-labelledby={`discography-season-${s}`} className="mt-12 first:mt-0 data-off:hidden">
                        <h3 id={`discography-season-${s}`} className="pb-3 font-mono text-xs uppercase tracking-[0.14em] text-(--text-muted)">
                            Season {s} · {yearSpan(rows.map((e) => e.releaseDate))}
                        </h3>
                        <ol>
                            {rows.map((ep) => (
                                <Row key={ep.slug} ep={ep} />
                            ))}
                        </ol>
                    </div>
                );
            })}
        </div>
    );

    return (
        <Act id="act-discography" polarity="light" label="Discography" className="scroll-mt-20 py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <h2 className="font-display text-display-1 text-(--text)">Every episode</h2>
                {/* DRAFT FOR USER REVIEW */}
                <p className="mt-4 max-w-[48ch] text-body-lg text-(--text-muted)">
                    {episodes.length} conversations across {seasons.length} seasons, newest first.
                </p>
                <div className="mt-12">
                    <Suspense
                        fallback={
                            <>
                                <div className={slotClass} />
                                {list}
                            </>
                        }
                    >
                        <DiscographyIndex domains={domains} items={items} total={episodes.length} slotClass={slotClass}>
                            {list}
                        </DiscographyIndex>
                    </Suspense>
                </div>
            </div>
        </Act>
    );
}
