"use client";

import { audioStore, useAudio } from "@/lib/audio/store";
import type { Chapter, PlayerEpisode } from "@/lib/content/types";
import { formatTime } from "@/components/player/format-time";

/** Chapter rows that load the episode if needed, seek and play. */
export default function ChapterList({ episode, chapters }: { episode: PlayerEpisode; chapters: Chapter[] }) {
    const active = useAudio((s) => {
        if (s.episode?.slug !== episode.slug) return -1;
        let idx = -1;
        chapters.forEach((c, i) => {
            if (s.currentTime >= c.timeSeconds) idx = i;
        });
        return idx;
    });

    return (
        <ol className="divide-y divide-(--hairline) border-y border-(--hairline)">
            {chapters.map((c, i) => (
                <li key={`${c.timeSeconds}-${i}`}>
                    <button
                        type="button"
                        onClick={() => audioStore.getState().load(episode, { startAt: c.timeSeconds, autoplay: true })}
                        aria-current={active === i ? "true" : undefined}
                        className={`flex w-full items-baseline gap-4 py-3 text-left outline-none focus-visible:outline-solid transition-colors hover:bg-abyss/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermilion ${
                            active === i ? "text-vermilion" : "text-(--text)"
                        }`}
                    >
                        <span className="w-14 shrink-0 font-mono text-sm tabular-nums">{formatTime(c.timeSeconds)}</span>
                        <span className="min-w-0 flex-1">{c.label}</span>
                    </button>
                </li>
            ))}
        </ol>
    );
}
