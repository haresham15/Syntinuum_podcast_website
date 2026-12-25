"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";
import { audioStore, useAudio } from "@/lib/audio/store";
import type { Chapter, PlayerEpisode } from "@/lib/content/types";
import { formatTime } from "@/components/player/format-time";
import { playFoley } from "@/lib/audio/foley";

/** Chapter rows that load the episode if needed, seek and play, plus copy-timestamp deep links. */
export default function ChapterList({ episode, chapters }: { episode: PlayerEpisode; chapters: Chapter[] }) {
    const active = useAudio((s) => {
        if (s.episode?.slug !== episode.slug) return -1;
        let idx = -1;
        chapters.forEach((c, i) => {
            if (s.currentTime >= c.timeSeconds) idx = i;
        });
        return idx;
    });
    const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
    const timerRef = useRef<number | null>(null);

    useEffect(
        () => () => {
            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        },
        [],
    );

    const copyLink = async (timeSeconds: number, idx: number) => {
        const url = `${window.location.origin}/episodes/${episode.slug}?t=${Math.floor(timeSeconds)}`;
        let ok = false;
        try {
            await navigator.clipboard.writeText(url);
            ok = true;
        } catch {
            // Fallback when clipboard permission is unavailable.
            const ta = document.createElement("textarea");
            ta.value = url;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.top = "0";
            ta.style.left = "0";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            try {
                ta.select();
                ok = document.execCommand("copy");
            } catch {
                ok = false;
            } finally {
                ta.remove();
            }
        }
        if (!ok) return;
        playFoley("click");
        setCopiedIdx(idx);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setCopiedIdx(null), 1800);
    };

    const copiedChapter = copiedIdx !== null ? chapters[copiedIdx] : null;

    return (
        <>
            <ol className="divide-y divide-(--hairline) border-y border-(--hairline)">
                {chapters.map((c, i) => {
                    const isCopied = copiedIdx === i;
                    return (
                        <li key={`${c.timeSeconds}-${i}`} className="flex items-stretch transition-colors hover:bg-(--surface-raised)">
                            <button
                                type="button"
                                onClick={() => {
                                    playFoley("tick");
                                    audioStore.getState().load(episode, { startAt: c.timeSeconds, autoplay: true });
                                }}
                                aria-current={active === i ? "true" : undefined}
                                className={`flex min-w-0 flex-1 items-baseline gap-4 px-2 py-3 text-left outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermilion ${
                                    active === i ? "text-vermilion" : "text-(--text)"
                                }`}
                            >
                                <span className="telemetry w-14 shrink-0 text-sm">{formatTime(c.timeSeconds)}</span>
                                <span className="min-w-0 flex-1">{c.label}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => void copyLink(c.timeSeconds, i)}
                                aria-label={`Copy link to ${c.label} at ${formatTime(c.timeSeconds)}`}
                                className="telemetry inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 text-xs text-(--text-muted) outline-none transition-colors hover:text-(--life) focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--focus-ring)"
                            >
                                {isCopied ? (
                                    <>
                                        <Check size={14} className="text-(--life)" aria-hidden />
                                        <span className="text-(--life)">COPIED</span>
                                    </>
                                ) : (
                                    <>
                                        <Link2 size={14} aria-hidden />
                                        <span className="hidden sm:inline">COPY</span>
                                    </>
                                )}
                            </button>
                        </li>
                    );
                })}
            </ol>
            <p aria-live="polite" className="sr-only">
                {copiedChapter ? `Copied timestamp link for ${formatTime(copiedChapter.timeSeconds)}` : ""}
            </p>
        </>
    );
}
