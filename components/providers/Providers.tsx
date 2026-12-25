"use client";

import type { ReactNode } from "react";
import AudioEngine from "@/components/player/AudioEngine";
import PlayerDeck from "@/components/player/PlayerDeck";
import SmoothScroll from "@/components/scroll/SmoothScroll";
import CommandPalette, { type PaletteEpisode } from "@/components/layout/CommandPalette";
import ShortcutSheet from "@/components/layout/ShortcutSheet";

/**
 * Client-side app shell for the root layout. Keeps layout.tsx a server component.
 * The scroll engine, audio engine, player deck, and quick tuner live for the whole session.
 */
export default function Providers({
    children,
    paletteEpisodes,
}: {
    children: ReactNode;
    paletteEpisodes: PaletteEpisode[];
}) {
    return (
        <>
            {children}
            {/* After the page: its route layout effect runs once the page's ScrollTriggers exist. */}
            <SmoothScroll />
            <PlayerDeck />
            <AudioEngine />
            <CommandPalette episodes={paletteEpisodes} />
            <ShortcutSheet />
        </>
    );
}
