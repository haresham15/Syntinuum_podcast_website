"use client";

import { useEffect, useRef, type RefObject } from "react";
import { audioStore } from "@/lib/audio/store";
import { getEnvelope, type Envelope } from "@/lib/audio/envelope";

/** How fast the ref eases toward the target (per second); hides the idle/play switch. */
const EASE_PER_SECOND = 6;

/**
 * Returns a ref whose `.current` holds the playback envelope, updated every
 * animation frame from the audio store. Read it inside R3F `useFrame`; it never
 * causes a React re-render.
 *
 * Time runs on the frame clock (scaled by playback rate while playing), not on the
 * store's currentTime, which only updates ~4x/s and would make the motion step.
 */
export function useEnvelopeRef(): RefObject<Envelope> {
    const ref = useRef<Envelope>({ level: 0, bass: 0, mid: 0 });

    useEffect(() => {
        let raf = 0;
        let last = performance.now();
        let clock = 0;
        const out = ref.current;

        const tick = (now: number) => {
            const dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            const { status, episode, rate } = audioStore.getState();
            const playing = status === "playing";
            clock += dt * (playing ? rate : 1);
            const target = getEnvelope(clock, playing, episode?.slug ?? "");
            const k = 1 - Math.exp(-EASE_PER_SECOND * dt);
            out.level += (target.level - out.level) * k;
            out.bass += (target.bass - out.bass) * k;
            out.mid += (target.mid - out.mid) * k;
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, []);

    return ref;
}
