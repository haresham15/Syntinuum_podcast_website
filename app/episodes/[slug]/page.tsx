import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { getEpisodeById, getAllEpisodes, getRelatedEpisodes, toPlayerEpisode, toCard } from "@/lib/episodes";
import { youtubeUrlFor } from "@/lib/content/platforms";
import { formatMinutes, formatReleaseDate, indexLabel, showNotesParagraphs } from "@/lib/episode-format";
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
            creator: "@AdaptPodcastCo",
        },
    };
}

export default async function EpisodePage({ params }: Params) {
    const { slug } = await params;
    const episode = await getEpisodeById(slug);
    if (!episode) notFound();

    const related = (await getRelatedEpisodes(slug, 3)).map((ep) => ({ ...toCard(ep), index: indexLabel(ep.season, ep.episodeNumber) }));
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

    return (
        <main className="bg-(--surface) text-(--text)">
            <EpisodeJsonLd episode={episode} />

            {/* Cinema header */}
            <header data-polarity="dark" className="relative isolate overflow-hidden bg-(--surface) px-4 pb-16 pt-28 text-(--text) sm:px-8" style={{ "--accent": episode.media.accentHex } as React.CSSProperties}>
                <Image src={episode.media.coverImage} alt="" fill priority sizes="100vw" quality={40} aria-hidden className="-z-20 scale-125 object-cover opacity-30 blur-3xl" />
                <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "radial-gradient(70% 80% at 25% 35%, color-mix(in oklab, var(--accent) 75%, var(--color-amber) 25%) 0%, transparent 70%), linear-gradient(to bottom, transparent 55%, var(--color-obsidian))", opacity: 0.34 }} />
                {/* Scrim: keeps text over the glow and blurred cover at AA contrast */}
                <div aria-hidden className="absolute inset-0 -z-10 bg-obsidian/55" />

                <div className="page-container">
                    <Link href="/episodes" className="inline-flex min-h-11 items-center gap-2 font-mono text-sm text-alabaster/80 transition-colors hover:text-alabaster focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-alabaster">
                        <ArrowLeft size={16} aria-hidden />
                        All episodes
                    </Link>

                    <div className="mt-10 grid items-center gap-10 md:grid-cols-[minmax(0,460px)_1fr] md:gap-14">
                        <CoverTilt className="mx-auto w-full max-w-[460px] md:mx-0">
                            <Image src={episode.media.coverImage} alt={`Cover art for ${episode.title}`} width={1280} height={720} priority sizes="(min-width: 768px) 460px, 90vw" className="aspect-video w-full rounded-lg object-cover shadow-2xl shadow-black/60 ring-1 ring-white/10" />
                        </CoverTilt>

                        <div>
                            <p className="font-mono text-sm uppercase tracking-widest text-[color-mix(in_oklab,var(--color-amber)_75%,var(--color-alabaster))]">{indexLabel(episode.season, episode.episodeNumber)}</p>
                            <h1 className="mt-3 font-display text-display-1 text-balance">{episode.title}</h1>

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

                            <p className="mt-6 font-mono text-sm text-(--text-muted)">
                                {[formatReleaseDate(episode.releaseDate), formatMinutes(episode.durationSeconds), ...episode.domains].join(" · ")}
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <PlayEpisodeButton episode={player} />
                                {episode.media.youtubeId && <WatchButton />}
                                <DeepLink episode={player} />
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Media */}
            <section data-polarity="dark" className="bg-(--surface) px-4 pb-20 text-(--text) sm:px-8">
                <div className="page-container">
                    <MediaTabs episode={player} links={links} />
                </div>
            </section>

            {/* Innovation dossier */}
            <section data-polarity="light" className="bg-(--surface) px-4 py-20 text-(--text) sm:px-8">
                <div className="page-container space-y-20">
                    <div>
                        <h2 className="mb-10 font-display text-display-2">Key takeaways</h2>
                        <ol className="grid gap-x-12 gap-y-8 md:grid-cols-2">
                            {episode.takeaways.map((t, i) => (
                                <li key={i} className="flex gap-5">
                                    <span aria-hidden className="w-10 shrink-0 font-display text-5xl leading-none text-amber-ink">{i + 1}</span>
                                    <p className="pt-1 text-body-lg">{t}</p>
                                </li>
                            ))}
                        </ol>
                    </div>

                    {episode.chapters.length > 0 && (
                        <div>
                            <h2 className="mb-8 font-display text-display-2">Chapters</h2>
                            <ChapterList episode={player} chapters={episode.chapters} />
                        </div>
                    )}

                    {paragraphs.length > 0 && (
                        <div className="max-w-3xl">
                            <h2 className="mb-8 font-display text-display-2">Show notes</h2>
                            <ShowNotes paragraphs={paragraphs} />
                        </div>
                    )}

                    {clips.length > 0 && (
                        <div>
                            <h2 className="mb-8 font-display text-display-2">Clips</h2>
                            <ul className="hide-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                                {clips.map((c) => (
                                    <li key={c.videoUrl} className="shrink-0">
                                        <a href={c.videoUrl} target="_blank" rel="noopener noreferrer" className="flex aspect-[9/16] w-40 flex-col justify-end rounded-lg bg-obsidian p-3 text-alabaster focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-ink sm:w-48">
                                            <span className="font-display text-xl leading-tight">{c.title}</span>
                                            <span className="mt-2 font-mono text-xs text-mist">Watch clip</span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div>
                        <h2 className="mb-6 font-display text-display-2">Share</h2>
                        <ShareBar slug={episode.slug} title={episode.title} />
                    </div>
                </div>
            </section>

            <RelatedTransmissions items={related} />
        </main>
    );
}

// Statically generate all episode routes at build time
export async function generateStaticParams() {
    const episodes = await getAllEpisodes();
    return episodes.map((episode) => ({ slug: episode.slug }));
}
