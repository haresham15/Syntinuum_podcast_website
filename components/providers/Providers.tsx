"use client";

import type { ReactNode } from "react";
import AudioEngine from "@/components/player/AudioEngine";
import PlayerDeck from "@/components/player/PlayerDeck";
import type { PlayerEpisode } from "@/lib/content/types";

/**
 * Client-side app shell for the root layout. Keeps layout.tsx a server component.
 * The audio engine and player deck render after the page content and live for the whole session.
 */
export default function Providers({ children, catalog }: { children: ReactNode; catalog: PlayerEpisode[] }) {
    return (
        <>
            {children}
            <PlayerDeck catalog={catalog} />
            <AudioEngine />
        </>
    );
}
