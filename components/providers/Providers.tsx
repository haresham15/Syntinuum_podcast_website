"use client";

import type { ReactNode } from "react";
import AudioEngine from "@/components/player/AudioEngine";
import PlayerDeck from "@/components/player/PlayerDeck";
import SmoothScroll from "@/components/scroll/SmoothScroll";

/**
 * Client-side app shell for the root layout. Keeps layout.tsx a server component.
 * The scroll engine, audio engine and player deck live for the whole session.
 */
export default function Providers({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            {/* After the page: its route layout effect runs once the page's ScrollTriggers exist. */}
            <SmoothScroll />
            <PlayerDeck />
            <AudioEngine />
        </>
    );
}
