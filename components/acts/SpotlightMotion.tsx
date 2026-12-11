"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, MOTION_OK, useGSAP } from "@/components/scroll/gsap";

/** The sticky stage exists only from md up with motion allowed (see Act4Spotlight). */
const STAGE_QUERY = `${MOTION_OK} and (min-width: 768px)`;

/**
 * Act 4 cover crossfade. One ScrollTrigger over the episode list (no pin): the block at the viewport
 * centre gets its cover layer, caption and tick marked `data-on`, and CSS crossfades them.
 * The server HTML already marks the first episode, so without JS the stage shows the newest cover.
 * Sprint 4 replaces the crossfade inside `data-canvas-slot="spotlight"` with a shader.
 */
export default function SpotlightMotion({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(STAGE_QUERY, () => {
                const root = ref.current;
                if (!root) return;
                const q = gsap.utils.selector(root);
                const stage = q("[data-spot-stage]")[0] as HTMLElement | undefined;
                const blocks = q("[data-spot-block]") as HTMLElement[];
                const end = q("[data-spot-end]")[0] as HTMLElement | undefined;
                if (!stage || !blocks.length) return;

                const show = (slug: string) => {
                    if (stage.dataset.active === slug) return;
                    stage.dataset.active = slug;
                    for (const el of q("[data-spot]") as HTMLElement[]) el.toggleAttribute("data-on", el.dataset.spot === slug);
                };

                // One trigger over the episode list. On every update (and refresh) the block holding the
                // viewport centre wins, so jumps (anchors, End key, restored scroll) land on the right cover too.
                const sync = () => {
                    const mid = window.innerHeight / 2;
                    let current = blocks[0];
                    for (const b of blocks) if (b.getBoundingClientRect().top <= mid) current = b;
                    show(current.dataset.spotBlock!);
                    // Past the last episode (the nominate card holds the centre): fade the stage out.
                    const done = !!end && end.getBoundingClientRect().top <= mid;
                    if (done !== stage.hasAttribute("data-done")) stage.toggleAttribute("data-done", done);
                };
                ScrollTrigger.create({
                    trigger: blocks[0].parentElement,
                    start: "top center",
                    end: "bottom center",
                    onUpdate: sync,
                    onRefresh: sync,
                });
                return () => stage.removeAttribute("data-done");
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
