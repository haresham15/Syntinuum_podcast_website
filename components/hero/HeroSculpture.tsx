"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import HelixPoster from "./HelixPoster";
import { useHeroTier } from "./useHeroTier";
import HearPreviewButton from "@/components/acts/HearPreviewButton";
import { heroSignal } from "@/lib/hero/signal";
import type { PlayerEpisode } from "@/lib/content/types";

const HelixCanvas = dynamic(() => import("./HelixCanvas"), { ssr: false });

export interface FeaturedTransmission {
    episode: PlayerEpisode;
    /** "S03 · EP_04" */
    code: string;
    hookStartSeconds: number;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

/**
 * Right half of the hero: the sculpture (SVG poster first, WebGL when the device can take it) and
 * the Featured Transmission card. Clicking the sculpture sends a green-to-blue pulse up the helix
 * and moves the card to the next Season 3 episode.
 */
export default function HeroSculpture({ featured }: { featured: FeaturedTransmission[] }) {
    const tier = useHeroTier();
    const [canvasReady, setCanvasReady] = useState(false);
    const [index, setIndex] = useState(0);
    const current = featured[index];
    if (!current) return null;

    const next = () => {
        heroSignal.shockAt = performance.now();
        setIndex((i) => (i + 1) % featured.length);
    };

    return (
        <div className="relative flex h-full min-h-[26rem] flex-col sm:min-h-[32rem] lg:min-h-0">
            <div className="relative flex-1">
                <HelixPoster
                    className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${canvasReady ? "opacity-0" : "opacity-100"}`}
                />
                {tier === "webgl" && (
                    <div className={`absolute inset-0 transition-opacity duration-700 ${canvasReady ? "opacity-100" : "opacity-0"}`}>
                        <HelixCanvas onReady={() => setCanvasReady(true)} />
                    </div>
                )}
                <button
                    type="button"
                    onClick={next}
                    aria-label="Pulse the signal: show the next featured transmission"
                    className={`absolute inset-[12%_22%_8%] cursor-pointer rounded-[2px] ${focusRing}`}
                />
            </div>

            <article
                aria-labelledby="featured-title"
                aria-live="polite"
                className="surface-glass-hud relative z-10 -mt-16 p-5 sm:mx-6 lg:mx-0"
            >
                <div className="flex items-center justify-between gap-4">
                    <p className="telemetry text-caption text-(--text-muted)">
                        FEATURED_TRANSMISSION <span className="text-(--structure)">{"//"}</span>{" "}
                        <span className="text-(--catalyst)">{current.code}</span>
                    </p>
                    <p className="telemetry text-caption text-(--text-muted)" aria-hidden>
                        {String(index + 1).padStart(2, "0")} / {String(featured.length).padStart(2, "0")}
                    </p>
                </div>
                <h2 id="featured-title" className="mt-3 font-sans text-card-title font-semibold text-(--text)">
                    <Link href={`/episodes/${current.episode.slug}`} className={`hover:text-(--life) ${focusRing}`}>
                        {current.episode.title}
                    </Link>
                </h2>
                <p className="mt-1 text-caption text-(--text-muted)">{current.episode.guestNames}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <HearPreviewButton episode={current.episode} startAt={current.hookStartSeconds} variant="secondary" />
                    <button
                        type="button"
                        onClick={next}
                        className={`telemetry surface-chassis inline-flex min-h-11 items-center gap-2 px-4 text-caption text-(--text) hover:text-(--life) ${focusRing}`}
                    >
                        NEXT <span aria-hidden>→</span>
                    </button>
                </div>
            </article>
        </div>
    );
}
