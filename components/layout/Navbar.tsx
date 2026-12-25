'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { scrollStore, useScroll } from '@/lib/scroll/store';
import { audioStore, useAudio } from '@/lib/audio/store';
import type { PlayerEpisode } from '@/lib/content/types';

interface Item {
    name: string;
    /** Same-page anchor on the home page, otherwise a route (anchors become "/#…"). */
    anchor?: string;
    path?: string;
    /** Act that marks this link active on the home page. */
    act?: string;
    accent?: boolean;
}

const ITEMS: Item[] = [
    { name: 'Episodes', anchor: 'act-season-3', path: '/episodes', act: 'act-season-3' },
    { name: 'Origin', anchor: 'act-origin', act: 'act-origin' },
    { name: 'Host', anchor: 'act-host', act: 'act-host' },
    { name: 'Metrics', path: '/metrics' },
    { name: 'Pitch', path: '/pitch' },
];

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text)';
const COMPACT_AFTER = 120;

/** Four equalizer bars; they move only while something is playing (and never under reduced motion). */
function Equalizer({ playing }: { playing: boolean }) {
    return (
        <span aria-hidden data-playing={playing || undefined} className="eq flex h-3.5 items-end gap-[2px]">
            {[0, 1, 2, 3].map((i) => (
                <span key={i} className="eq-bar w-[3px] bg-current" style={{ animationDelay: `${i * -0.23}s` }} />
            ))}
        </span>
    );
}

/** Small bulb-and-helix mark for the island. */
function Mark() {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0">
            <path d="M12 2.5a7 7 0 0 0-4.2 12.6c.7.5 1.2 1.3 1.2 2.2V19h6v-1.7c0-.9.5-1.7 1.2-2.2A7 7 0 0 0 12 2.5Z" fill="none" stroke="var(--structure)" strokeWidth="1.3" />
            <path d="M10 6.5c2.5 1.5 2.5 3.5 0 5s-2.5 3.5 0 5M14 6.5c-2.5 1.5-2.5 3.5 0 5s2.5 3.5 0 5" fill="none" stroke="var(--life)" strokeWidth="1.2" />
            <path d="M9 21h6" stroke="var(--catalyst)" strokeWidth="1.6" />
        </svg>
    );
}

