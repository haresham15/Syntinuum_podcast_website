"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, MOTION_OK, useGSAP } from "@/components/scroll/gsap";

const MAX_SKEW = 8;

/** Skews its bands with scroll velocity (clamped to +-8deg) and eases back to 0 when scrolling stops. */
export default function BandSkew({ children, className }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const el = ref.current;
            if (!el) return;
            // Pause the CSS marquee while the bands are offscreen (attribute toggle, no React state).
            const st = ScrollTrigger.create({
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                onToggle: (self) => el.toggleAttribute("data-offscreen", !self.isActive),
            });
            el.toggleAttribute("data-offscreen", !st.isActive);
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const bands = gsap.utils.toArray<HTMLElement>("[data-band]", el);
                const skewTo = (v: number) => gsap.to(bands, { skewX: v, duration: 0.4, ease: "power3.out", overwrite: true });
                const settle = gsap.delayedCall(0.12, () => {
                    gsap.to(bands, { skewX: 0, duration: 0.8, ease: "power3.out", overwrite: true });
                });
                ScrollTrigger.create({
                    trigger: el,
                    start: "top bottom",
                    end: "bottom top",
                    onUpdate: (self) => {
                        skewTo(gsap.utils.clamp(-MAX_SKEW, MAX_SKEW, self.getVelocity() / -300));
                        settle.restart(true);
                    },
                });
                return () => gsap.set(bands, { clearProps: "transform" });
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
