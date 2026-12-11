"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/scroll/gsap";

/**
 * Motion for the Act 3 era morph. The server HTML is a vertical stack of the three eras, which is
 * also what reduced motion and no-JS readers get. With motion allowed, `data-mode="pin"` on the
 * root switches the CSS to one horizontal row (see the group-data variants in Act3Manifesto), the
 * stage pins for exactly the track's overflow, and scrolling moves the row sideways while the rail
 * fills and the backdrop word changes from "Adapt" to "Syntinuum" as the last era arrives.
 */
export default function EraMorph({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const root = ref.current;
                if (!root) return;
                const q = gsap.utils.selector(root);
                const stage = q("[data-era='stage']")[0] as HTMLElement | undefined;
                const track = q("[data-era='track']")[0] as HTMLElement | undefined;
                if (!stage || !track) return;

                root.dataset.mode = "pin"; // applies synchronously, before the trigger measures
                const distance = () => Math.max(0, track.offsetWidth - stage.clientWidth);

                gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: {
                        trigger: stage,
                        start: "top top",
                        end: () => `+=${distance()}`,
                        pin: true,
                        // Hold the stage with a transform, not position: fixed. Lenis drives the scroll from the
                        // GSAP ticker, so the transform lands in the same frame, and Chrome doesn't count the
                        // fixed/static swap at the pin's ends as a layout shift (it measured CLS 1.9 here).
                        pinType: "transform",
                        scrub: true,
                        invalidateOnRefresh: true,
                    },
                })
                    .to(track, { x: () => -distance(), duration: 1 }, 0)
                    .fromTo(q("[data-era='fill']"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
                    .fromTo(q("[data-era-word='adapt']"), { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.6)
                    .fromTo(q("[data-era-word='syntinuum']"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.68)
                    // The bulb wireframe fills into glass as the Syntinuum era arrives.
                    .fromTo(q("[data-era-glass]"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.62);

                return () => {
                    delete root.dataset.mode;
                };
            });
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className={`group/era ${className ?? ""}`}>
            {children}
        </div>
    );
}
