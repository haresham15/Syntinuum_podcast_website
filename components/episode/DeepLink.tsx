"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Play } from "lucide-react";
import { audioStore, useAudio } from "@/lib/audio/store";
import type { PlayerEpisode } from "@/lib/content/types";
import { formatTime } from "@/components/player/format-time";

function DeepLinkInner({ episode }: { episode: PlayerEpisode }) {
    const raw = useSearchParams().get("t");
    const t = raw && /^\d+$/.test(raw) ? Math.min(Number(raw), Math.floor(episode.durationSeconds)) : null;
    // Hidden once this episode plays, or once the listener has moved away from the linked time.
    const settled = useAudio((s) => s.episode?.slug === episode.slug && t !== null && (s.status === "playing" || Math.abs(s.currentTime - t) > 2));

    useEffect(() => {
        if (t === null) return;
        const s = audioStore.getState();
        // Never interrupt anything that is playing; the Resume button covers that case.
        if (s.status === "playing" || s.status === "loading") return;
        s.load(episode, { startAt: t });
    }, [t, episode]);

    if (t === null || settled) return null;
    return (
        <button
            type="button"
            onClick={() => audioStore.getState().load(episode, { startAt: t, autoplay: true })}
            className="inline-flex w-fit items-center gap-2 rounded-[2px] border border-vermilion px-5 py-2.5 font-mono text-sm text-vermilion focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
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
