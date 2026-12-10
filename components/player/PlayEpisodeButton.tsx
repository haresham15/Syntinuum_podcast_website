"use client";

import { Play } from "lucide-react";
import { audioStore } from "@/lib/audio/store";
import type { PlayerEpisode } from "@/lib/content/types";

/** Loads an episode into the persistent player and starts playback. */
export default function PlayEpisodeButton({ episode, className }: { episode: PlayerEpisode; className?: string }) {
    return (
        <button
            type="button"
            onClick={() => audioStore.getState().load(episode, { autoplay: true })}
            className={
                className ??
                "inline-flex w-fit items-center whitespace-nowrap gap-2 rounded-full bg-amber px-6 py-3 font-bold text-obsidian shadow-lg shadow-amber/20 transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alabaster"
            }
        >
            <Play size={18} fill="currentColor" aria-hidden />
            Play episode
        </button>
    );
}
