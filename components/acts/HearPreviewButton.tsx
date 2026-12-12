"use client";

import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { audioStore } from "@/lib/audio/store";
import { previewer, usePreviewing } from "@/lib/audio/preview";
import type { PlayerEpisode } from "@/lib/content/types";

/**
 * "Hear 60 seconds": plays the episode from `startAt` through the deck and pauses it a minute
 * later, unless the listener seeks, pauses or picks something else first (lib/audio/preview.ts).
 * While the preview runs the button stops it. Screen readers hear start and end through the one
 * shared <PreviewStatus/> region, not through the label change (which they may not re-announce).
 */
const LOOK = {
    primary: "border-vermilion bg-vermilion text-abyss hover:brightness-110 data-previewing:bg-transparent data-previewing:text-(--catalyst)",
    secondary: "border-(--structure) bg-transparent text-(--text) hover:bg-(--structure-fill)/15 data-previewing:border-(--catalyst) data-previewing:text-(--catalyst)",
};

/** `secondary` (cobalt outline) where another vermilion CTA already owns the view, as in the hero. */
export default function HearPreviewButton({ episode, startAt = 0, variant = "primary" }: { episode: PlayerEpisode; startAt?: number; variant?: keyof typeof LOOK }) {
    const active = usePreviewing(episode.slug);
    const label = active ? "Stop preview" : "Hear 60 seconds";
    return (
        <button
            type="button"
            onClick={() => (active ? previewer.stop() : previewer.start(episode, startAt))}
            aria-label={`${label}: ${episode.title}`}
            data-previewing={active || undefined}
            className={`inline-flex min-h-11 w-fit items-center gap-2 whitespace-nowrap rounded-[2px] border px-5 py-2.5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text) ${LOOK[variant]}`}
        >
            {active ? <Square size={14} fill="currentColor" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
            {label}
        </button>
    );
}

/**
 * One polite live region for every preview button: "Preview started: {title}" and "Preview ended"
 * (after the 60-second auto-stop, Stop preview, or the listener taking over). Render it once per page.
 */
export function PreviewStatus() {
    const [message, setMessage] = useState("");
    useEffect(() => {
        let active = previewer.getActive();
        return previewer.subscribe(() => {
            const next = previewer.getActive();
            if (next === active) return;
            const ended = active !== null;
            active = next;
            if (next) setMessage(`Preview started: ${audioStore.getState().episode?.title ?? ""}`.trim());
            else if (ended) setMessage("Preview ended");
        });
    }, []);
    return (
        <p role="status" className="sr-only" data-preview-status>
            {message}
        </p>
    );
}
