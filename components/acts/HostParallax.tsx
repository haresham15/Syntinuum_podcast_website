"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/scroll/gsap";

/** Two columns only exist from md up; below that the act stacks and stays still. */
const PARALLAX_QUERY = `${MOTION_OK} and (min-width: 768px)`;

/** The portrait drifts at 0.85x scroll speed and the text column at 1.15x. */
const SPEED_IMG = 0.85;
const SPEED_TEXT = 1.15;
/** Cap on the drift in px, so a tall viewport never pushes a column into the neighbouring act (section padding is 160px). */
const MAX_OFFSET = 120;

/**
 * Act 6 parallax. Transform-only, scrubbed by one ScrollTrigger per column over the time the section
 * crosses the viewport; the offset is zero when the section is centred, so the settled layout is the
 * server layout. No React state per frame. Reduced motion never runs the matchMedia block.
 */
export default function HostParallax({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(PARALLAX_QUERY, () => {
                const root = ref.current;
                if (!root) return;
                const q = gsap.utils.selector(root);
                const img = q("[data-par='img']")[0];
                const text = q("[data-par='text']")[0];
                if (!img || !text) return;
                // Scroll distance while the section crosses the viewport: viewport height + section height.
                const travel = () => window.innerHeight + root.offsetHeight;
                const offset = (speed: number) => Math.min((Math.abs(1 - speed) * travel()) / 2, MAX_OFFSET);
                const scrollTrigger = { trigger: root, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true };
                gsap.fromTo(
                    img,
                    { y: () => -offset(SPEED_IMG) },
                    { y: () => offset(SPEED_IMG), ease: "none", scrollTrigger },
                );
                gsap.fromTo(
                    text,
                    { y: () => offset(SPEED_TEXT) },
                    { y: () => -offset(SPEED_TEXT), ease: "none", scrollTrigger },
                );
            });
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}
