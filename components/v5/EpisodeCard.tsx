import Image from "next/image";
import Link from "next/link";
import PlayEpisodeButton from "@/components/player/PlayEpisodeButton";
import HearPreviewButton from "@/components/acts/HearPreviewButton";
import { toPlayerEpisode, type Episode } from "@/lib/episodes";
import { domainTone, formatMinutes } from "@/lib/episode-format";
import { getPeaks } from "@/lib/audio/waveform";

const pad = (n: number) => String(n).padStart(2, "0");
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

/** Server-rendered deterministic waveform sparkline for each episode cartridge. */
function MiniWaveform({ slug }: { slug: string }) {
    const bars = getPeaks(slug, 44);
    const w = 176;
    const h = 22;
    const step = w / bars.length;
    return (
        <svg
            aria-hidden
            viewBox={`0 0 ${w} ${h}`}
            preserveAspectRatio="none"
            className="h-5 w-full opacity-55 transition-opacity duration-300 group-hover:opacity-95 [[data-active]_&]:opacity-90"
        >
            {bars.map((peak, i) => {
                const bh = Math.max(2, Math.round(peak * (h - 2) * 10) / 10);
                const x = Math.round(i * step * 10) / 10;
                const y = Math.round(((h - bh) / 2) * 10) / 10;
                const fill = i < 14 ? "var(--color-signal-bright)" : i < 24 ? "var(--color-signal-mid)" : "var(--text-muted)";
                return (
                    <rect
                        key={i}
                        x={x}
                        y={y}
                        width={Math.max(1.5, step - 1.5)}
                        height={bh}
                        rx="0.5"
                        fill={fill}
                        fillOpacity={i < 24 ? 0.9 : 0.4}
                    />
                );
            })}
        </svg>
    );
}

/**
 * Broadcast cartridge card for the season decks. Shows the full uncropped 16:9 cover artwork inside
 * a deep-teal duotone optical frame (lifting to full colour on hover, focus or when its slide is active),
 * paired with a machined anodized chassis lower dock holding episode code, domain tag, title, guests,
 * deterministic audio waveform sparkline, duration telemetry and PLAY / OPEN DOSSIER controls.
 */
export default function EpisodeCard({
    episode,
    priority = false,
    preview = false,
    sizes = "(min-width: 1024px) 520px, (min-width: 640px) 420px, 78vw",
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
        <article
            aria-labelledby={titleId}
            data-tone={domainTone(ep.domains)}
            className="group surface-chassis flex h-full w-full flex-col overflow-hidden select-none transition-colors duration-300"
        >
            {/* Machined top telemetry rail: keeps 100% of the 16:9 thumbnail unobstructed */}
            <div className="flex items-center justify-between gap-2 border-b border-(--hairline) bg-(--surface)/80 px-3.5 py-2">
                <span className="telemetry text-[11px] font-medium text-(--text)">
                    S{pad(ep.season)} · <span className="text-(--catalyst)">EP_{pad(ep.episodeNumber)}</span>
                </span>
                {ep.domains[0] && (
                    <span className="chamfer telemetry bg-(--surface-raised) px-2 py-0.5 text-[11px] uppercase text-(--life)">
                        {ep.domains[0]}
                    </span>
                )}
            </div>

            {/* Uncropped 16:9 artwork viewport: keeps guest, show badge and product fully legible */}
            <Link
                href={`/episodes/${ep.slug}`}
                tabIndex={-1}
                aria-hidden
                className="cover-duotone relative block aspect-video w-full overflow-hidden border-b border-(--hairline) bg-(--surface-raised)"
                style={{ viewTransitionName: `cover-${ep.slug}` }}
            >
                <Image
                    src={ep.media.coverImage}
                    alt=""
                    fill
                    sizes={sizes}
                    priority={priority}
                    draggable={false}
                    className="object-cover transition-transform duration-500 ease-(--ease-out-expo) group-hover:scale-[1.03]"
                />
            </Link>

            {/* Machined lower dock */}
            <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                <div>
                    <div className="flex items-center justify-between gap-3">
                        <p className="telemetry text-[11px] uppercase tracking-[0.12em] text-(--text-muted)">
                            {orgs || `SEASON ${pad(ep.season)}`}
                        </p>
                        <p className="telemetry shrink-0 text-[11px] text-(--text-muted)">
                            {formatMinutes(ep.durationSeconds)}
                        </p>
                    </div>
                    <h3 id={titleId} className="mt-2 font-sans text-card-title font-semibold text-(--text) transition-colors group-hover:text-(--life)">
                        <Link href={`/episodes/${ep.slug}`} className={focusRing}>
                            {ep.title}
                        </Link>
                    </h3>
                    <p className="mt-1.5 text-caption text-(--text-muted)">
                        {guests}
                    </p>
                </div>

                <div className="space-y-3 border-t border-(--hairline) pt-3">
                    <MiniWaveform slug={ep.slug} />
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        {preview ? (
                            <HearPreviewButton episode={player} startAt={ep.hookStartSeconds ?? 0} />
                        ) : (
                            <PlayEpisodeButton
                                episode={player}
                                label="PLAY"
                                ariaLabel={`PLAY ${ep.title}`}
                                className={`inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-(--cta-bg) px-4 text-sm font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 ${focusRing}`}
                            />
                        )}
                        <Link
                            href={`/episodes/${ep.slug}`}
                            aria-label={`Open dossier: ${ep.title}`}
                            className={`telemetry inline-flex min-h-11 items-center gap-1.5 text-caption text-(--text) underline decoration-(--hairline) underline-offset-4 transition-colors hover:text-(--life) hover:decoration-(--life) ${focusRing}`}
                        >
                            DOSSIER <span aria-hidden>→</span>
                        </Link>
                    </div>
                </div>
            </div>
        </article>
    );
}
