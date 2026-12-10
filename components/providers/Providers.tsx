"use client";

import type { ReactNode } from "react";
import AudioEngine from "@/components/player/AudioEngine";

/**
 * Client-side app shell for the root layout. Keeps layout.tsx a server component.
 * The audio engine renders after the page content and lives for the whole session.
 */
export default function Providers({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <AudioEngine />
        </>
    );
}
