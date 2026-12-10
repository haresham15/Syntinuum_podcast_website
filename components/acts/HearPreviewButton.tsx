"use client";

import { Play, Square } from "lucide-react";
import { previewer, usePreviewing } from "@/lib/audio/preview";
import type { PlayerEpisode } from "@/lib/content/types";

/**
 * "Hear 60 seconds": plays the episode from `startAt` through the deck and pauses it a minute
 * later, unless the listener seeks, pauses or picks something else first (lib/audio/preview.ts).
 * While the preview runs the button stops it.
 */
export default function HearPreviewButton({ episode, startAt = 0 }: { episode: PlayerEpisode; startAt?: number }) {
    const active = usePreviewing(episode.slug);
    const label = active ? "Stop preview" : "Hear 60 seconds";
    return (
        <button
            type="button"
            onClick={() => (active ? previewer.stop() : previewer.start(episode, startAt))}
            aria-label={`${label}: ${episode.title}`}
            data-previewing={active || undefined}
            className="inline-flex min-h-11 w-fit items-center gap-2 whitespace-nowrap rounded-full border border-amber bg-amber px-5 py-2.5 font-semibold text-obsidian transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text) data-previewing:bg-transparent data-previewing:text-(--amber-text)"
        >
            {active ? <Square size={14} fill="currentColor" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
            {label}
        </button>
    );
}
