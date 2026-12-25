"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ChevronUp, Link2, Loader2, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { audioStore, useAudio, SKIP_BACK_SECONDS, SKIP_FORWARD_SECONDS } from "@/lib/audio/store";
import { playFoley } from "@/lib/audio/foley";
import { copyToClipboard } from "@/lib/clipboard";
import { safeEpisodeAccent } from "@/lib/episode-accent";
import type { PlayerEpisode } from "@/lib/content/types";
import { restoreLast } from "./AudioEngine";
import DeckSheet, { type SheetCloseReason } from "./DeckSheet";
import PlatformHandoff from "./PlatformHandoff";
import WaveformScrubber from "./WaveformScrubber";
import { formatTime } from "./format-time";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion";
const iconBtn = `grid size-9 place-items-center rounded-full text-(--text-muted) transition-colors hover:bg-(--hairline) hover:text-(--text) ${focusRing}`;

function Clock() {
    const t = useAudio((s) => s.currentTime);
    const d = useAudio((s) => s.duration);
    return (
        <span className="hidden shrink-0 font-mono text-xs tabular-nums text-(--text-muted) md:inline" aria-hidden>
            {formatTime(t)} / {formatTime(d)}
        </span>
    );
}

function MobileProgress() {
    const t = useAudio((s) => s.currentTime);
    const d = useAudio((s) => s.duration);
    const pct = d > 0 ? Math.min(100, (t / d) * 100) : 0;
    return (
        <div className="absolute inset-x-0 top-0 h-[3px] bg-(--hairline) md:hidden" aria-hidden>
            <div className="h-full bg-vermilion" style={{ width: `${pct}%` }} />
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
            className={`hidden h-9 min-w-11 shrink-0 items-center justify-center rounded-[2px] px-2 font-mono text-xs tabular-nums text-(--text-muted) transition-colors hover:bg-(--hairline) hover:text-(--text) md:inline-flex ${focusRing}`}
        >
            {rate}x
        </button>
    );
}

function CopyTimestampButton({ slug }: { slug: string }) {
    const [copiedAt, setCopiedAt] = useState<number | null>(null);
    const timerRef = useRef<number | null>(null);

    useEffect(
        () => () => {
            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        },
        [],
    );

    const onCopy = async () => {
        const t = Math.floor(audioStore.getState().currentTime);
        const url = `${window.location.origin}/episodes/${slug}?t=${t}`;
        if (!(await copyToClipboard(url))) return;
        playFoley("click");
        setCopiedAt(t);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setCopiedAt(null), 1800);
    };

    const copied = copiedAt !== null;
    return (
        <>
            <button
                type="button"
                onClick={() => void onCopy()}
                aria-label={copied ? `Copied link at ${formatTime(copiedAt)}` : "Copy link at current timestamp"}
                title="Copy link at current timestamp"
                className={`${iconBtn} hidden rounded-[2px] md:grid`}
            >
                {copied ? <Check size={16} className="text-(--life)" aria-hidden /> : <Link2 size={16} aria-hidden />}
            </button>
            <span aria-live="polite" className="sr-only">
                {copied ? `Copied link at ${formatTime(copiedAt)}` : ""}
            </span>
        </>
    );
}

const INTERACTIVE_ROLES = new Set([
    "button", "menuitem", "tab", "checkbox", "switch", "option", "combobox", "slider", "textbox", "radio",
]);
const INTERACTIVE_SELECTOR =
    'input, textarea, select, button, a, summary, iframe, video, audio, [contenteditable]:not([contenteditable="false"])';

function isInteractiveTarget(el: EventTarget | null): boolean {
    if (!(el instanceof HTMLElement)) return false;
    if (el.isContentEditable || el.closest(INTERACTIVE_SELECTOR)) return true;
    for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        const role = n.getAttribute("role");
        if (role && INTERACTIVE_ROLES.has(role)) return true;
    }
    return false;
}

