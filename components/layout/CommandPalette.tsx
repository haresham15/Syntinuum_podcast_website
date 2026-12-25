"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Play, Search, Volume2, VolumeX, X } from "lucide-react";
import { audioStore } from "@/lib/audio/store";
import { isFoleyEnabled, playFoley, setFoleyEnabled, subscribeFoley } from "@/lib/audio/foley";
import type { PlayerEpisode } from "@/lib/content/types";

export interface PaletteEpisode {
    slug: string;
    code: string;
    title: string;
    guestNames: string;
    orgs: string;
    domains: string[];
    player: PlayerEpisode;
}

const ROUTES = [
    { href: "/", label: "Home", hint: "Broadcast stage" },
    { href: "/episodes", label: "All episodes", hint: "Deck, coverflow & index" },
    { href: "/metrics", label: "Impact & Press Kit", hint: "Verified reach & sources" },
    { href: "/metrics/one-pager", label: "Press One-Pager", hint: "Printable summary" },
    { href: "/pitch", label: "Pitch a guest", hint: "Nominate an innovator" },
] as const;

const subscribeSfx = (cb: () => void) => subscribeFoley(() => cb());

function isTypingTarget(el: EventTarget | null): boolean {
    if (!(el instanceof HTMLElement)) return false;
    return Boolean(
        el.isContentEditable ||
            el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'),
    );
}

