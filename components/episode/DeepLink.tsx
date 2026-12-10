"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Play } from "lucide-react";
import { audioStore, useAudio } from "@/lib/audio/store";
import type { PlayerEpisode } from "@/lib/content/types";
import { formatTime } from "@/components/player/format-time";

function DeepLinkInner({ episode }: { episode: PlayerEpisode }) {
    const raw = useSearchParams().get("t");
    const t = raw && /^\d+$/.test(raw) ? Number(raw) : null;
    const playingThis = useAudio((s) => s.episode?.slug === episode.slug && s.status === "playing");

    useEffect(() => {
        if (t === null) return;
        audioStore.getState().load(episode, { startAt: t });
    }, [t, episode]);

    if (t === null || playingThis) return null;
    return (
        <button
            type="button"
            onClick={() => audioStore.getState().load(episode, { startAt: t, autoplay: true })}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-amber px-5 py-2.5 font-mono text-sm text-amber focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alabaster"
        >
            <Play size={14} fill="currentColor" aria-hidden />
            Resume at {formatTime(t)}
        </button>
    );
}

/** Reads ?t=NNN, cues the episode there without autoplay and offers a resume button. */
export default function DeepLink({ episode }: { episode: PlayerEpisode }) {
    return (
        <Suspense fallback={null}>
            <DeepLinkInner episode={episode} />
        </Suspense>
    );
}
