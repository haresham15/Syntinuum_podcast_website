"use client";

import { useRef, type ReactNode } from "react";

/**
 * Writes the pointer position as --mx / --my (px, relative to the element) for a CSS spotlight.
 * Fine pointers only; children style themselves from the variables, and reduced motion is handled
 * in their CSS. No React state per move.
 */
export default function PointerSpotlight({ className, children }: { className?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    return (
        <div
            ref={ref}
            className={className}
            onPointerMove={(e) => {
                if (e.pointerType !== "mouse" || !ref.current) return;
                const r = ref.current.getBoundingClientRect();
                ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
                ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
            }}
        >
            {children}
        </div>
    );
}
