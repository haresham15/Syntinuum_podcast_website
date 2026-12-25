"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/** Subtle pointer tilt with an optical glass specular sheen. Does nothing under prefers-reduced-motion. */
export default function CoverTilt({ children, className }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const sheenRef = useRef<HTMLDivElement>(null);
    const mqRef = useRef<MediaQueryList | null>(null);

    const isReduced = () => {
        if (!mqRef.current) mqRef.current = window.matchMedia("(prefers-reduced-motion: reduce)");
        return mqRef.current.matches;
    };

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        const el = ref.current;
        if (!el || e.pointerType !== "mouse" || isReduced()) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg)`;
        if (sheenRef.current) {
            sheenRef.current.style.opacity = "1";
            sheenRef.current.style.background = `radial-gradient(240px circle at ${((x + 0.5) * 100).toFixed(1)}% ${((y + 0.5) * 100).toFixed(1)}%, color-mix(in oklch, var(--color-ink) 14%, transparent), transparent 70%)`;
        }
    };
    const reset = () => {
        if (ref.current) ref.current.style.transform = "";
        if (sheenRef.current) sheenRef.current.style.opacity = "0";
    };

    return (
        <div className={className} onPointerMove={onMove} onPointerLeave={reset} style={{ perspective: "900px" }}>
            <div ref={ref} className="relative will-change-transform motion-safe:transition-transform motion-safe:duration-150">
                {children}
                <div
                    ref={sheenRef}
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-0 motion-safe:transition-opacity motion-safe:duration-300"
                />
            </div>
        </div>
    );
}
