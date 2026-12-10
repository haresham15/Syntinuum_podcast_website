"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Loader2, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { audioStore, useAudio, SKIP_BACK_SECONDS, SKIP_FORWARD_SECONDS } from "@/lib/audio/store";
import { scrollStore } from "@/lib/scroll/store";
import type { PlayerEpisode } from "@/lib/content/types";
import { platformLinks } from "./PlatformHandoff";
import WaveformScrubber from "./WaveformScrubber";
import { formatTime } from "./format-time";

const ring = "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Readout() {
    const t = useAudio((s) => s.currentTime);
    const d = useAudio((s) => s.duration);
    return (
        <div className="mt-2 flex justify-between font-mono text-xs tabular-nums text-(--text-muted)">
            <span>{formatTime(t)}</span>
            <span>{formatTime(d)}</span>
        </div>
    );
}

function Rate() {
    const rate = useAudio((s) => s.rate);
    return (
        <button
            type="button"
            onClick={() => audioStore.getState().cycleRate()}
            aria-label={`Playback speed ${rate}x, change`}
            className={`inline-flex size-11 items-center justify-center rounded-full font-mono text-sm tabular-nums text-(--text-muted) transition-colors hover:bg-white/10 hover:text-(--text) ${ring}`}
        >
            {rate}x
        </button>
    );
}

/** Mobile-only expanded player: a modal bottom sheet opened from the deck. */
export type SheetCloseReason = "dismiss" | "nav" | "resize";

export default function DeckSheet({ episode, status, onClose }: { episode: PlayerEpisode; status: string; onClose: (reason: SheetCloseReason) => void }) {
    const pathname = usePathname();
    const prevPath = useRef(pathname);
    useEffect(() => {
        if (prevPath.current !== pathname) {
            prevPath.current = pathname;
            onClose("nav");
        }
    }, [pathname, onClose]);
    const reduced = useReducedMotion();
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const playing = status === "playing";
    const busy = status === "loading";
    const failed = status === "error";
    const onPrimary = () => {
        const s = audioStore.getState();
        if (failed) s.load(episode, { autoplay: true });
        else void s.toggle();
    };

    useEffect(() => {
        closeRef.current?.focus();
        const html = document.documentElement;
        const prevHtml = html.style.overflow;
        const prevBody = document.body.style.overflow;
        html.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        // Lenis drives the page scroll itself, so overflow alone does not hold it still.
        const releaseScroll = scrollStore.getState().lockScroll();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onClose("dismiss");
                return;
            }
            if (e.key !== "Tab" || !panelRef.current) return;
            const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
            if (items.length === 0) return;
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
                e.preventDefault();
                first.focus();
            }
        };
        const mq = window.matchMedia("(min-width: 768px)");
        const onMq = () => mq.matches && onClose("resize");
        document.addEventListener("keydown", onKey);
        mq.addEventListener("change", onMq);
        return () => {
            document.removeEventListener("keydown", onKey);
            mq.removeEventListener("change", onMq);
            html.style.overflow = prevHtml;
            document.body.style.overflow = prevBody;
            releaseScroll();
        };
    }, [onClose]);

    return createPortal(
        <div className="fixed inset-0 z-[70] md:hidden" data-polarity="dark">
            <div aria-hidden className="absolute inset-0 bg-obsidian/70" onClick={() => onClose("dismiss")} />
            <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                data-lenis-prevent=""
                aria-label={`Player: ${episode.title}`}
                initial={reduced ? false : { y: "100%" }}
                animate={{ y: 0 }}
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 32 }}
                className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl bg-(--surface-raised) px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-(--text) ring-1 ring-white/15"
            >
                <div className="flex items-start gap-4">
                    <Image src={episode.coverImage} alt="" width={160} height={160} className="size-20 shrink-0 rounded-lg object-cover ring-1 ring-white/20" />
                    <div className="min-w-0 flex-1 pt-1">
                        <p className="font-display text-2xl leading-tight text-balance">{episode.title}</p>
                        {(failed || episode.guestNames) && <p className="mt-1 font-mono text-xs text-(--text-muted)">{failed ? "Can't play this episode here" : episode.guestNames}</p>}
                    </div>
                    <button ref={closeRef} type="button" onClick={() => onClose("dismiss")} aria-label="Close player" className={`grid size-11 shrink-0 place-items-center rounded-full text-(--text-muted) transition-colors hover:bg-white/10 hover:text-(--text) ${ring}`}>
                        <ChevronDown size={22} aria-hidden />
                    </button>
                </div>

                <div className="mt-6">
                    <WaveformScrubber slug={episode.slug} size="lg" />
                    <Readout />
                </div>

                <div className="mt-4 flex items-center justify-center gap-3">
                    <button type="button" aria-label="Back 15 seconds" onClick={() => audioStore.getState().skip(SKIP_BACK_SECONDS)} className={`grid size-11 place-items-center rounded-full text-(--text-muted) transition-colors hover:bg-white/10 hover:text-(--text) ${ring}`}>
                        <RotateCcw size={22} aria-hidden />
                    </button>
                    <button
                        type="button"
                        aria-label={failed ? "Retry" : playing || busy ? "Pause" : "Play"}
                        onClick={onPrimary}
                        className={`grid size-14 place-items-center rounded-full bg-(--text) text-(--surface) transition-transform active:scale-95 ${ring}`}
                    >
                        {failed ? <RotateCcw size={24} aria-hidden /> : busy ? <Loader2 size={24} className="animate-spin" aria-hidden /> : playing ? <Pause size={24} fill="currentColor" aria-hidden /> : <Play size={24} fill="currentColor" className="translate-x-px" aria-hidden />}
                    </button>
                    <button type="button" aria-label="Forward 30 seconds" onClick={() => audioStore.getState().skip(SKIP_FORWARD_SECONDS)} className={`grid size-11 place-items-center rounded-full text-(--text-muted) transition-colors hover:bg-white/10 hover:text-(--text) ${ring}`}>
                        <RotateCw size={22} aria-hidden />
                    </button>
                    <Rate />
                </div>

                <div className="mt-6 border-t border-(--hairline) pt-4">
                    <p className="font-mono text-xs uppercase tracking-widest text-(--text-muted)">Listen elsewhere</p>
                    <ul className="mt-1">
                        {platformLinks(episode).map((l) => (
                            <li key={l.label}>
                                <a href={l.href} target="_blank" rel="noopener noreferrer" className={`flex min-h-11 items-center gap-3 text-sm text-(--text) ${ring}`}>
                                    <span className="size-2 rounded-full" style={{ background: l.dot }} aria-hidden />
                                    {l.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <Link href={`/episodes/${episode.slug}`} onClick={() => onClose("nav")} className={`mt-2 inline-flex min-h-11 items-center font-mono text-sm text-amber underline underline-offset-4 ${ring}`}>
                    Listening Room →
                </Link>
            </motion.div>
        </div>,
        document.body,
    );
}
