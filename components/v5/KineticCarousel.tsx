"use client";

import { Children, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { clsx } from "clsx";
import { useScroll } from "@/lib/scroll/store";

/** Card widths. Mobile widths leave more than 15% of the screen for the next card's peek. */
const WIDTH = {
    flagship: "w-[68vw] sm:w-[420px] lg:w-[520px]",
    deck: "w-[64vw] sm:w-[300px] lg:w-[340px]",
} as const;

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Kinetic horizontal deck (Embla). Dragging tilts the cards by drag velocity (--velocity, written per
 * frame without React renders), the selected card gets data-active (perimeter beam, full-colour cover),
 * a vermilion rail tracks progress and can be clicked or dragged to scrub.
 *
 * Without JS the viewport is a native scroll-snap row; Embla takes over once mounted.
 * Keyboard: arrow keys inside the region move one card; tabbing to a card scrolls it into place.
 * Reduced motion: no tilt, and API scrolls jump instead of animating.
 */
export default function KineticCarousel({
    label,
    variant = "deck",
    heading,
    children,
    className,
}: {
    /** Accessible name of the carousel region. */
    label: string;
    variant?: keyof typeof WIDTH;
    /** Left side of the control strip (title or season label). */
    heading?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    const slides = Children.toArray(children);
    const count = slides.length;
    const reduced = useScroll((s) => s.reduced);
    const [viewportRef, api] = useEmblaCarousel({ align: "start", containScroll: "keepSnaps", duration: 28 });
    const rootRef = useRef<HTMLElement>(null);
    const fillRef = useRef<HTMLSpanElement>(null);
    const moved = useRef(false);
    const [selected, setSelected] = useState(0);
    const [announce, setAnnounce] = useState("");
    const trackId = useId();
    const ready = Boolean(api);

    useEffect(() => {
        if (!api) return;
        const root = rootRef.current;
        let last = api.scrollProgress();
        let velocity = 0;
        let raf = 0;

        const write = (v: number) => root?.style.setProperty("--velocity", v.toFixed(2));
        const decay = () => {
            velocity *= 0.86;
            if (Math.abs(velocity) < 0.05) {
                velocity = 0;
                write(0);
                raf = 0;
                return;
            }
            write(velocity);
            raf = requestAnimationFrame(decay);
        };
        const onScroll = () => {
            const p = api.scrollProgress();
            if (fillRef.current) fillRef.current.style.transform = `scaleX(${clamp(p, 0, 1)})`;
            if (reduced) {
                last = p;
                return;
            }
            const travel = api.containerNode().scrollWidth - api.rootNode().clientWidth;
            const dx = (p - last) * travel;
            last = p;
            velocity = clamp(velocity * 0.5 + dx * 0.5, -25, 25);
            write(velocity);
            if (!raf) raf = requestAnimationFrame(decay);
        };
        const onSel = () => {
            const i = api.selectedScrollSnap();
            setSelected(i);
            if (moved.current) setAnnounce(`${label}: ${i + 1} of ${count}`);
        };

        api.on("scroll", onScroll).on("select", onSel).on("reInit", onSel).on("reInit", onScroll);
        onScroll();
        return () => {
            api.off("scroll", onScroll).off("select", onSel).off("reInit", onSel).off("reInit", onScroll);
            cancelAnimationFrame(raf);
            write(0);
        };
    }, [api, reduced, label, count]);

    const go = (index: number) => {
        if (!api) return;
        moved.current = true;
        api.scrollTo(clamp(index, 0, count - 1), reduced);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
        if ((e.target as HTMLElement).closest("input, textarea, select")) return;
        if (e.key === "ArrowRight") go(selected + 1);
        else if (e.key === "ArrowLeft") go(selected - 1);
        else return;
        e.preventDefault();
    };

    // Rail scrub: click or drag along the rail to jump to the nearest card.
    const scrub = (e: PointerEvent<HTMLDivElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        go(Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * (count - 1)));
    };

    const arrow =
        "surface-chassis grid size-11 place-items-center text-(--text) transition-colors hover:text-(--life) disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

    return (
        <section
            ref={rootRef}
            aria-roledescription="carousel"
            aria-label={label}
            onKeyDown={onKeyDown}
            className={clsx("kinetic overflow-x-clip", className)}
        >
            <div className="page-container flex items-end justify-between gap-6 px-6 sm:px-10">
                <div className="min-w-0">{heading}</div>
                <div className="flex shrink-0 items-center gap-3">
                    <p className="telemetry text-caption text-(--text-muted)" aria-hidden>
                        <span className="text-(--text)">{pad(selected + 1)}</span> / {pad(count)}
                    </p>
                    {/* Controls need JS; without it the row scrolls natively. */}
                    <div className="flex gap-2 [@media(scripting:none)]:hidden">
                        <button type="button" className={arrow} aria-controls={trackId} aria-label="Previous" disabled={selected === 0} onClick={() => go(selected - 1)}>
                            <span aria-hidden>←</span>
                        </button>
                        <button type="button" className={arrow} aria-controls={trackId} aria-label="Next" disabled={selected >= count - 1} onClick={() => go(selected + 1)}>
                            <span aria-hidden>→</span>
                        </button>
                    </div>
                </div>
            </div>

            <div
                ref={viewportRef}
                data-ready={ready || undefined}
                className="bleed-right mt-6 snap-x snap-mandatory overflow-x-auto pb-2 [perspective:1400px] data-ready:snap-none data-ready:overflow-hidden data-ready:pb-0"
            >
                <div id={trackId} className="flex touch-pan-y gap-4 pr-6 lg:gap-6">
                    {slides.map((slide, i) => (
                        <div
                            key={i}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${i + 1} of ${count}`}
                            data-active={i === selected || undefined}
                            onFocus={(e) => {
                                if (i !== selected && (e.target as HTMLElement).matches(":focus-visible")) go(i);
                            }}
                            className={clsx("kinetic-slide relative shrink-0 snap-start data-active:perimeter-beam", WIDTH[variant])}
                        >
                            {slide}
                        </div>
                    ))}
                </div>
            </div>

            <div className="page-container mt-6 px-6 sm:px-10 [@media(scripting:none)]:hidden">
                <div aria-hidden className="relative h-5 cursor-pointer touch-none" onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    scrub(e);
                }} onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e);
                }}>
                    <span className="absolute inset-x-0 top-1/2 h-px bg-(--rail-track)" />
                    <span ref={fillRef} className="absolute inset-x-0 top-1/2 h-0.5 origin-left -translate-y-px bg-(--rail-fill)" style={{ transform: "scaleX(0)" }} />
                </div>
            </div>

            <p aria-live="polite" className="sr-only">
                {announce}
            </p>
        </section>
    );
}