export default function Navbar({ latest }: { latest: PlayerEpisode }) {
    const pathname = usePathname();
    const home = pathname === '/';
    const activeAct = useScroll((s) => s.activeAct);
    const playing = useAudio((s) => s.status === 'playing');
    const [open, setOpen] = useState(false);
    const progressRef = useRef<HTMLSpanElement>(null);

    const islandRef = useRef<HTMLDivElement>(null);
    const sheetRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const openRef = useRef(false);
    const kbFocus = useRef(false);
    const applyRef = useRef<() => void>(() => {});
    // Scroll target of a sheet link: Lenis is stopped while the sheet is open, so the jump runs after release.
    const pendingJump = useRef<string | null>(null);
    // A sheet link that changes the route: the new page owns focus, so the Menu button must not take it back.
    const skipRestore = useRef(false);

    // Close on route change: previous-path state compared during render (StrictMode-safe, no effect).
    const [prevPath, setPrevPath] = useState(pathname);
    if (prevPath !== pathname) {
        setPrevPath(pathname);
        setOpen(false);
    }

    // Compact on scroll down, expand on scroll up; the progress hairline tracks page progress.
    // The store is read outside React, so scrolling never re-renders the nav.
    useEffect(() => {
        const island = islandRef.current;
        if (!island) return;
        let compact = false;
        const apply = () => {
            const s = scrollStore.getState();
            if (progressRef.current) progressRef.current.style.transform = `scaleX(${s.progress})`;
            const y = window.scrollY;
            const forceFull = kbFocus.current || openRef.current || y <= COMPACT_AFTER;
            let next = compact;
            if (forceFull || s.direction === -1) next = false;
            else if (s.direction === 1) next = true;
            if (next === compact) return;
            compact = next;
            island.dataset.compact = compact ? 'true' : 'false';
        };
        applyRef.current = apply;
        const unsub = scrollStore.subscribe(apply);
        apply();
        return () => {
            unsub();
            applyRef.current = () => {};
        };
    }, []);

    // Keyboard focus anywhere in the nav (island or sheet) keeps the island shown.
    useEffect(() => {
        const island = islandRef.current;
        if (!island) return;
        const onIn = (e: FocusEvent) => {
            kbFocus.current = (e.target as HTMLElement).matches(':focus-visible');
            applyRef.current();
        };
        const onOut = (e: FocusEvent) => {
            if (!island.contains(e.relatedTarget as Node | null)) {
                kbFocus.current = false;
                applyRef.current();
            }
        };
        island.addEventListener('focusin', onIn);
        island.addEventListener('focusout', onOut);
        return () => {
            island.removeEventListener('focusin', onIn);
            island.removeEventListener('focusout', onOut);
        };
    }, []);

    // Menu sheet: focus trap, Escape, scroll lock, focus restore.
    useEffect(() => {
        openRef.current = open;
        applyRef.current();
        if (!open) return;
        const button = buttonRef.current;
        const sheet = sheetRef.current;
        const html = document.documentElement;
        const prevOverflow = html.style.overflow;
        html.style.overflow = 'hidden';
        // Lenis drives the page scroll itself, so overflow alone does not hold it still.
        const releaseScroll = scrollStore.getState().lockScroll();
        // Everything outside the sheet is inert while it is open (focus, clicks and the accessibility tree).
        const inerted: HTMLElement[] = [];
        for (const el of Array.from(document.body.children)) {
            if (el instanceof HTMLElement && el !== sheet && !el.inert && el.tagName !== 'SCRIPT') {
                el.inert = true;
                inerted.push(el);
            }
        }
        skipRestore.current = false;
        sheet?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
                return;
            }
            if (e.key !== 'Tab' || !sheet) return;
            const items = Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            if (e.shiftKey && (active === first || !sheet.contains(active))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (active === last || !sheet.contains(active))) {
                e.preventDefault();
                first.focus();
            }
        };
        const mq = window.matchMedia('(min-width: 768px)');
        const onMq = () => mq.matches && setOpen(false);
        document.addEventListener('keydown', onKey);
        mq.addEventListener('change', onMq);
        return () => {
            document.removeEventListener('keydown', onKey);
            mq.removeEventListener('change', onMq);
            html.style.overflow = prevOverflow;
            for (const el of inerted) el.inert = false;
            releaseScroll();
            const jump = pendingJump.current;
            pendingJump.current = null;
            if (jump) {
                const el = document.getElementById(jump);
                const lenis = scrollStore.getState().lenis;
                if (el && lenis) lenis.scrollTo(el);
                else if (el) el.scrollIntoView();
            }
            // After a route change the new page owns focus.
            if (!skipRestore.current) button?.focus();
        };
    }, [open]);

    const hrefFor = (item: Item) => {
        if (item.anchor && home) return `#${item.anchor}`;
        if (item.path) return item.path;
        return `/#${item.anchor}`;
    };
    const currentFor = (item: Item): 'page' | 'location' | undefined => {
        if (item.path && (pathname === item.path || pathname.startsWith(`${item.path}/`))) return 'page';
        if (home && item.act && item.act === activeAct) return 'location';
        return undefined;
    };

    const onItemClick = useCallback((item: Item, e: MouseEvent<HTMLAnchorElement>) => {
        if (openRef.current && item.anchor && e.currentTarget.getAttribute('href')?.startsWith('#')) {
            pendingJump.current = item.anchor;
        }
        else if (openRef.current && !e.currentTarget.getAttribute('href')?.startsWith('#')) skipRestore.current = true;
        setOpen(false);
    }, []);

    const link = (item: Item, sheet: boolean) => {
        const current = currentFor(item);
        const color = item.accent ? 'text-(--catalyst)' : 'text-(--text)';
        return (
            <Link
                href={hrefFor(item)}
                onClick={(e) => onItemClick(item, e)}
                aria-current={current}
                className={
                    sheet
                        ? `block py-3 font-display text-5xl uppercase leading-none tracking-[-0.04em] ${color} ${current ? 'underline decoration-(--life) decoration-1 underline-offset-8' : ''} ${ring}`
                        : `relative inline-flex min-h-9 items-center rounded-[2px] px-3 text-sm font-medium transition-colors hover:text-(--life) ${color} ${current ? 'after:absolute after:inset-x-3 after:bottom-1 after:h-px after:bg-(--life)' : ''} ${ring}`
                }
            >
                {item.name}
            </Link>
        );
    };

    return (
        <>
            <div ref={islandRef} data-compact="false" className="group/island pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3">
                <nav aria-label="Primary" className="surface-glass-hud pointer-events-auto relative flex max-w-full items-center gap-1 rounded-[2px] py-1 pr-1 pl-3 text-(--text) motion-safe:transition-[padding] motion-safe:duration-300 group-data-[compact=true]/island:py-0.5 [@media(scripting:none)]:flex-wrap">
                    <Link href="/" aria-label="Syntinuum, home" className={`mr-1 flex items-center gap-2 rounded-[2px] py-1.5 md:mr-3 ${ring}`}>
                        <Mark />
                        <span className="font-display text-lg uppercase leading-none tracking-[-0.04em] max-sm:hidden">Syntinuum</span>
                    </Link>
                    <ul className="hidden items-center gap-0.5 md:flex md:group-data-[compact=true]/island:hidden [@media(scripting:none)]:flex [@media(scripting:none)]:flex-wrap">
                        {ITEMS.map((item) => (
                            <li key={item.name}>{link(item, false)}</li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() => window.dispatchEvent(new Event('syntinuum:open-palette'))}
                        aria-label="Open quick tuner (Command+K)"
                        className={`telemetry hidden min-h-9 items-center gap-1 rounded-[2px] border border-(--hairline) px-2.5 text-[11px] text-(--text-muted) transition-colors hover:border-(--structure) hover:text-(--life) md:inline-flex md:group-data-[compact=true]/island:hidden [@media(scripting:none)]:hidden ${ring}`}
                    >
                        <span aria-hidden>⌘K</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => audioStore.getState().load(latest, { autoplay: true })}
                        aria-label={`Listen now: ${latest.title}`}
                        className={`ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-[2px] bg-(--cta-bg) px-4 text-sm font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 md:ml-2 [@media(scripting:none)]:hidden ${ring}`}
                    >
                        <Equalizer playing={playing} />
                        LISTEN NOW
                    </button>
                    <button
                        ref={buttonRef}
                        type="button"
                        aria-expanded={open}
                        aria-controls={open ? 'nav-sheet' : undefined}
                        onClick={() => setOpen((o) => !o)}
                        className={`ml-1 inline-flex min-h-11 items-center rounded-[2px] px-3 text-sm font-medium hover:text-(--life) md:hidden [@media(scripting:none)]:hidden ${ring}`}
                    >
                        Menu
                    </button>
                    {/* Page progress: unified bio-teal ramp along the bottom edge. */}
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px h-px overflow-hidden">
                        <span ref={progressRef} className="block h-full origin-left bg-linear-to-r from-signal-bright to-signal-deep" style={{ transform: 'scaleX(0)' }} />
                    </span>
                </nav>
            </div>
            {open && (
                <div id="nav-sheet" ref={sheetRef} role="dialog" aria-modal="true" aria-label="Menu" data-lenis-prevent="" className="surface-glass-hud fixed inset-0 z-[70] overflow-y-auto overscroll-contain text-(--text) md:hidden">
                    <div aria-hidden className="pointer-events-none absolute inset-0 bg-(--surface) opacity-70" />
                    <div className="relative flex min-h-full flex-col px-6 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
                        <div className="flex items-center justify-between">
                            <Link
                                href="/"
                                onClick={() => {
                                    if (!home) skipRestore.current = true;
                                    setOpen(false);
                                }} className={`flex items-center gap-2 rounded-[2px] py-1.5 font-display text-xl uppercase leading-none tracking-[-0.04em] ${ring}`}
                            >
                                <Mark />
                                Syntinuum
                            </Link>
                            <button type="button" onClick={() => setOpen(false)} className={`inline-flex min-h-11 items-center rounded-[2px] px-4 text-sm font-medium hover:text-(--life) ${ring}`}>
                                Close
                            </button>
                        </div>
                        <ul className="mt-12 flex flex-col gap-1">
                            {ITEMS.map((item) => (
                                <li key={item.name}>{link(item, true)}</li>
                            ))}
                        </ul>
                        <button
                            type="button"
                            onClick={() => {
                                skipRestore.current = true;
                                setOpen(false);
                                requestAnimationFrame(() => window.dispatchEvent(new Event('syntinuum:open-palette')));
                            }}
                            className={`telemetry mt-8 inline-flex min-h-12 items-center justify-between rounded-[2px] border border-(--structure) px-4 text-caption text-(--text) transition-colors hover:border-(--life) hover:text-(--life) ${ring}`}
                        >
                            <span>SEARCH EPISODES &amp; SFX</span>
                            <span aria-hidden className="text-(--text-muted)">⌘K</span>
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