export default function CommandPalette({ episodes }: { episodes: PaletteEpisode[] }) {
    const router = useRouter();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const openRef = useRef(false);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [activeIdx, setActiveIdx] = useState(0);
    const sfxOn = useSyncExternalStore(subscribeSfx, isFoleyEnabled, () => false);

    useEffect(() => {
        openRef.current = open;
    }, [open]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open) {
            if (!dialog.open) dialog.showModal();
            const raf = requestAnimationFrame(() => inputRef.current?.focus());
            return () => cancelAnimationFrame(raf);
        }
        if (dialog.open) dialog.close();
    }, [open]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                playFoley("click");
                setOpen((prev) => !prev);
                return;
            }
            if (
                e.key === "/" &&
                !openRef.current &&
                !isTypingTarget(e.target) &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.altKey
            ) {
                e.preventDefault();
                playFoley("click");
                setOpen(true);
            }
        };
        const onOpenEvt = () => {
            playFoley("click");
            setOpen(true);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("syntinuum:open-palette", onOpenEvt);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("syntinuum:open-palette", onOpenEvt);
        };
    }, []);

    const items = useMemo(() => {
        const q = query.trim().toLowerCase();
        const epMatches = episodes
            .filter((e) =>
                !q ||
                `${e.code} ${e.title} ${e.guestNames} ${e.orgs} ${e.domains.join(" ")}`.toLowerCase().includes(q),
            )
            .slice(0, q ? 12 : 6)
            .map((ep) => ({ type: "episode" as const, id: ep.slug, ep }));
        const routeMatches = ROUTES.filter(
            (r) => !q || `${r.label} ${r.hint} ${r.href}`.toLowerCase().includes(q),
        ).map((route) => ({ type: "route" as const, id: route.href, route }));
        return [...epMatches, ...routeMatches];
    }, [episodes, query]);

    const clampedIdx = items.length ? Math.min(activeIdx, items.length - 1) : 0;
    const activeRowId = items[clampedIdx] ? `palette-item-${items[clampedIdx].id}` : undefined;

    const close = () => {
        setOpen(false);
        setQuery("");
        setActiveIdx(0);
    };

    const activate = (idx: number) => {
        const item = items[idx];
        if (!item) return;
        playFoley("click");
        close();
        router.push(item.type === "episode" ? `/episodes/${item.ep.slug}` : item.route.href);
    };

    return (
        <dialog
            ref={dialogRef}
            onClose={close}
            onClick={(e) => {
                if (e.target === dialogRef.current) close();
            }}
            aria-label="Quick tuner"
            className="m-auto w-[min(92vw,42rem)] overflow-visible bg-transparent p-0 backdrop:bg-(--surface)/75 backdrop:backdrop-blur-sm"
        >
            <div className="surface-chassis bg-(--surface-raised) text-(--text)">
                <div className="flex items-center gap-3 border-b border-(--hairline) px-4 py-3">
                    <Search size={18} className="shrink-0 text-(--structure)" aria-hidden />
                    <input
                        ref={inputRef}
                        type="search"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={open}
                        aria-controls="palette-results"
                        aria-activedescendant={activeRowId}
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setActiveIdx(0);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "ArrowDown") {
                                e.preventDefault();
                                if (items.length) {
                                    playFoley("tick");
                                    setActiveIdx((i) => (i + 1) % items.length);
                                }
                            } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                if (items.length) {
                                    playFoley("tick");
                                    setActiveIdx((i) => (i - 1 + items.length) % items.length);
                                }
                            } else if (e.key === "Enter") {
                                e.preventDefault();
                                activate(clampedIdx);
                            }
                        }}
                        placeholder="Tune to episode, guest, company, domain, or page..."
                        aria-label="Search episodes and pages"
                        className="min-w-0 flex-1 bg-transparent py-1 text-body text-(--text) placeholder:text-(--text-muted) focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={() => {
                            const next = !sfxOn;
                            setFoleyEnabled(next);
                            if (next) playFoley("pulse");
                        }}
                        aria-pressed={sfxOn}
                        className="telemetry inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[2px] border border-(--hairline) px-2.5 text-[11px] text-(--text-muted) transition-colors hover:border-(--structure) hover:text-(--life) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                    >
                        {sfxOn ? <Volume2 size={13} aria-hidden /> : <VolumeX size={13} aria-hidden />}
                        <span>SFX: {sfxOn ? "ON" : "OFF"}</span>
                    </button>
                    <button
                        type="button"
                        onClick={close}
                        aria-label="Close quick tuner"
                        className="grid size-9 shrink-0 place-items-center rounded-[2px] text-(--text-muted) transition-colors hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                    >
                        <X size={18} aria-hidden />
                    </button>
                </div>

                <div className="max-h-[60svh] overflow-y-auto py-2">
                    {items.length === 0 ? (
                        <p className="telemetry px-5 py-8 text-center text-caption text-(--text-muted)">
                            NO MATCHING TRANSMISSIONS
                        </p>
                    ) : (
                        <ul id="palette-results" role="grid" aria-label="Results">
                            {items.map((item, i) => {
                                const selected = i === clampedIdx;
                                const rowId = `palette-item-${item.id}`;
                                if (item.type === "episode") {
                                    return (
                                        <li
                                            key={item.id}
                                            id={rowId}
                                            role="row"
                                            aria-selected={selected}
                                            className={`flex items-center gap-2 px-3 py-1 ${selected ? "bg-(--surface)" : ""}`}
                                        >
                                            <div role="gridcell" className="min-w-0 flex-1">
                                                <button
                                                    type="button"
                                                    onMouseEnter={() => setActiveIdx(i)}
                                                    onClick={() => activate(i)}
                                                    className="flex w-full min-w-0 items-baseline gap-3 px-2 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                                                >
                                                    <span className="telemetry w-20 shrink-0 text-[11px] text-(--catalyst)">{item.ep.code}</span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className={`block truncate font-sans text-sm font-semibold ${selected ? "text-(--life)" : "text-(--text)"}`}>
                                                            {item.ep.title}
                                                        </span>
                                                        <span className="block truncate text-xs text-(--text-muted)">
                                                            {item.ep.guestNames}{item.ep.orgs ? ` · ${item.ep.orgs}` : ""}
                                                        </span>
                                                    </span>
                                                </button>
                                            </div>
                                            <div role="gridcell" className="shrink-0">
                                                <button
                                                    type="button"
                                                    aria-label={`Play ${item.ep.title}`}
                                                    onClick={() => {
                                                        playFoley("pulse");
                                                        audioStore.getState().load(item.ep.player, { autoplay: true });
                                                        close();
                                                    }}
                                                    className="grid size-9 shrink-0 place-items-center rounded-[2px] bg-(--cta-bg) text-(--cta-ink) transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                                                >
                                                    <Play size={14} fill="currentColor" aria-hidden />
                                                </button>
                                            </div>
                                        </li>
                                    );
                                }
                                return (
                                    <li
                                        key={item.id}
                                        id={rowId}
                                        role="row"
                                        aria-selected={selected}
                                        className={`px-3 py-1 ${selected ? "bg-(--surface)" : ""}`}
                                    >
                                        <div role="gridcell">
                                            <button
                                                type="button"
                                                onMouseEnter={() => setActiveIdx(i)}
                                                onClick={() => activate(i)}
                                                className="flex w-full items-baseline justify-between gap-4 px-2 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                                            >
                                                <span className={`font-sans text-sm font-medium ${selected ? "text-(--life)" : "text-(--text)"}`}>
                                                    {item.route.label}
                                                </span>
                                                <span className="telemetry text-[11px] text-(--text-muted)">{item.route.hint}</span>
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                <div className="telemetry flex flex-wrap items-center justify-between gap-3 border-t border-(--hairline) px-4 py-2.5 text-[11px] text-(--text-muted)">
                    <span>↑↓ MOVE · ↵ OPEN · ESC CLOSE</span>
                    <span>SPACE PLAY/PAUSE · ←/→ SEEK · ? KEYS</span>
                </div>
            </div>
        </dialog>
    );
}
