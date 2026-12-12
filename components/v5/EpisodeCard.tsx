import Image from "next/image";
import Link from "next/link";
import PlayEpisodeButton from "@/components/player/PlayEpisodeButton";
import HearPreviewButton from "@/components/acts/HearPreviewButton";
import { toPlayerEpisode, type Episode } from "@/lib/episodes";
import { domainTone } from "@/lib/episode-format";

const pad = (n: number) => String(n).padStart(2, "0");
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

/**
 * Tall 4:5 poster card for the season decks. Layers: duotone cover (full colour on hover, focus or
 * when its slide is active), ghost Syne numeral, chamfered top bar with the one domain tag, bottom
 * scrim with title and guests, and a dock with PLAY and OPEN DOSSIER. The dock shows on hover and
 * focus where hover exists, and always on touch screens.
 */
export default function EpisodeCard({
    episode,
    priority = false,
    preview = false,
    sizes = "(min-width: 1024px) 520px, (min-width: 640px) 420px, 68vw",
}: {
    episode: Episode;
    priority?: boolean;
    /** Show the "Hear 60 seconds" preview instead of the full PLAY. */
    preview?: boolean;
    sizes?: string;
}) {
    const ep = episode;
    const guests = ep.guests.map((g) => g.name).join(" & ");
    const orgs = [...new Set(ep.guests.map((g) => g.organization).filter(Boolean))].join(" · ");
    const titleId = `card-${ep.slug}`;
    const player = toPlayerEpisode(ep);

    return (
        <article aria-labelledby={titleId} data-tone={domainTone(ep.domains)} className="group surface-poster cover-duotone aspect-[4/5] w-full select-none">
            <Image src={ep.media.coverImage} alt="" fill sizes={sizes} priority={priority} draggable={false} className="object-cover" />

            <span
                aria-hidden
                className="pointer-events-none absolute top-10 -right-3 z-[2] font-display text-[clamp(6rem,4rem+6vw,10rem)] leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_color-mix(in_oklch,var(--color-ink)_28%,transparent)]"
            >
                {pad(ep.episodeNumber)}
            </span>

            <div className="absolute inset-x-0 top-0 z-[2] flex items-start justify-between gap-3 p-4">
                <p className="telemetry bg-(--surface)/80 px-2 py-1 text-caption text-(--text)">
                    S{pad(ep.season)} · <span className="text-(--catalyst)">EP_{pad(ep.episodeNumber)}</span>
                </p>
                {ep.domains[0] && (
                    <p className="chamfer telemetry bg-(--surface)/80 px-2 py-1 text-caption uppercase text-(--life)">{ep.domains[0]}</p>
                )}
            </div>

            {/* The fade belongs to the text block, not the card: on narrow cards the text covers most of the art. */}
            <div className="absolute inset-x-0 bottom-0 z-[2] bg-linear-to-t from-(--color-abyss)/95 from-70% to-transparent p-5 pt-16 sm:p-6 sm:pt-20">
                <h3 id={titleId} className="font-sans text-card-title font-semibold text-(--text)">
                    {ep.title}
                </h3>
                <p className="mt-2 text-caption text-(--text-muted)">
                    <span className="text-(--text)">{guests}</span>
                    {orgs && <> · {orgs}</>}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 transition-[opacity,translate] duration-300 ease-(--ease-out-expo) [@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:translate-y-0 [@media(hover:hover)]:group-focus-within:opacity-100 [[data-active]_&]:translate-y-0 [[data-active]_&]:opacity-100">
                    {preview ? (
                        <HearPreviewButton episode={player} startAt={ep.hookStartSeconds ?? 0} />
                    ) : (
                        <PlayEpisodeButton
                            episode={player}
                            label="PLAY"
                            ariaLabel={`PLAY ${ep.title}`}
                            className={`inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-(--cta-bg) px-5 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 ${focusRing}`}
                        />
                    )}
                    <Link
                        href={`/episodes/${ep.slug}`}
                        aria-label={`Open dossier: ${ep.title}`}
                        className={`telemetry inline-flex min-h-11 items-center gap-1.5 text-caption text-(--text) underline decoration-(--hairline) underline-offset-4 transition-colors hover:decoration-(--life) ${focusRing}`}
                    >
                        OPEN DOSSIER <span aria-hidden>→</span>
                    </Link>
                </div>
            </div>
        </article>
    );
}
