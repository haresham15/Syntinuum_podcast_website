"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2, Maximize2, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { audioStore, useAudio, SKIP_BACK_SECONDS, SKIP_FORWARD_SECONDS } from "@/lib/audio/store";
import type { PlayerEpisode } from "@/lib/content/types";
import { restoreLast } from "./AudioEngine";
import PlatformHandoff from "./PlatformHandoff";
import WaveformScrubber from "./WaveformScrubber";
import { formatTime } from "./format-time";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";
const iconBtn = `grid size-9 place-items-center rounded-full text-mist transition-colors hover:bg-white/10 hover:text-alabaster ${focusRing}`;

function Clock() {
    const t = useAudio((s) => s.currentTime);
    const d = useAudio((s) => s.duration);
    return (
        <span className="hidden shrink-0 font-mono text-xs tabular-nums text-mist md:inline" aria-hidden>
            {formatTime(t)} / {formatTime(d)}
        </span>
    );
}

function MobileProgress() {
    const t = useAudio((s) => s.currentTime);
    const d = useAudio((s) => s.duration);
    const pct = d > 0 ? Math.min(100, (t / d) * 100) : 0;
    return (
        <div className="absolute inset-x-0 top-0 h-[3px] bg-white/10 md:hidden" aria-hidden>
            <div className="h-full bg-amber" style={{ width: `${pct}%` }} />
        </div>
    );
}

function RateButton() {
    const rate = useAudio((s) => s.rate);
    return (
        <button
            type="button"
            onClick={() => audioStore.getState().cycleRate()}
            aria-label={`Playback speed ${rate}x, change`}
            className={`hidden h-9 min-w-11 shrink-0 items-center justify-center rounded-full px-2 font-mono text-xs tabular-nums text-mist transition-colors hover:bg-white/10 hover:text-alabaster md:inline-flex ${focusRing}`}
        >
            {rate}x
        </button>
    );
}

function isInteractiveTarget(el: EventTarget | null): boolean {
    if (!(el instanceof HTMLElement)) return false;
    if (el.isContentEditable) return true;
    return !!el.closest('input, textarea, select, button, a, [role="slider"], [role="button"]');
}

export default function PlayerDeck({ catalog }: { catalog: PlayerEpisode[] }) {
    const episode = useAudio((s) => s.episode);
    const status = useAudio((s) => s.status);
    const reduced = useReducedMotion();
    const deckRef = useRef<HTMLDivElement>(null);
    const hasEpisode = episode !== null;

    // Cue the last-played episode, paused, for returning visitors.
    useEffect(() => {
        restoreLast((slug) => catalog.find((e) => e.slug === slug));
    }, [catalog]);

    // Space toggles playback unless focus is on a control.
    useEffect(() => {
        if (!hasEpisode) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.code !== "Space" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
            if (isInteractiveTarget(e.target)) return;
            e.preventDefault();
            void audioStore.getState().toggle();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [hasEpisode]);

    // Reserve page space under the deck.
    useEffect(() => {
        const el = deckRef.current;
        const root = document.documentElement;
        if (!el) return;
        const update = () => {
            const wide = window.matchMedia("(min-width: 768px)").matches;
            root.style.setProperty("--deck-h", `${el.offsetHeight + (wide ? 32 : 0)}px`);
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        window.addEventListener("resize", update);
        return () => {
            ro.disconnect();
            window.removeEventListener("resize", update);
            root.style.removeProperty("--deck-h");
        };
    }, [hasEpisode]);

    const announce = episode ? `Now playing: ${episode.title} with ${episode.guestNames}` : "";

    return (
        <>
            <div aria-live="polite" className="sr-only">{announce}</div>
            {episode && (
                <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center md:bottom-5 md:px-4">
                    <motion.div
                        ref={deckRef}
                        role="region"
                        aria-label="Audio player"
                        initial={reduced ? false : { y: 140, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26, mass: 0.9 }}
                        className="deck glass pointer-events-auto relative flex w-full items-center gap-3 px-3 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:h-[68px] md:max-w-[760px] md:gap-4 md:rounded-full md:p-0 md:pr-4 md:pl-3"
                    >
                        <MobileProgress />
                        <Body episode={episode} status={status} />
                    </motion.div>
                </div>
            )}
            <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
                <filter id="deck-refract" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="7" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
                </filter>
            </svg>
        </>
    );
}

function Body({ episode, status }: { episode: PlayerEpisode; status: string }) {
    const playing = status === "playing";
    const busy = status === "loading";
    const failed = status === "error";
    const room = `/episodes/${episode.slug}`;

    const onPrimary = () => {
        const s = audioStore.getState();
        if (failed) s.load(episode, { autoplay: true });
        else void s.toggle();
    };

    return (
        <>
            <Link
                href={room}
                className={`flex min-w-0 items-center gap-3 rounded-full md:w-44 md:flex-none ${focusRing} max-md:flex-1`}
                aria-label={`${episode.title}, open listening room`}
            >
                <span
                    className="deck-spin relative size-11 shrink-0 overflow-hidden rounded-full ring-1 ring-white/20"
                    data-playing={playing}
                >
                    <Image src={episode.coverImage} alt="" width={88} height={88} className="size-full object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-sans text-sm font-medium leading-tight text-alabaster">{episode.title}</span>
                    <span className="block truncate font-mono text-[11px] leading-tight text-mist">
                        {failed ? "Can't play this episode here" : episode.guestNames}
                    </span>
                </span>
            </Link>

            <div className="flex shrink-0 items-center gap-1">
                <button
                    type="button"
                    aria-label="Back 15 seconds"
                    onClick={() => audioStore.getState().skip(SKIP_BACK_SECONDS)}
                    className={`${iconBtn} hidden md:grid ${failed ? "md:hidden" : ""}`}
                >
                    <RotateCcw size={18} aria-hidden />
                </button>
                <button
                    type="button"
                    aria-label={failed ? "Retry" : playing || busy ? "Pause" : "Play"}
                    aria-busy={busy}
                    onClick={onPrimary}
                    className={`grid size-11 place-items-center rounded-full bg-alabaster text-obsidian ring-2 ring-amber ring-offset-2 ring-offset-transparent transition-transform hover:scale-105 active:scale-95 ${focusRing}`}
                >
                    {busy ? (
                        <Loader2 size={20} className="animate-spin" aria-hidden />
                    ) : playing ? (
                        <Pause size={20} fill="currentColor" aria-hidden />
                    ) : (
                        <Play size={20} fill="currentColor" className="translate-x-px" aria-hidden />
                    )}
                </button>
                <button
                    type="button"
                    aria-label="Forward 30 seconds"
                    onClick={() => audioStore.getState().skip(SKIP_FORWARD_SECONDS)}
                    className={`${iconBtn} hidden md:grid ${failed ? "md:hidden" : ""}`}
                >
                    <RotateCw size={18} aria-hidden />
                </button>
            </div>

            {failed ? (
                <span className="hidden min-w-0 flex-1 truncate text-sm text-mist md:block">Can&apos;t play this episode here</span>
            ) : (
                <div className="hidden min-w-0 flex-1 items-center gap-3 md:flex">
                    <WaveformScrubber slug={episode.slug} />
                    <Clock />
                </div>
            )}

            {!failed && <RateButton />}
            <PlatformHandoff episode={episode} className={failed ? "" : "hidden md:block"} />
            <Link href={room} aria-label="Open listening room" className={`${iconBtn} hidden md:grid`}>
                <Maximize2 size={17} aria-hidden />
            </Link>
        </>
    );
}
