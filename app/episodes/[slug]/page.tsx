import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { getEpisodeById, getAllEpisodes, getRelatedEpisodes, toPlayerEpisode } from "@/lib/episodes";
import { X_HANDLE, youtubeUrlFor } from "@/lib/content/platforms";
import { episodeCode, formatReleaseDate, showNotesParagraphs, timecode } from "@/lib/episode-format";
import { safeEpisodeAccent } from "@/lib/episode-accent";
import KineticCarousel from "@/components/v5/KineticCarousel";
import EpisodeJsonLd from "@/components/seo/EpisodeJsonLd";
import PlayEpisodeButton from "@/components/player/PlayEpisodeButton";
import CoverTilt from "@/components/episode/CoverTilt";
import WatchButton from "@/components/episode/WatchButton";
import MediaTabs from "@/components/episode/MediaTabs";
import ChapterList from "@/components/episode/ChapterList";
import ShowNotes from "@/components/episode/ShowNotes";
import ShareBar from "@/components/episode/ShareBar";
import DeepLink from "@/components/episode/DeepLink";
import RelatedTransmissions from "@/components/episode/RelatedTransmissions";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { slug } = await params;
    const episode = await getEpisodeById(slug);
    if (!episode) return {};

    const guestNames = episode.guests.map((g) => g.name).join(" & ");
    const image = episode.media.coverImage || `/api/og?title=${encodeURIComponent(episode.title)}&guest=${encodeURIComponent(guestNames)}`;
    const withGuests = guestNames ? ` with ${guestNames}` : "";

    return {
        title: `${episode.title}${withGuests}`,
        description: episode.summary,
        keywords: [
            episode.title, guestNames, episode.product,
            `${episode.title} podcast`, `${guestNames} interview`,
            "Syntinuum", "Syntinuum Podcast", "technology podcast", "innovation podcast", "Haresh Murugesan",
        ].filter(Boolean),
        alternates: { canonical: `/episodes/${slug}` },
        openGraph: {
            title: `${episode.title}${withGuests} | Syntinuum Podcast`,
            description: episode.summary,
            images: [{ url: image, width: 1200, height: 630, alt: `${episode.title} – Syntinuum Podcast${withGuests}` }],
            type: "article",
            publishedTime: episode.releaseDate,
            authors: [...episode.guests.map((g) => g.name), "Haresh Murugesan"],
            siteName: "Syntinuum Podcast",
        },
        twitter: {
            card: "summary_large_image",
            title: `${episode.title} | Syntinuum Podcast`,
            description: episode.summary,
            images: [image],
            creator: X_HANDLE,
        },
    };
}

