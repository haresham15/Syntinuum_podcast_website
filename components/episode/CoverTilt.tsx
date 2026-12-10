"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/** Subtle pointer tilt. Does nothing under prefers-reduced-motion. */
export default function CoverTilt({ children, className }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        const el = ref.current;
        if (!el || e.pointerType !== "mouse" || reduced()) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
    };
    const reset = () => {
        if (ref.current) ref.current.style.transform = "";
    };

    return (
        <div className={className} onPointerMove={onMove} onPointerLeave={reset} style={{ perspective: "900px" }}>
            <div ref={ref} className="will-change-transform motion-safe:transition-transform motion-safe:duration-150">
                {children}
            </div>
        </div>
    );
}