export default function PlayerDeck() {
    const episode = useAudio((s) => s.episode);
    const status = useAudio((s) => s.status);
    const reduced = useReducedMotion();
    const deckRef = useRef<HTMLDivElement>(null);
    const hasEpisode = episode !== null;

    const [announce, setAnnounce] = useState("");

    // Cue the last-played episode, paused, for returning visitors. The subscription
    // is set up first so a restore is announced as "Ready", a user load as "Now playing".
    useEffect(() => {
        const unsub = audioStore.subscribe((s, prev) => {
            const ep = s.episode;
            if (!ep || ep.slug === prev.episode?.slug) return;
            const who = ep.guestNames ? ` with ${ep.guestNames}` : "";
            setAnnounce(`${s.status === "paused" ? "Ready" : "Now playing"}: ${ep.title}${who}`);
        });
        restoreLast();
        return unsub;
    }, []);

    // Space toggles playback and Left/Right arrows seek unless focus is on a control.
    useEffect(() => {
        if (!hasEpisode) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
            if (isInteractiveTarget(e.target)) return;
            if (e.code === "Space" && !e.repeat) {
                e.preventDefault();
                void audioStore.getState().toggle();
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                audioStore.getState().skip(SKIP_BACK_SECONDS);
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                audioStore.getState().skip(SKIP_FORWARD_SECONDS);
            }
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

    return (
        <>
            <div aria-live="polite" className="sr-only">{announce}</div>
            <div role="status" className="sr-only">{status === "error" ? "Can't play this episode here" : ""}</div>
            {episode && (
                <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center md:bottom-5 md:px-4">
                    <motion.div
                        ref={deckRef}
                        role="region"
                        aria-label="Audio player"
                        initial={reduced ? false : { y: 140, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26, mass: 0.9 }}
                        className="deck surface-glass-hud pointer-events-auto relative flex w-full items-center gap-3 px-3 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:h-[68px] md:max-w-[860px] md:gap-4 md:rounded-[2px] md:p-0 md:pr-4 md:pl-3"
                        style={{
                            ["--ep-accent" as string]: safeEpisodeAccent(episode.accentHex) ?? "var(--structure)",
                            viewTransitionName: "player-deck",
                        }}
                    >
                        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 hidden h-px bg-[linear-gradient(to_right,transparent,var(--ep-accent)_25%,var(--ep-accent)_75%,transparent)] opacity-75 md:block" />
                        <MobileProgress />
                        <Body episode={episode} status={status} />
                    </motion.div>
                </div>
            )}
        </>
    );
}

function DeckFace({ episode, playing, failed }: { episode: PlayerEpisode; playing: boolean; failed: boolean }) {
    return (
        <>
            <span className="deck-spin relative size-11 shrink-0 overflow-hidden rounded-full ring-1 ring-(--hairline)" data-playing={playing}>
                <Image src={episode.coverImage} alt="" width={88} height={88} className="size-full object-cover" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-sans text-sm font-medium leading-tight text-(--text)">{episode.title}</span>
                <span className="block truncate font-mono text-xs leading-tight text-(--text-muted)">
                    {failed ? "Can't play this episode here" : episode.guestNames}
                </span>
            </span>
        </>
    );
}

function Body({ episode, status }: { episode: PlayerEpisode; status: string }) {
    const playing = status === "playing";
    const busy = status === "loading";
    const failed = status === "error";
    const room = `/episodes/${episode.slug}`;
    const [sheet, setSheet] = useState(false);
    const openerRef = useRef<HTMLButtonElement>(null);
    const closeSheet = useCallback((reason: SheetCloseReason) => {
        setSheet(false);
        // Only a deliberate dismiss returns focus; navigation and the resize auto-close must not steal it.
        if (reason === "dismiss") requestAnimationFrame(() => openerRef.current?.focus());
    }, []);

    const onPrimary = () => {
        const s = audioStore.getState();
        if (failed) s.load(episode, { autoplay: true });
        else void s.toggle();
    };

    return (
        <>
            {/* Mobile: cover and title open the expanded sheet (which links to the Listening Room). Desktop: they link straight to it. */}
            <button
                ref={openerRef}
                type="button"
                onClick={() => setSheet(true)}
                aria-haspopup="dialog"
                aria-expanded={sheet}
                aria-label={`${episode.title}, open player`}
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-full text-left md:hidden ${focusRing}`}
            >
                <DeckFace episode={episode} playing={playing} failed={failed} />
                <ChevronUp size={18} className="shrink-0 text-(--text-muted)" aria-hidden />
            </button>
            {sheet && <DeckSheet episode={episode} status={status} onClose={closeSheet} />}
            <Link
                href={room}
                className={`hidden min-w-0 items-center gap-3 rounded-full md:flex ${failed ? "md:w-72" : "md:w-36"} md:flex-none ${focusRing}`}
                aria-label={`${episode.title}, open listening room`}
            >
                <DeckFace episode={episode} playing={playing} failed={failed} />
            </Link>

            <div className="flex shrink-0 items-center gap-1">
                <button
                    type="button"
                    aria-label="Back 15 seconds"
                    onClick={() => audioStore.getState().skip(SKIP_BACK_SECONDS)}
                    className={`${iconBtn} hidden ${failed ? "" : "md:grid"}`}
                >
                    <RotateCcw size={18} aria-hidden />
                </button>
                <button
                    type="button"
                    aria-label={failed ? "Retry" : playing || busy ? "Pause" : "Play"}
                    aria-busy={busy}
                    onClick={onPrimary}
                    className={`grid size-11 place-items-center rounded-full bg-(--cta-bg) text-(--cta-ink) transition-transform active:scale-95 ${focusRing}`}
                >
                    {failed ? (
                        <RotateCcw size={20} aria-hidden />
                    ) : busy ? (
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
                    className={`${iconBtn} hidden ${failed ? "" : "md:grid"}`}
                >
                    <RotateCw size={18} aria-hidden />
                </button>
            </div>

            {failed ? (
                <span className="hidden min-w-0 flex-1 md:block" />
            ) : (
                <div className="hidden min-w-0 flex-1 items-center gap-3 md:flex">
                    <WaveformScrubber slug={episode.slug} />
                    <Clock />
                </div>
            )}

            {!failed && <CopyTimestampButton slug={episode.slug} />}
            {!failed && <RateButton />}
            <PlatformHandoff episode={episode} className={failed ? "" : "hidden md:block"} />
        </>
    );
}
