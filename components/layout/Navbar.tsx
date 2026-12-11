'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { scrollStore, useScroll } from '@/lib/scroll/store';

interface Item {
    name: string;
    /** Same-page anchor on the home page, otherwise a route (anchors become "/#…"). */
    anchor?: string;
    path?: string;
    /** Act that marks this link active on the home page. */
    act?: string;
    accent?: boolean;
    footer?: boolean;
}

const ITEMS: Item[] = [
    { name: 'Season 3', anchor: 'act-spotlight', act: 'act-spotlight' },
    { name: 'Episodes', anchor: 'act-discography', path: '/episodes', act: 'act-discography' },
    { name: 'Impact', path: '/metrics' },
    { name: 'Host', anchor: 'act-host', act: 'act-host' },
    { name: 'Listen', anchor: 'site-footer', footer: true },
    { name: 'Nominate', path: '/pitch', accent: true },
];

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text)';
const HIDE_AFTER = 120;

/** The footer is stuck to the viewport bottom, so a hash jump would fall short: go to the page end. */
function jumpToEnd() {
    const lenis = scrollStore.getState().lenis;
    const end = document.documentElement.scrollHeight;
    if (lenis) lenis.scrollTo(end);
    else window.scrollTo({ top: end });
}

export default function Navbar() {
    const pathname = usePathname();
    const home = pathname === '/';
    const activeAct = useScroll((s) => s.activeAct);
    const [open, setOpen] = useState(false);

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

    // Hide on scroll down, show on scroll up. Transform only; the store is read outside React, so no renders.
    useEffect(() => {
        const island = islandRef.current;
        if (!island) return;
        let hidden = false;
        const apply = () => {
            const s = scrollStore.getState();
            const y = window.scrollY;
            const forceShow = s.reduced || kbFocus.current || openRef.current || y <= HIDE_AFTER;
            let next = hidden;
            if (forceShow || s.direction === -1) next = false;
            else if (s.direction === 1) next = true;
            if (next === hidden) return;
            hidden = next;
            island.style.transform = hidden ? 'translate3d(0,-160%,0)' : '';
            island.dataset.hidden = hidden ? 'true' : 'false';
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
            if (jump === 'end') jumpToEnd();
            else if (jump) {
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
        if (item.anchor && (home || item.footer)) return `#${item.anchor}`;
        if (item.path) return item.path;
        return `/#${item.anchor}`;
    };
    const currentFor = (item: Item): 'page' | 'location' | undefined => {
        if (item.path && !item.footer && (pathname === item.path || pathname.startsWith(`${item.path}/`))) return 'page';
        if (home && item.act && item.act === activeAct) return 'location';
        return undefined;
    };

    const onItemClick = useCallback((item: Item, e: MouseEvent<HTMLAnchorElement>) => {
        if (item.footer) {
            e.preventDefault();
            if (openRef.current) pendingJump.current = 'end';
            else jumpToEnd();
        } else if (openRef.current && item.anchor && e.currentTarget.getAttribute('href')?.startsWith('#')) {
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
                        ? `block py-3 font-display text-5xl leading-none tracking-[-0.02em] ${color} ${current ? 'underline decoration-1 underline-offset-8' : ''} ${ring}`
                        : `relative inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium transition-colors hover:bg-(--hairline) ${color} ${current ? 'after:absolute after:inset-x-3 after:bottom-1 after:h-px after:bg-current' : ''} ${ring}`
                }
            >
                {item.name}
            </Link>
        );
    };

    return (
        <>
            <div ref={islandRef} className="fixed inset-x-0 top-3 z-40 flex justify-center px-3 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out pointer-events-none">
                <nav aria-label="Primary" className="surface-glass-hud pointer-events-auto flex max-w-full items-center gap-1 rounded-[2px] py-1 pr-1.5 pl-4 text-(--text) md:pr-2 [@media(scripting:none)]:flex-wrap [@media(scripting:none)]:rounded-2xl">
                    <Link href="/" aria-label="Syntinuum, home" className={`mr-1 rounded-full py-1.5 font-display text-xl leading-none tracking-[-0.01em] md:mr-3 ${ring}`}>
                        Syntinuum
                    </Link>
                    <ul className="hidden items-center gap-0.5 md:flex [@media(scripting:none)]:flex [@media(scripting:none)]:flex-wrap">
                        {ITEMS.map((item) => (
                            <li key={item.name}>{link(item, false)}</li>
                        ))}
                    </ul>
                    <button
                        ref={buttonRef}
                        type="button"
                        aria-expanded={open}
                        aria-controls={open ? 'nav-sheet' : undefined}
                        onClick={() => setOpen((o) => !o)}
                        className={`ml-2 inline-flex min-h-11 items-center rounded-[2px] px-4 text-sm font-medium hover:bg-(--hairline) md:hidden [@media(scripting:none)]:hidden ${ring}`}
                    >
                        Menu
                    </button>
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
                                }} className={`rounded-full py-1.5 font-display text-xl leading-none ${ring}`}
                            >
                                Syntinuum
                            </Link>
                            <button type="button" onClick={() => setOpen(false)} className={`inline-flex min-h-11 items-center rounded-[2px] px-4 text-sm font-medium hover:bg-(--hairline) ${ring}`}>
                                Close
                            </button>
                        </div>
                        <ul className="mt-12 flex flex-col gap-1">
                            {ITEMS.map((item) => (
                                <li key={item.name}>{link(item, true)}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </>
    );
}
