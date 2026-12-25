"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { audioStore, useAudio } from "@/lib/audio/store";
import { getPeaks } from "@/lib/audio/waveform";
import { formatTime } from "./format-time";

const BAR = 3;
const GAP = 2;

/** Canvas waveform that doubles as the seek slider. */
export default function WaveformScrubber({ slug, size: variant = "deck" }: { slug: string; size?: "deck" | "lg" }) {
    const currentTime = useAudio((s) => s.currentTime);
    const duration = useAudio((s) => s.duration);
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [size, setSize] = useState({ w: 0, h: 0, dpr: 1 });
    const [hover, setHover] = useState<number | null>(null);
    const dragging = useRef(false);
    const colors = useRef({ life: "#17e8d9", structure: "#058490", head: "#ff3b1d", muted: "#8a9bb8" });
    const pendingSeek = useRef<number | null>(null);
    const raf = useRef(0);

    const queueSeek = (t: number) => {
        pendingSeek.current = t;
        if (raf.current) return;
        raf.current = requestAnimationFrame(() => {
            raf.current = 0;
            flushSeek();
        });
    };
    const flushSeek = () => {
        if (raf.current) {
            cancelAnimationFrame(raf.current);
            raf.current = 0;
        }
        if (pendingSeek.current !== null) audioStore.getState().seek(pendingSeek.current);
        pendingSeek.current = null;
    };
    useEffect(() => () => cancelAnimationFrame(raf.current), []);

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight, dpr: window.devicePixelRatio || 1 });
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => {
            ro.disconnect();
            };
    }, []);

    const count = Math.max(0, Math.floor((size.w + GAP) / (BAR + GAP)));
    const peaks = useMemo(() => getPeaks(slug, count), [slug, count]);

    // Sizing: only when the layout box or DPR changes (resets the backing store).
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !size.w || !size.h) return;
        canvas.width = Math.round(size.w * size.dpr);
        canvas.height = Math.round(size.h * size.dpr);
        const styles = getComputedStyle(canvas);
        const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
        colors.current = {
            life: read("--color-signal-bright", "#17e8d9"),
            structure: read("--color-signal-deep", "#058490"),
            head: read("--color-vermilion", "#ff3b1d"),
            muted: read("--text-muted", "#8a9bb8"),
        };
    }, [size]);

    // Drawing: on every time tick, no allocation beyond the path.
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !size.w || !size.h) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
        ctx.clearRect(0, 0, size.w, size.h);
        const frac = duration > 0 ? Math.min(1, currentTime / duration) : 0;
        const mid = size.h / 2;
        // Played bars: green-to-blue energy; unplayed: muted steel; playhead: solid vermilion.
        const energy = ctx.createLinearGradient(0, 0, size.w, 0);
        energy.addColorStop(0, colors.current.life);
        energy.addColorStop(1, colors.current.structure);
        peaks.forEach((p, i) => {
            const x = i * (BAR + GAP);
            const h = Math.max(3, p * size.h);
            const isPlayed = (x + BAR / 2) / size.w <= frac;
            ctx.globalAlpha = isPlayed ? 1 : 0.45;
            ctx.fillStyle = isPlayed ? energy : colors.current.muted;
            ctx.beginPath();
            ctx.roundRect(x, mid - h / 2, BAR, h, 1.5);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
        if (frac > 0) {
            ctx.fillStyle = colors.current.head;
            ctx.fillRect(Math.min(size.w - 2, frac * size.w), 0, 2, size.h);
        }
    }, [peaks, size, currentTime, duration]);

    const timeAt = useCallback(
        (clientX: number) => {
            const rect = wrapRef.current?.getBoundingClientRect();
            if (!rect || rect.width === 0) return 0;
            const f = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
            return f * audioStore.getState().duration;
        },
        [],
    );

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        audioStore.getState().seek(timeAt(e.clientX));
    };
    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setHover(Math.min(rect.width, Math.max(0, e.clientX - rect.left)));
        if (dragging.current) queueSeek(timeAt(e.clientX));
    };
    const endDrag = (e: PointerEvent<HTMLDivElement>) => {
        dragging.current = false;
        flushSeek();
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const s = audioStore.getState();
        let target: number | null = null;
        switch (e.key) {
            case "ArrowLeft": target = s.currentTime - 5; break;
            case "ArrowRight": target = s.currentTime + 5; break;
            case "PageDown": target = s.currentTime - 30; break;
            case "PageUp": target = s.currentTime + 30; break;
            case "Home": target = 0; break;
            case "End": target = s.duration; break;
        }
        if (target === null) return;
        e.preventDefault();
        s.seek(target);
    };

    const hoverTime = hover !== null && size.w > 0 ? (hover / size.w) * duration : 0;

    return (
        <div
            ref={wrapRef}
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={() => setHover(null)}
            className={`relative min-w-0 flex-1 cursor-pointer touch-none rounded-[2px] outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion ${variant === "lg" ? "h-24 sm:h-28" : "h-9"}`}
        >
            <canvas ref={canvasRef} className="block h-full w-full" style={{ width: "100%", height: "100%" }} aria-hidden />
            {hover !== null && (
                <span
                    className="pointer-events-none absolute -top-8 -translate-x-1/2 rounded-[2px] bg-(--surface-raised) px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-(--text) shadow-lg"
                    style={{ left: hover }}
                >
                    {formatTime(hoverTime)}
                </span>
            )}
        </div>
    );
}
