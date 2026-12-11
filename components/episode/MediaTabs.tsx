"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Play, Pause } from "lucide-react";
import { audioStore, useAudio } from "@/lib/audio/store";
import { getPeaks } from "@/lib/audio/waveform";
import type { PlayerEpisode } from "@/lib/content/types";
import WaveformScrubber from "@/components/player/WaveformScrubber";
import { formatTime } from "@/components/player/format-time";
import { SHOW_TAB_EVENT } from "./WatchButton";

type TabId = "listen" | "watch" | "spotify";

const SPOTIFY_EMBED = "https://open.spotify.com/embed/show/5LPGObcWQdkoERNzZsdL98";

function ListenPanel({ episode }: { episode: PlayerEpisode }) {
    const loaded = useAudio((s) => s.episode?.slug === episode.slug);
    const status = useAudio((s) => s.status);
    const playing = loaded && (status === "playing" || status === "loading");

    return (
        <div className="flex items-center gap-4 sm:gap-6">
            <button
                type="button"
                onClick={() => (loaded ? void audioStore.getState().toggle() : audioStore.getState().load(episode, { autoplay: true }))}
                aria-label={playing ? "Pause" : "Play"}
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-vermilion text-abyss transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
                {playing ? <Pause size={22} fill="currentColor" aria-hidden /> : <Play size={22} fill="currentColor" aria-hidden />}
            </button>
            <div className="min-w-0 flex-1">
                {loaded ? <BoundScrubber slug={episode.slug} /> : <StaticPeaks slug={episode.slug} duration={episode.durationSeconds} />}
            </div>
        </div>
    );
}

function BoundScrubber({ slug }: { slug: string }) {
    const t = useAudio((s) => Math.floor(s.currentTime));
    const d = useAudio((s) => s.duration);
    return (
        <>
            <WaveformScrubber slug={slug} size="lg" />
            <div className="mt-2 flex justify-between font-mono text-xs tabular-nums text-(--text-muted)">
                <span>{formatTime(t)}</span>
                <span>{formatTime(d)}</span>
            </div>
        </>
    );
}

function StaticPeaks({ slug, duration }: { slug: string; duration: number }) {
    const peaks = getPeaks(slug, 72);
    return (
        <>
            <div className="flex h-24 items-center gap-[3px] sm:h-28" aria-hidden>
                {peaks.map((p, i) => (
                    <span key={i} className="min-w-0 flex-1 rounded-full bg-steel/50" style={{ height: `${Math.round(p * 100)}%` }} />
                ))}
            </div>
            <div className="mt-2 flex justify-between font-mono text-xs tabular-nums text-(--text-muted)">
                <span>00:00</span>
                <span>{formatTime(duration)}</span>
            </div>
        </>
    );
}

function YouTubeFacade({ id, title }: { id: string; title: string }) {
    const [active, setActive] = useState(false);
    return (
        <div className="relative aspect-video w-full overflow-hidden rounded-[2px] bg-abyss">
            {active ? (
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
                    title={`${title} on YouTube`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="absolute inset-0 size-full border-0"
                />
            ) : (
                <button
                    type="button"
                    onClick={() => {
                        audioStore.getState().pause();
                        setActive(true);
                    }}
                    aria-label={`Play video: ${title}`}
                    className="group absolute inset-0 size-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
                    <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-vermilion text-abyss">
                        <Play size={26} fill="currentColor" aria-hidden />
                    </span>
                </button>
            )}
        </div>
    );
}

interface Props {
    episode: PlayerEpisode;
    links: Array<{ label: string; href: string }>;
}

export default function MediaTabs({ episode, links }: Props) {
    const hasVideo = Boolean(episode.youtubeId);
    const tabs: Array<{ id: TabId; label: string }> = [
        { id: "listen", label: "Listen" },
        ...(hasVideo ? [{ id: "watch" as const, label: "Watch" }] : []),
        { id: "spotify", label: "Spotify" },
    ];
    const [tab, setTab] = useState<TabId>("listen");
    const [spotifyMounted, setSpotifyMounted] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    const select = (id: TabId) => {
        setTab(id);
        if (id === "spotify") setSpotifyMounted(true);
    };

    useEffect(() => {
        const onShow = (e: Event) => {
            const id = (e as CustomEvent<TabId>).detail;
            if (id === "watch" && !hasVideo) return;
            select(id);
            root.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        };
        window.addEventListener(SHOW_TAB_EVENT, onShow);
        return () => window.removeEventListener(SHOW_TAB_EVENT, onShow);
    }, [hasVideo]);

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const i = tabs.findIndex((t) => t.id === tab);
        let next = -1;
        if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next < 0) return;
        e.preventDefault();
        select(tabs[next].id);
        tabRefs.current[tabs[next].id]?.focus();
    };

    return (
        <div ref={root} className="scroll-mt-24">
            <div role="tablist" aria-label="Media" onKeyDown={onKeyDown} className="flex gap-6 border-b border-(--hairline)">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        ref={(el) => {
                            tabRefs.current[t.id] = el;
                        }}
                        role="tab"
                        id={`tab-${t.id}`}
                        type="button"
                        aria-selected={tab === t.id}
                        aria-controls={`panel-${t.id}`}
                        tabIndex={tab === t.id ? 0 : -1}
                        onClick={() => select(t.id)}
                        className={`-mb-px border-b-2 px-1 py-3 font-mono text-sm uppercase tracking-widest outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion ${
                            tab === t.id ? "border-vermilion text-(--text)" : "border-transparent text-(--text-muted) hover:text-(--text)"
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div role="tabpanel" id="panel-listen" aria-labelledby="tab-listen" hidden={tab !== "listen"} tabIndex={0} className="pt-8">
                <ListenPanel episode={episode} />
            </div>
            {hasVideo && (
                <div role="tabpanel" id="panel-watch" aria-labelledby="tab-watch" hidden={tab !== "watch"} tabIndex={0} className="pt-8">
                    <YouTubeFacade id={episode.youtubeId!} title={episode.title} />
                </div>
            )}
            <div role="tabpanel" id="panel-spotify" aria-labelledby="tab-spotify" hidden={tab !== "spotify"} tabIndex={0} className="pt-8">
                {spotifyMounted && (
                    <iframe
                        src={SPOTIFY_EMBED}
                        title="Syntinuum on Spotify"
                        loading="lazy"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        className="h-[232px] w-full rounded-[2px] border-0"
                    />
                )}
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 font-mono text-sm">
                {links.map((l) => (
                    <li key={l.label}>
                        <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-(--text-muted) underline decoration-(--hairline) underline-offset-4 hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion">
                            {l.label}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
