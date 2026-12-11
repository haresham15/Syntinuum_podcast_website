import Image from "next/image";
import Link from "next/link";
import Act from "./Act";
import HearPreviewButton, { PreviewStatus } from "./HearPreviewButton";
import SpotlightMotion from "./SpotlightMotion";
import { getEpisodesBySeason, toPlayerEpisode } from "@/lib/episodes";
import { formatMinutes, formatReleaseDate, indexLabel, seasonSpan } from "@/lib/episode-format";

/*
 * Act 4: the Season 3 spotlight. From md up with motion allowed, a sticky stage on the left holds
 * the current episode's cover while the episode blocks scroll past on the right (SpotlightMotion
 * crossfades the covers). Mobile, reduced motion and no-JS-at-small-widths get one column with each
 * cover inline above its text. Every fact comes from the episode data.
 */

// The sticky split only exists with motion allowed from md up; reduced motion gets inline covers (parity with mobile).
const SPLIT = "md:motion-safe:grid md:motion-safe:grid-cols-2";
// Right padding that lines the text column up with page-container's right edge.
const GUTTER = "max(1.5rem, calc((100vw - 72rem) / 2 + 2.5rem))";

export default function Act4Spotlight() {
    const episodes = [...getEpisodesBySeason(3)].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    if (!episodes.length) return null;
    const span = seasonSpan(episodes.map((e) => e.releaseDate));
    const first = episodes[0].slug;

    return (
        <Act id="act-spotlight" polarity="dark" label="Season 3" className="pt-24 pb-16 md:pt-32">
            <div className="page-container px-6 sm:px-10">
                <h2 className="font-display text-display-1 text-(--text)">Season 3</h2>
                {/* DRAFT FOR USER REVIEW */}
                <p className="mt-4 max-w-[48ch] text-body-lg text-(--text-muted)">
                    {episodes.length} {episodes.length === 1 ? "conversation" : "conversations"} so far, released {span}. Newest first.
                </p>
            </div>

            <SpotlightMotion className={`mt-12 md:mt-16 ${SPLIT}`}>
                {/* Sticky stage (desktop, motion allowed). Decorative: the blocks carry the same facts. */}
                <div className="hidden md:motion-safe:block">
                    <div
                        data-spot-stage
                        data-active={first}
                        aria-hidden
                        className="sticky top-0 flex h-[100svh] flex-col justify-center pt-(--nav-offset) pr-4 pb-[calc(var(--deck-h,0px)+2rem)] pl-6 transition-opacity duration-500 data-done:opacity-0 motion-reduce:transition-none lg:pr-8 lg:pl-10"
                    >
                        <div
                            data-canvas-slot="spotlight"
                            className="relative aspect-video w-full overflow-hidden rounded-sm border border-(--hairline) bg-(--surface-raised)"
                        >
                            {episodes.map((ep) => (
                                <div
                                    key={ep.slug}
                                    data-spot={ep.slug}
                                    data-on={ep.slug === first ? "" : undefined}
                                    className="absolute inset-0 scale-[1.04] opacity-0 transition-[opacity,scale] duration-700 ease-(--ease-out-expo) data-on:scale-100 data-on:opacity-100"
                                >
                                    <Image
                                        src={ep.media.coverImage}
                                        alt=""
                                        fill
                                        sizes="(min-width: 768px) 50vw, 1px"
                                        className="object-cover"
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="relative mt-5 h-6 font-mono text-caption text-(--text-muted)">
                            {episodes.map((ep) => (
                                <p
                                    key={ep.slug}
                                    data-spot={ep.slug}
                                    data-on={ep.slug === first ? "" : undefined}
                                    className="absolute inset-0 truncate opacity-0 transition-opacity duration-500 data-on:opacity-100"
                                >
                                    <span className="text-(--amber-text)">{indexLabel(ep.season, ep.episodeNumber)}</span> {ep.guests.map((g) => g.name).join(" & ")}
                                </p>
                            ))}
                        </div>
                        <div className="mt-3 flex gap-2">
                            {episodes.map((ep) => (
                                <span
                                    key={ep.slug}
                                    data-spot={ep.slug}
                                    data-on={ep.slug === first ? "" : undefined}
                                    className="h-0.5 flex-1 bg-(--hairline) transition-colors duration-500 data-on:bg-(--amber-text)"
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <ol
                    className="mx-auto max-w-[72rem] px-6 sm:px-10 md:motion-safe:mx-0 md:motion-safe:max-w-none md:motion-safe:pl-8 lg:motion-safe:pl-12"
                    style={{ ["--spot-gutter" as string]: GUTTER }}
                >
                    {episodes.map((ep) => {
                        const titleId = `spot-${ep.slug}`;
                        return (
                            <li
                                key={ep.slug}
                                data-spot-block={ep.slug}
                                className="border-t border-(--hairline) py-12 first:border-t-0 first:pt-0 md:motion-safe:flex md:motion-safe:min-h-[85svh] md:motion-safe:flex-col md:motion-safe:justify-center md:motion-safe:border-t-0 md:motion-safe:py-16 md:motion-safe:pr-(--spot-gutter) md:motion-reduce:grid md:motion-reduce:grid-cols-2 md:motion-reduce:items-start md:motion-reduce:gap-12"
                            >
                                <Image
                                    src={ep.media.coverImage}
                                    alt={`Season ${ep.season}, episode ${ep.episodeNumber}: ${ep.title}`}
                                    width={1280}
                                    height={720}
                                    sizes="(min-width: 768px) 45vw, 100vw"
                                    className="mb-6 aspect-video h-auto w-full rounded-sm border border-(--hairline) object-cover md:motion-safe:hidden md:motion-reduce:mb-0"
                                />
                                <article aria-labelledby={titleId}>
                                    <p className="font-mono text-body text-(--amber-text)">{indexLabel(ep.season, ep.episodeNumber)}</p>
                                    <h3
                                        id={titleId}
                                        className="mt-3 max-w-[20ch] font-display text-[clamp(2rem,1.4rem+2.2vw,3.5rem)] leading-[1.02] tracking-[-0.02em] text-(--text)"
                                    >
                                        {ep.title}
                                    </h3>
                                    <ul className="mt-5 space-y-1">
                                        {ep.guests.map((g) => {
                                            const role = [g.role, g.organization].filter(Boolean).join(" · ");
                                            return (
                                                <li key={g.name}>
                                                    <span className="text-body-lg text-(--text)">{g.name}</span>
                                                    {role && <span className="block text-body text-(--text-muted)">{role}</span>}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <div className="mt-5 max-w-[54ch] space-y-3 text-body text-(--text-muted)">
                                        {ep.summary.split(/\n{2,}/).map((para, i) => (
                                            <p key={i}>{para}</p>
                                        ))}
                                    </div>
                                    <p className="mt-5 font-mono text-caption text-(--text-muted)">
                                        <time dateTime={ep.releaseDate}>{formatReleaseDate(ep.releaseDate)}</time> · {formatMinutes(ep.durationSeconds)}
                                    </p>
                                    <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                                        <HearPreviewButton episode={toPlayerEpisode(ep)} startAt={ep.hookStartSeconds ?? 0} />
                                        <Link
                                            href={`/episodes/${ep.slug}`}
                                            aria-label={`Listening Room: ${ep.title}`}
                                            className="inline-flex min-h-11 items-center gap-1.5 text-body text-(--text) underline decoration-(--hairline) underline-offset-4 transition-colors hover:decoration-(--amber-text) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--text)"
                                        >
                                            Listening Room <span aria-hidden>→</span>
                                        </Link>
                                    </div>
                                </article>
                            </li>
                        );
                    })}

                    {/* The trailing card the Season 3 carousel had. Copy from the brief; no claim about the next episode. */}
                    <li
                        data-spot-end
                        className="border-t border-(--hairline) pt-12 md:motion-safe:pt-24 md:motion-safe:pb-8 md:motion-safe:pr-(--spot-gutter)"
                    >
                        <h3 className="font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.75rem)] leading-[1.05] tracking-[-0.02em] text-(--text)">
                            Season 3 continues.
                        </h3>
                        <p className="mt-3 max-w-[40ch] text-body-lg text-(--text-muted)">Know a founder or researcher building something new?</p>
                        <Link
                            href="/pitch"
                            className="mt-6 inline-flex min-h-11 w-fit items-center rounded-full border border-(--text) px-5 py-2.5 font-semibold text-(--text) transition-colors hover:border-amber hover:bg-amber hover:text-obsidian focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text)"
                        >
                            Nominate an innovator
                        </Link>
                    </li>
                </ol>
            </SpotlightMotion>
            <PreviewStatus />
        </Act>
    );
}
