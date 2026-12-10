"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, MOTION_OK, useGSAP } from "@/components/scroll/gsap";

/**
 * Slot-machine figure. The server renders `display` as plain text. When the figure scrolls
 * into view (once, motion allowed) each digit becomes a 0-9 reel that rolls to its final
 * value, then the plain text is restored so the DOM always ends on exactly `display`.
 */
export default function CountUp({ display, className }: { display: string; className?: string }) {
    const ref = useRef<HTMLSpanElement>(null);

    useGSAP(
        () => {
            const el = ref.current;
            if (!el) return;
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                ScrollTrigger.create({
                    trigger: el,
                    start: "top 88%",
                    once: true,
                    onEnter: () => {
                        const chars = [...display];
                        const lineH = el.getBoundingClientRect().height || 1;
                        const reels: HTMLElement[] = [];
                        const frag = document.createDocumentFragment();
                        for (const ch of chars) {
                            if (!/\d/.test(ch)) {
                                frag.append(document.createTextNode(ch));
                                continue;
                            }
                            const win = document.createElement("span");
                            win.style.cssText = `display:inline-block;overflow:hidden;height:${lineH}px;line-height:${lineH}px;vertical-align:top`;
                            const reel = document.createElement("span");
                            reel.style.cssText = "display:block;will-change:transform";
                            const target = Number(ch);
                            // 0..9 twice so every digit rolls forward at least a full turn
                            for (let i = 0; i < 20; i++) {
                                const d = document.createElement("span");
                                d.style.cssText = "display:block;height:" + lineH + "px";
                                d.textContent = String(i % 10);
                                reel.append(d);
                            }
                            win.append(reel);
                            win.dataset.to = String(10 + target);
                            reels.push(win);
                            frag.append(win);
                        }
                        el.replaceChildren(frag);
                        const tl = gsap.timeline({
                            onComplete: () => {
                                el.textContent = display;
                            },
                        });
                        reels.forEach((win, i) => {
                            tl.fromTo(
                                win.firstElementChild,
                                { y: 0 },
                                { y: -Number(win.dataset.to) * lineH, duration: 1.2 + i * 0.15, ease: "power3.out" },
                                0,
                            );
                        });
                    },
                });
            });
        },
        { scope: ref, dependencies: [display] },
    );

    return (
        <span ref={ref} className={className}>
            {display}
        </span>
    );
}
