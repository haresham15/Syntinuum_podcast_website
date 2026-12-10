"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/components/scroll/gsap";

/**
 * Motion for the Act 1 hero. Wraps server-rendered markup and only enhances it:
 * - cold open (0.7s): the wordmark's letters rise out of a mask, then the tagline fades in;
 * - pinned dolly: the stage pins for one viewport while the wordmark's tracking opens to
 *   0.6em and dissolves, and the supporting line rises into place.
 * Reduced motion gets neither: the matchMedia block never runs and the CSS gate in
 * globals.css (`.js [data-reveal]`) only hides text when motion is allowed.
 */
export default function HeroStage({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const stage = ref.current;
                if (!stage) return;
                const q = gsap.utils.selector(stage);
                const wordmark = q("[data-hero='wordmark']")[0];
                const tagline = q("[data-hero='tagline']");
                const rise = q("[data-hero='rise']");
                if (!wordmark) return;

                // Already visible means the CSS failsafe fired (slow bundle): replaying the intro would flash.
                const gated = getComputedStyle(wordmark).visibility === "hidden";
                gsap.set(q("[data-reveal]"), { visibility: "visible" });
                if (gated) {
                    const split = SplitText.create(wordmark, { type: "chars", mask: "chars", charsClass: "hero-char" });
                    gsap.timeline({ onComplete: () => split.revert() })
                        .from(split.chars, { yPercent: 115, duration: 0.5, ease: "expo.out", stagger: 0.022 })
                        .from(tagline, { opacity: 0, duration: 0.25, ease: "power1.out" }, 0.45);
                }

                gsap.timeline({
                    scrollTrigger: { trigger: stage, start: "top top", end: "+=100%", pin: true, scrub: true },
                })
                    .fromTo(wordmark, { letterSpacing: "-0.03em", opacity: 1 }, { letterSpacing: "0.6em", opacity: 0, ease: "none", duration: 1 }, 0)
                    .fromTo(rise, { yPercent: 80, opacity: 0 }, { yPercent: 0, opacity: 1, ease: "none", duration: 0.65 }, 0.35);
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
