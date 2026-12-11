"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Headphones } from "lucide-react";
import { youtubeUrlFor } from "@/lib/content/platforms";
import type { PlayerEpisode } from "@/lib/content/types";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion";

export function platformLinks(episode: PlayerEpisode) {
    return [
        { label: "Spotify", href: episode.spotifyUrl, dot: "#1DB954" },
        { label: "Apple Podcasts", href: episode.appleUrl, dot: "#C48CF5" },
        ...(episode.youtubeId ? [{ label: "YouTube", href: youtubeUrlFor(episode.youtubeId), dot: "#FF4B4B" }] : []),
    ];
}

/** Button plus small glass popover linking out to the episode on other platforms. */
export default function PlatformHandoff({ episode, className = "" }: { episode: PlayerEpisode; className?: string }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const btnRef = useRef<HTMLButtonElement>(null);
    const id = useId();

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                btnRef.current?.focus();
            }
        };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const links = platformLinks(episode);

    return (
        <div ref={rootRef} className={`relative ${className}`}>
            <button
                ref={btnRef}
                type="button"
                aria-label="Listen on another platform"
                aria-haspopup="true"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen((o) => !o)}
                className={`grid size-9 place-items-center rounded-full text-(--text-muted) transition-colors hover:bg-(--hairline) hover:text-(--text) ${focusRing}`}
            >
                <Headphones size={18} aria-hidden />
            </button>
            {open && (
                <div
                    id={id}
                    data-lenis-prevent=""
                    className="absolute bottom-full right-0 z-10 mb-3 flex w-48 flex-col rounded-2xl bg-(--surface-raised) p-1.5 shadow-2xl ring-1 ring-(--hairline)"
                >
                    {links.map((l) => (
                        <a
                            key={l.label}
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-(--text) transition-colors hover:bg-(--hairline) ${focusRing}`}
                        >
                            <span className="size-2 rounded-full" style={{ background: l.dot }} aria-hidden />
                            {l.label}
                        </a>
                    ))}
                </div>
            )}
        </div>
    );
}
