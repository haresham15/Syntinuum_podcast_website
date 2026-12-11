"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/components/scroll/gsap";
import { heroSignal } from "@/lib/hero/signal";

const noSubscribe = () => () => {};

/**
 * Motion for the Act 1 hero. Wraps server-rendered markup and only enhances it.
 * - First load: the cold open is CSS (globals.css .hero-rise / .hero-fade), so the headline
 *   paints with the HTML. Nothing here hides or splits it before the reader scrolls.
 * - Client navigation back to /: hydration is long done, so the SplitText mask reveal plays
 *   instead (0.7s), then the split reverts to plain text.
 * - Pinned dolly: the stage pins for one viewport; the wordmark's letters spread apart by
 *   transform (about 0.6em each) while the wordmark and tagline dissolve, and the supporting
 *   line, visible at rest, rises into the cleared space.
 * Reduced motion gets none of it: the matchMedia block never runs and the CSS animations
 * are behind prefers-reduced-motion: no-preference.
 */
export default function HeroStage({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    // false while hydrating server HTML (first load); true when mounted by a client navigation.
    const mountedByClient = useSyncExternalStore(noSubscribe, () => true, () => false);
    const [clientMount] = useState(mountedByClient); // the first render's answer; later renders say true

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const stage = ref.current;
                if (!stage) return;
                const q = gsap.utils.selector(stage);
                const wordmark = q("[data-hero='wordmark']")[0] as HTMLElement | undefined;
                const rise = q("[data-hero='rise']")[0] as HTMLElement | undefined;
                const dissolve = q("[data-hero='dissolve']")[0] as HTMLElement | undefined;
                if (!wordmark || !rise || !dissolve) return;

                // Scroll progress through the pin, taken from the ScrollTrigger itself: refresh renders
                // the timeline at its end to measure, which must not split or spread the letters.
                const dolly = { s: 0 };
                let split: SplitText | null = null;
                let setters: ((x: number) => void)[] = [];
                const adopt = (s: SplitText) => {
                    split = s;
                    setters = (s.masks.length ? s.masks : s.chars).map((el) => gsap.quickSetter(el, "x", "px") as (x: number) => void);
                };

                if (clientMount) {
                    // The CSS cold open is for server HTML; here the mask reveal replaces it.
                    gsap.set(q(".hero-rise, .hero-fade"), { animation: "none" });
                    adopt(SplitText.create(wordmark, { type: "chars", mask: "chars", charsClass: "hero-char" }));
                    gsap.timeline({
                        onComplete: () => {
                            if (dolly.s > 0) return; // already spreading: keep the split it is moving
                            split?.revert();
                            split = null;
                            setters = [];
                        },
                    })
                        .from(split!.chars, { yPercent: 115, duration: 0.5, ease: "expo.out", stagger: 0.022 })
                        .from(q("[data-hero='tagline']"), { opacity: 0, duration: 0.25, ease: "power1.out" }, 0.45);
                }

                // At the top ScrollTrigger can report a sub-pixel progress (1e-6); treat that as rest.
                const follow = (progress: number) => {
                    dolly.s = progress < 0.001 ? 0 : progress;
                    heroSignal.dolly = dolly.s;
                    spread();
                };

                // Letters are split only once the dolly moves, so the headline keeps its kerning at rest.
                const spread = () => {
                    if (dolly.s > 0 && !split) adopt(SplitText.create(wordmark, { type: "chars", charsClass: "hero-char" }));
                    const step = dolly.s * 0.63 * parseFloat(getComputedStyle(wordmark).fontSize);
                    setters.forEach((set, i) => set(i * step));
                };

                gsap.timeline({
                    scrollTrigger: {
                        trigger: stage,
                        start: "top top",
                        end: "+=100%",
                        pin: true,
                        scrub: true,
                        invalidateOnRefresh: true,
                        onUpdate: (self) => follow(self.progress),
                        onRefresh: (self) => follow(self.progress),
                    },
                })
                    .to(dissolve, { opacity: 0, ease: "none", duration: 1 }, 0)
                    // The tagline sits where the supporting line will pass: clear it before the rise starts.
                    // fromTo, because the client-side intro may still hold it at opacity 0 when this is built.
                    .fromTo(q("[data-hero='tagline']"), { opacity: 1 }, { opacity: 0, ease: "none", duration: 0.35, immediateRender: false }, 0)
                    // Rise into the wordmark's place. Both share the stage as offsetParent (the wordmark's
                    // own wrapper can be transformed by the CSS cold open, so it is not measured directly).
                    .to(rise, { y: () => dissolve.offsetTop - rise.offsetTop, ease: "none", duration: 0.65 }, 0.35);

                return () => {
                    heroSignal.dolly = 0;
                    split?.revert();
                };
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