export default async function EpisodePage({ params }: Params) {
    const { slug } = await params;
    const episode = await getEpisodeById(slug);
    if (!episode) notFound();

    const related = await getRelatedEpisodes(slug, 6);
    const player = toPlayerEpisode(episode);
    const paragraphs = showNotesParagraphs(episode.showNotes, episode.chapters);
    const clips = episode.media.shortClips ?? [];
    const links = [
        { label: "Apple Podcasts", href: episode.media.appleUrl },
        ...(episode.media.amazonUrl ? [{ label: "Amazon Music", href: episode.media.amazonUrl }] : []),
        ...(episode.media.castboxUrl ? [{ label: "Castbox", href: episode.media.castboxUrl }] : []),
        { label: "Spotify", href: episode.media.spotifyUrl },
        ...(episode.media.youtubeId ? [{ label: "YouTube", href: youtubeUrlFor(episode.media.youtubeId) }] : []),
    ];

    const epAccent = safeEpisodeAccent(episode.media.accentHex) ?? "var(--structure)";

    return (
        <main className="bg-(--surface) text-(--text)" style={{ ["--ep-accent" as string]: epAccent }}>
            <EpisodeJsonLd episode={episode} />

            {/* Broadcast studio header: cover in a chassis viewfinder, protocol telemetry, title, actions. */}
            <header className="relative isolate overflow-hidden pt-28 pb-16">
                <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_20%_30%,color-mix(in_oklch,var(--ep-accent)_22%,transparent),transparent_70%)]" />
                <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent,var(--ep-accent)_25%,var(--ep-accent)_75%,transparent)] opacity-60" />

                <div className="page-container px-6 sm:px-10">
                    <Link href="/episodes" className="telemetry inline-flex min-h-11 items-center gap-2 text-caption text-(--text-muted) transition-colors hover:text-(--life) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--focus-ring)">
                        <ArrowLeft size={16} aria-hidden />
                        ALL EPISODES
                    </Link>

                    <div className="mt-10 grid items-center gap-10 md:grid-cols-12 md:gap-12">
                        <CoverTilt className="mx-auto w-full max-w-[520px] md:col-span-5 md:mx-0">
                            <div
                                className="surface-chassis p-2.5"
                                style={{ viewTransitionName: `cover-${episode.slug}` }}
                            >
                                <Image src={episode.media.coverImage} alt={`Cover art for ${episode.title}`} width={1280} height={720} priority sizes="(min-width: 768px) 40vw, 90vw" className="aspect-video w-full object-cover" />
                            </div>
                        </CoverTilt>

                        <div className="md:col-span-7 [container-type:inline-size]">
                            <p className="telemetry flex flex-wrap items-baseline gap-x-3 text-caption text-(--text-muted)">
                                <span className="text-(--catalyst)">{episodeCode(episode.season, episode.episodeNumber).replace(" · ", " // ")}</span>
                                <span>{timecode(episode.durationSeconds)}</span>
                                <span>{formatReleaseDate(episode.releaseDate).toUpperCase()}</span>
                            </p>
                            {/* Syne like every other headline; capped to the column so an 11-letter word (MYCOPROTEIN) still fits. */}
                            <h1 className="mt-4 font-display text-display-2 uppercase text-balance" style={{ fontSize: "min(var(--text-display-2), 7.6cqi)" }}>
                                {episode.title}
                            </h1>

                            {episode.guests.length > 0 && (
                                <div className="mt-6 space-y-1">
                                    {episode.guests.map((g) => (
                                        <p key={g.name} className="text-body-lg">
                                            <span className="font-semibold">{g.name}</span>
                                            {(g.role || g.organization) && <span className="text-(--text-muted)">{`, ${[g.role, g.organization].filter(Boolean).join(" · ")}`}</span>}
                                        </p>
                                    ))}
                                </div>
                            )}

                            {episode.domains[0] && (
                                <p className="chamfer telemetry mt-6 inline-block bg-(--surface-raised) px-2 py-1 text-caption uppercase text-(--life)">{episode.domains.join(" · ")}</p>
                            )}

                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <PlayEpisodeButton
                                    episode={player}
                                    label="PLAY EPISODE"
                                    className="inline-flex min-h-12 items-center gap-2 rounded-[2px] bg-(--cta-bg) px-6 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                                />
                                {episode.media.youtubeId && <WatchButton />}
                                <DeepLink episode={player} />
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Media */}
            <section className="pb-20">
                <div className="page-container px-6 sm:px-10">
                    <MediaTabs episode={player} links={links} />
                </div>
            </section>

            {/* Innovation dossier */}
            <section className="py-20">
                <div className="page-container space-y-20 px-6 sm:px-10">
                    <div>
                        <h2 className="mb-10 border-b border-(--hairline) pb-4 font-display text-display-2 uppercase">Key takeaways</h2>
                        <ol className="grid gap-x-12 gap-y-8 md:grid-cols-2">
                            {episode.takeaways.map((t, i) => (
                                <li key={i} className="flex gap-5">
                                    <span aria-hidden className="telemetry w-10 shrink-0 pt-1.5 text-caption text-(--catalyst)">{String(i + 1).padStart(2, "0")}</span>
                                    <p className="pt-1 text-body-lg">{t}</p>
                                </li>
                            ))}
                        </ol>
                    </div>

                    {episode.chapters.length > 0 && (
                        <div>
                            <h2 className="mb-8 border-b border-(--hairline) pb-4 font-display text-display-2 uppercase">Chapters</h2>
                            <ChapterList episode={player} chapters={episode.chapters} />
                        </div>
                    )}

                    {paragraphs.length > 0 && (
                        <div className="max-w-3xl">
                            <h2 className="mb-8 border-b border-(--hairline) pb-4 font-display text-display-2 uppercase">Show notes</h2>
                            <ShowNotes paragraphs={paragraphs} />
                        </div>
                    )}

                    <div>
                        <h2 className="mb-6 border-b border-(--hairline) pb-4 font-display text-display-2 uppercase">Share</h2>
                        <ShareBar slug={episode.slug} title={episode.title} />
                    </div>
                </div>
            </section>

            {clips.length > 0 && (
                <section aria-labelledby="clips-title" className="pb-20">
                    <KineticCarousel
                        label="Short-form clips"
                        variant="clip"
                        heading={
                            <h2 id="clips-title" className="font-display text-display-2 uppercase">
                                Clips
                            </h2>
                        }
                    >
                        {clips.map((c) => (
                            <a
                                key={c.videoUrl}
                                href={c.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="surface-chassis flex aspect-[9/16] w-full flex-col justify-end p-4 text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                            >
                                <span className="font-sans text-xl leading-tight font-semibold">{c.title}</span>
                                <span className="telemetry mt-2 text-xs text-(--life)">WATCH CLIP ↗</span>
                            </a>
                        ))}
                    </KineticCarousel>
                </section>
            )}

            <RelatedTransmissions episodes={related} />
        </main>
    );
}

// Statically generate all episode routes at build time
export async function generateStaticParams() {
    const episodes = await getAllEpisodes();
    return episodes.map((episode) => ({ slug: episode.slug }));
}
