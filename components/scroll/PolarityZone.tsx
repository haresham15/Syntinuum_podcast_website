"use client";

import { useRef, type ReactNode } from "react";
import { DEFAULT_POLARITY, scrollStore, type Polarity } from "@/lib/scroll/store";
import { ScrollTrigger, useGSAP } from "./gsap";

interface ActiveZone {
    key: object;
    polarity: Polarity;
    act?: string;
}

// Zones whose band holds the viewport centre, in the order they became active.
// Adjacent zones can overlap for one update while one leaves and the next enters.
const active: ActiveZone[] = [];

function apply() {
    const top = active[active.length - 1];
    const polarity = top?.polarity ?? DEFAULT_POLARITY;
    const act = [...active].reverse().find((z) => z.act)?.act ?? null;
    document.documentElement.dataset.polarity = polarity;
    const s = scrollStore.getState();
    s.setPolarity(polarity);
    s.setActiveAct(act);
}

function enter(zone: ActiveZone) {
    leave(zone.key, false);
    active.push(zone);
    apply();
}

function leave(key: object, reapply = true) {
    const i = active.findIndex((z) => z.key === key);
    if (i !== -1) active.splice(i, 1);
    if (reapply) apply();
}

/**
 * Marks a stretch of the page as dark or light. While the zone covers the viewport centre,
 * <html data-polarity> takes its polarity, so the page background, text tokens, deck and
 * navbar all flip together (globals.css animates the tokens). Outside every zone the page
 * falls back to dark. Content inside the zone reads the root tokens, so it changes with
 * the page instead of ahead of it; without JS everything stays dark and legible.
 */
export default function PolarityZone({
    polarity,
    act,
    className,
    children,
}: {
    polarity: Polarity;
    /** Act id written to the scroll store's activeAct while this zone is active. */
    act?: string;
    className?: string;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const key = {};
            ScrollTrigger.create({
                trigger: ref.current,
                start: "top center",
                end: "bottom center",
                onToggle: (self) => (self.isActive ? enter({ key, polarity, act }) : leave(key)),
            });
            return () => leave(key);
        },
        { scope: ref, dependencies: [polarity, act], revertOnUpdate: true },
    );

    return (
        <div ref={ref} data-polarity={polarity} data-polarity-zone="" className={className}>
            {children}
        </div>
    );
}
