"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import HelixPoster from "./HelixPoster";
import { useHeroTier } from "./useHeroTier";
import HearPreviewButton from "@/components/acts/HearPreviewButton";
import { heroSignal } from "@/lib/hero/signal";
import { playFoley } from "@/lib/audio/foley";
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
 * Right half of the hero: the broadcast-valve sculpture framed cleanly in an optical chamber
 * (SVG poster first, WebGL when the device can take it) with its machined base and vermilion
 * calibration ring fully visible above the Featured Transmission HUD.
 * Clicking the sculpture sends a green-to-blue shockwave up the helix and advances the episode.
 */
export default function HeroSculpture({ featured }: { featured: FeaturedTransmission[] }) {
    const tier = useHeroTier();
    const [canvasReady, setCanvasReady] = useState(false);
    const [index, setIndex] = useState(0);
    const [pulsing, setPulsing] = useState(false);
    const timerRef = useRef<number | null>(null);
    const dragRef = useRef<{ active: boolean; moved: boolean; x: number; y: number }>({
        active: false,
        moved: false,
        x: 0,
        y: 0,
    });
    const current = featured[index];

    useEffect(() => {
        return () => {
            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
            heroSignal.dragging = false;
            heroSignal.dragYaw = 0;
            heroSignal.dragPitch = 0;
        };
    }, []);

    if (!current) return null;

    const next = () => {
        heroSignal.shockAt = performance.now();
        playFoley("pulse");
        setIndex((i) => (i + 1) % featured.length);
        setPulsing(true);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setPulsing(false), 650);
    };

    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

    return (
        <div className="relative flex h-full flex-col gap-2.5 lg:-mt-10">
            {/* Optical chamber stage: entire bulb + machined base + vermilion ring visible above the fold */}
            <div className="relative min-h-[24rem] flex-1 sm:min-h-[27rem] lg:min-h-[25rem]">
                {/* Subtle studio registration reticle (pure hairline corners, zero clutter) */}
                <div aria-hidden className="pointer-events-none absolute inset-x-4 inset-y-1 hidden sm:block">
                    <span className={`absolute top-0 left-0 h-3 w-3 border-t border-l transition-colors duration-300 ${pulsing ? "border-(--life)" : "border-(--structure)/55"}`} />
                    <span className={`absolute top-0 right-0 h-3 w-3 border-t border-r transition-colors duration-300 ${pulsing ? "border-(--life)" : "border-(--structure)/55"}`} />
                    <span className={`absolute bottom-0 left-0 h-3 w-3 border-b border-l transition-colors duration-300 ${pulsing ? "border-(--life)" : "border-(--structure)/55"}`} />
                    <span className={`absolute bottom-0 right-0 h-3 w-3 border-b border-r transition-colors duration-300 ${pulsing ? "border-(--life)" : "border-(--structure)/55"}`} />
                    <span className="telemetry absolute top-1 left-4 text-[10px] tracking-[0.14em] text-(--text-muted)">
                        OPTIC_VALVE // 01
                    </span>
                    <span className="telemetry absolute top-1 right-4 text-[10px] tracking-[0.14em] text-(--text-muted)">
                        {pulsing ? (
                            <span className="text-(--life)">PULSE_TX</span>
                        ) : tier === "webgl" && canvasReady ? (
                            "WEBGL_3D"
                        ) : (
                            "VECTOR_REF"
                        )}
                    </span>
                    <span className="telemetry absolute bottom-1 left-4 text-[10px] tracking-[0.14em] text-(--text-muted)">
                        DRAG / CLICK TO PULSE
                    </span>
                    <span className="telemetry absolute right-4 bottom-1 text-[10px] tracking-[0.14em] text-(--text-muted)">
                        360° BOROSILICATE
                    </span>
                </div>

                {/* Matte darkroom chamber: all illumination originates inside the 3D valve */}

                <HelixPoster
                    className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${canvasReady ? "opacity-0" : "opacity-100"}`}
                />
                {tier === "webgl" && (
                    <div className={`absolute inset-0 transition-opacity duration-700 ${canvasReady ? "opacity-100" : "opacity-0"}`}>
                        <HelixCanvas
                            onReady={() => setCanvasReady(true)}
                            onContextLost={() => setCanvasReady(false)}
                            onContextRestored={() => setCanvasReady(true)}
                        />
                    </div>
                )}
                <button
                    type="button"
                    onClick={() => {
                        if (dragRef.current.moved) {
                            dragRef.current.moved = false;
                            return;
                        }
                        next();
                    }}
                    onPointerDown={(e) => {
                        if (e.button !== 0 && e.pointerType === "mouse") return;
                        dragRef.current = { active: true, moved: false, x: e.clientX, y: e.clientY };
                        heroSignal.dragging = false;
                        e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                        const d = dragRef.current;
                        if (!d.active) return;
                        const dx = e.clientX - d.x;
                        const dy = e.clientY - d.y;
                        if (!d.moved && Math.hypot(dx, dy) > 5) {
                            d.moved = true;
                            heroSignal.dragging = true;
                        }
                        if (d.moved) {
                            heroSignal.dragYaw = clamp(dx * 0.0085, -0.9, 0.9);
                            heroSignal.dragPitch = clamp(dy * 0.004, -0.35, 0.35);
                        }
                    }}
                    onPointerUp={(e) => {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                        dragRef.current.active = false;
                        heroSignal.dragging = false;
                        heroSignal.dragYaw = 0;
                        heroSignal.dragPitch = 0;
                    }}
                    onPointerCancel={(e) => {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                        dragRef.current.active = false;
                        dragRef.current.moved = false;
                        heroSignal.dragging = false;
                        heroSignal.dragYaw = 0;
                        heroSignal.dragPitch = 0;
                    }}
                    onLostPointerCapture={() => {
                        dragRef.current.active = false;
                        dragRef.current.moved = false;
                        heroSignal.dragging = false;
                        heroSignal.dragYaw = 0;
                        heroSignal.dragPitch = 0;
                    }}
                    aria-label="Drag to rotate or click to pulse the signal and show the next featured transmission"
                    className={`absolute inset-[6%_16%_4%] cursor-grab touch-pan-y rounded-[2px] active:cursor-grabbing ${focusRing}`}
                />
            </div>

            <article
                aria-labelledby="featured-title"
                className="surface-glass-hud relative z-10 p-4 sm:mx-4 sm:p-5 lg:mx-0"
            >
                <div aria-live="polite" aria-atomic="true">
                    <div className="flex items-center justify-between gap-4">
                        <p className="telemetry text-caption text-(--text-muted)">
                            FEATURED_TRANSMISSION <span className="text-(--structure)">{"//"}</span>{" "}
                            <span className="text-(--catalyst)">{current.code}</span>
                        </p>
                        <p className="telemetry text-caption text-(--text-muted)" aria-hidden>
                            {String(index + 1).padStart(2, "0")} / {String(featured.length).padStart(2, "0")}
                        </p>
                    </div>
                    <h2 id="featured-title" className="mt-2.5 font-sans text-card-title font-semibold text-(--text)">
                        <Link href={`/episodes/${current.episode.slug}`} className={`transition-colors hover:text-(--life) ${focusRing}`}>
                            {current.episode.title}
                        </Link>
                    </h2>
                    <p className="mt-1 text-caption text-(--text-muted)">{current.episode.guestNames}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <HearPreviewButton episode={current.episode} startAt={current.hookStartSeconds} variant="secondary" />
                    <button
                        type="button"
                        onClick={next}
                        className={`telemetry surface-chassis inline-flex min-h-11 items-center gap-2 px-4 text-caption text-(--text) transition-colors hover:text-(--life) ${focusRing}`}
                    >
                        NEXT <span aria-hidden>→</span>
                    </button>
                </div>
            </article>
        </div>
    );
}
