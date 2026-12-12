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
            const restore = () => {
                el.textContent = display;
                el.removeAttribute("role");
                el.removeAttribute("aria-label");
            };
            let rolled = false;
            let tl: gsap.core.Timeline | null = null;
            mm.add(MOTION_OK, () => {
                ScrollTrigger.create({
                    trigger: el,
                    start: "top 88%",
                    once: true,
                    onEnter: () => {
                        if (rolled) return;
                        rolled = true;
                        const chars = [...display];
                        // The line box (leading-none = 1em), not the taller inline content area: cells then sit on the same
                        // baseline as the static K, + and . around them.
                        const lineH = parseFloat(getComputedStyle(el).lineHeight) || el.getBoundingClientRect().height || 1;
                        const reels: HTMLElement[] = [];
                        el.setAttribute("role", "img");
                        el.setAttribute("aria-label", display);
                        const frag = document.createDocumentFragment();
                        for (const ch of chars) {
                            if (!/\d/.test(ch)) {
                                frag.append(document.createTextNode(ch));
                                continue;
                            }
                            const win = document.createElement("span");
                            win.setAttribute("aria-hidden", "true");
                            win.style.cssText = `display:inline-block;overflow:hidden;height:${lineH}px;line-height:${lineH}px;vertical-align:top`;
                            const reel = document.createElement("span");
                            reel.style.cssText = "display:block;will-change:transform";
                            const target = Number(ch);
                            // 0..9 twice so every digit rolls forward at least a full turn
                            for (let i = 0; i < 20; i++) {
                                const d = document.createElement("span");
                                d.style.cssText = `display:block;height:${lineH}px;line-height:${lineH}px`;
                                d.textContent = String(i % 10);
                                reel.append(d);
                            }
                            win.append(reel);
                            win.dataset.to = String(10 + target);
                            reels.push(win);
                            frag.append(win);
                        }
                        el.replaceChildren(frag);
                        const roll = gsap.timeline({
                            onComplete: () => restore(),
                        });
                        tl = roll;
                        reels.forEach((win, i) => {
                            roll.fromTo(
                                win.firstElementChild,
                                { y: 0 },
                                { y: -Number(win.dataset.to) * lineH, duration: 1.2 + i * 0.15, ease: "power3.out" },
                                0,
                            );
                        });
                    },
                });
                return () => {
                    tl?.kill();
                    tl = null;
                    if (el.querySelector("[aria-hidden]")) restore();
                };
            });
        },
        { scope: ref, dependencies: [display] },
    );

    return (
        <span ref={ref} className={`inline-block ${className ?? ""}`}>
            {display}
        </span>
    );
}
