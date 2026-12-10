"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/components/scroll/gsap";

/**
 * Word-by-word read-along for the Act 3 manifesto. The server HTML paints the statement at full
 * opacity; with motion allowed, the `[data-manifesto]` text is split into words that scrub from
 * 15% to full opacity as the paragraph crosses the viewport. Reduced motion never runs the
 * matchMedia block, so the text stays whole and opaque.
 */
export default function ManifestoScrub({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const text = ref.current?.querySelector<HTMLElement>("[data-manifesto]");
                if (!text) return;
                const split = SplitText.create(text, { type: "words", wordsClass: "manifesto-word" });
                gsap.fromTo(
                    split.words,
                    { opacity: 0.15 },
                    {
                        opacity: 1,
                        ease: "none",
                        stagger: 0.1,
                        scrollTrigger: { trigger: text, start: "top 80%", end: "bottom 55%", scrub: true },
                    },
                );
                return () => split.revert();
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
