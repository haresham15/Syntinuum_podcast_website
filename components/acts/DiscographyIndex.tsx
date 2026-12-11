"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { Flip } from "gsap/Flip";
import { gsap, REDUCED_MOTION, useGSAP } from "@/components/scroll/gsap";

gsap.registerPlugin(Flip);

interface Item {
    slug: string;
    domains: string[];
}

const subscribeNone = () => () => {};
const POINTER_FINE = "(hover: hover) and (pointer: fine)";

/**
 * Client layer over the server-rendered discography list: domain chips (multi-select, OR), the
 * "n of N" count, ?domain= URL state, FLIP filtering, and a cover preview that follows the cursor.
 * The list itself is `children` and stays complete in the HTML; chips only exist once mounted.
 */
export default function DiscographyIndex({ domains, items, total, slotClass, children }: { domains: string[]; items: Item[]; total: number; slotClass: string; children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);
    const root = useRef<HTMLDivElement>(null);
    const first = useRef(true);

    const selected = params.getAll("domain").flatMap((d) => d.split(",")).filter((d) => domains.includes(d));
    const key = [...selected].sort().join("|");
    const visible = selected.length ? items.filter((i) => i.domains.some((d) => selected.includes(d))) : items;
    const visibleSlugs = new Set(visible.map((i) => i.slug));

    function setSelected(next: string[]) {
        const q = new URLSearchParams(params.toString());
        q.delete("domain");
        for (const d of next) q.append("domain", d);
        const qs = q.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
    const toggle = (d: string) => setSelected(selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d]);

    useGSAP(
        () => {
            const el = root.current;
            if (!el) return;
            const rows = [...el.querySelectorAll<HTMLElement>("[data-row]")];
            const groups = [...el.querySelectorAll<HTMLElement>("[data-season-group]")];
            const list = el.querySelector<HTMLElement>("[data-index-list]");
            // A second click mid-flip must not capture a state taken mid-transform: settle everything first.
            Flip.killFlipsOf(rows);
            gsap.killTweensOf(rows);
            if (list) gsap.killTweensOf(list);
            gsap.set(rows, { clearProps: "opacity" });
            const instant = first.current || window.matchMedia(REDUCED_MOTION).matches;
            first.current = false;
            const state = instant ? null : Flip.getState(rows.filter((r) => !r.hasAttribute("data-off")));
            const heightBefore = list ? list.offsetHeight : 0;
            for (const r of rows) r.toggleAttribute("data-off", !visibleSlugs.has(r.dataset.row ?? ""));
            for (const g of groups) g.toggleAttribute("data-off", !g.querySelector("[data-row]:not([data-off])"));
            if (list) list.style.minHeight = "";
            if (!state) return;
            // Leaving rows go absolute during the Flip; hold the list height so the page below doesn't jump,
            // then ease it to the final height.
            const heightAfter = list ? list.offsetHeight : 0;
            const settle = () => {
                gsap.set(rows, { clearProps: "opacity" });
                if (list) list.style.minHeight = "";
            };
            if (list) gsap.fromTo(list, { minHeight: heightBefore }, { minHeight: heightAfter, duration: 0.45, ease: "power2.out" });
            Flip.from(state, {
                duration: 0.45,
                ease: "power2.out",
                absolute: true,
                onEnter: (els) => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.35 }),
                onLeave: (els) => gsap.to(els, { opacity: 0, duration: 0.25 }),
                onComplete: settle,
            });
        },
        { scope: root, dependencies: [key] },
    );

    // Cursor cover preview: transform only, pointer devices with motion allowed.
    const tip = useRef<HTMLDivElement>(null);
    const [cover, setCover] = useState<string | null>(null);
    const raf = useRef(0);
    const fine = useRef(false);
    const placed = useRef(false);
    useEffect(() => {
        const pointer = window.matchMedia(POINTER_FINE);
        const reduced = window.matchMedia(REDUCED_MOTION);
        const update = () => {
            fine.current = pointer.matches && !reduced.matches;
        };
        update();
        pointer.addEventListener("change", update);
        reduced.addEventListener("change", update);
        return () => {
            pointer.removeEventListener("change", update);
            reduced.removeEventListener("change", update);
        };
    }, []);
    function place(x: number, y: number) {
        if (!tip.current) return;
        const left = x + 24 + 240 > window.innerWidth ? x - 24 - 240 : x + 24;
        tip.current.style.transform = `translate3d(${left}px, ${y + 16}px, 0)`;
    }
    function onMove(e: PointerEvent<HTMLDivElement>) {
        if (e.pointerType !== "mouse" || !fine.current) return;
        const row = (e.target as HTMLElement).closest<HTMLElement>("[data-row]");
        const next = row?.dataset.cover ?? null;
        setCover((c) => (c === next ? c : next));
        const { clientX: x, clientY: y } = e;
        if (!placed.current) {
            placed.current = true;
            place(x, y);
            return;
        }
        cancelAnimationFrame(raf.current);
        raf.current = requestAnimationFrame(() => place(x, y));
    }

    return (
        <div ref={root} onPointerMove={onMove} onPointerLeave={() => {
                setCover(null);
                placed.current = false;
                cancelAnimationFrame(raf.current);
            }}>
            <div className={slotClass}>
                {mounted && (
                    <>
                        <div className="mb-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by domain">
                            <Chip pressed={selected.length === 0} onClick={() => setSelected([])}>
                                All
                            </Chip>
                            {domains.map((d) => (
                                <Chip key={d} pressed={selected.includes(d)} onClick={() => toggle(d)}>
                                    {d}
                                </Chip>
                            ))}
                        </div>
                        <p aria-live="polite" className="telemetry mb-6 text-xs text-(--text-muted)">
                            {visible.length} of {total} episodes
                        </p>
                    </>
                )}
            </div>
            {children}
            <div ref={tip} aria-hidden className="pointer-events-none fixed top-0 left-0 z-30 w-60 will-change-transform">
                {cover && <Image src={cover} alt="" width={480} height={270} sizes="240px" className="aspect-video h-auto w-full rounded-[2px] border border-(--hairline) object-cover" />}
            </div>
        </div>
    );
}

/** Filter chip: squared, mono, green when pressed. Shared with the archive deck views. */
export const CHIP =
    "telemetry min-h-11 rounded-[2px] border border-(--hairline) px-3 text-xs uppercase text-(--text) transition-colors hover:border-(--life) aria-pressed:border-(--life) aria-pressed:bg-(--life) aria-pressed:text-(--color-abyss) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={pressed}
            onClick={onClick}
            className={CHIP}
        >
            {children}
        </button>
    );
}
