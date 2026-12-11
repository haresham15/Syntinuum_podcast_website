"use client";

import "lenis/dist/lenis.css";
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { scrollStore } from "@/lib/scroll/store";
import { arrivalScroll, createScrollMemory, MEMORY_STORAGE_KEY, type Arrival } from "@/lib/scroll/memory";
import { gsap, ScrollTrigger, REDUCED_MOTION } from "./gsap";

// Scroll offset per page, for Back/Forward and reload (scrollRestoration is manual).
let memory = createScrollMemory();
// True between a popstate and the arrival it causes.
let traversal = false;
// Pathname of the page on screen. Keyed by what React rendered, not by location: Next updates
// the URL after the new page is in the DOM, and App Router history entries carry no key.
let currentKey = "";
// Not while a Back/Forward is pending: the page being left must keep its offset.
const remember = () => {
    if (!traversal && currentKey) memory.save(currentKey, window.scrollY);
};

/** Lenis driven by the GSAP ticker, feeding ScrollTrigger and the scroll store. Returns its teardown. */
function startLenis(): () => void {
    const lenis = new Lenis({ autoRaf: false });
    const store = scrollStore.getState();
    lenis.on("scroll", (l: Lenis) => {
        ScrollTrigger.update();
        store.setScroll({ progress: l.progress, velocity: l.velocity, direction: l.direction });
        remember();
    });
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    store.setLenis(lenis);
    return () => {
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        store.setLenis(null);
        lenis.destroy();
    };
}

/** Reduced motion: native scroll. One page-wide ScrollTrigger keeps the store current. */
function startNative(): () => void {
    const store = scrollStore.getState();
    const st = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
            // ScrollTrigger reports px/s; the store's unit is Lenis's px per frame (60 fps).
            store.setScroll({ progress: self.progress, velocity: self.getVelocity() / 60, direction: self.direction });
            remember();
        },
    });
    return () => st.kill();
}

/**
 * End Lenis's wheel inertia, so its next frames don't overwrite where a route lands.
 * Needed because scrollTo(y, { immediate }) returns early, animation still running,
 * when y already equals Lenis's target (Next has scrolled the new page to 0 and resize()
 * synced the target to it). Called after the route's key is set: stop() emits a scroll
 * event, and that save must not go to the page being left.
 */
function settle() {
    const { lenis, locks } = scrollStore.getState();
    if (!lenis || locks > 0) return; // a held lock already stopped Lenis, inertia included
    lenis.stop();
    lenis.start();
}

function jump(y: number) {
    const lenis = scrollStore.getState().lenis;
    if (lenis) {
        lenis.resize(); // the new page's height, before Lenis clamps the target
        lenis.scrollTo(y, { immediate: true, force: true });
    } else {
        window.scrollTo(0, y);
    }
}

function scrollToHashTarget(hash: string, immediate: boolean): boolean {
    if (!hash || hash === "#") return false;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return false;
    // Lenis, like native scrolling, honours html scroll-padding-top (the navbar) and the target's scroll-margin-top.
    const lenis = scrollStore.getState().lenis;
    if (lenis) {
        if (immediate) lenis.resize();
        lenis.scrollTo(el, { immediate, force: immediate });
    } else {
        el.scrollIntoView();
    }
    return true;
}

/**
 * Put the page where an arrival says, with ScrollTrigger measured for this page.
 * Restore and hash need pin spacing measured first; top re-measures at the top.
 * Runs before paint (layout effect), so no frame shows the old offset or stale triggers.
 */
function land(a: Arrival) {
    settle();
    if (a.kind === "top") {
        jump(0);
        ScrollTrigger.refresh();
        return;
    }
    ScrollTrigger.refresh();
    if (a.kind === "restore") jump(a.y);
    else if (!scrollToHashTarget(a.hash, true)) jump(0);
    ScrollTrigger.update();
}

function arrival(isTraversal: boolean, pathname: string): Arrival {
    return arrivalScroll({ traversal: isTraversal, pathname, key: pathname, hash: window.location.hash, memory });
}

/**
 * Page scroll engine, mounted once in Providers after the page content (so its layout
 * effects run after the page's triggers exist). Renders nothing.
 * - Smooth scroll (Lenis) unless prefers-reduced-motion: reduce, which keeps native scroll.
 * - Same-page anchor links scroll through Lenis, clear of the navbar (html scroll-padding-top).
 * - Arrivals: push navigations and the home page go to the hash target or the top;
 *   Back/Forward and reload on other pages restore the remembered offset.
 */
export default function SmoothScroll() {
    const pathname = usePathname();
    const prevPath = useRef(pathname);

    // Engine: rebuilt live if the motion preference changes.
    useEffect(() => {
        // ScrollTrigger re-applies its own scrollRestoration value after every refresh,
        // so "manual" is set through ScrollTrigger rather than on history directly.
        const restoration = window.history.scrollRestoration;
        ScrollTrigger.clearScrollMemory("manual");
        try {
            memory = createScrollMemory(sessionStorage.getItem(MEMORY_STORAGE_KEY));
        } catch {
            // Storage blocked: positions are kept for this document only.
        }
        const onPageHide = () => {
            try {
                remember();
                sessionStorage.setItem(MEMORY_STORAGE_KEY, memory.toJSON());
            } catch {
                // Storage full or blocked: nothing to restore next time.
            }
        };
        window.addEventListener("pagehide", onPageHide);

        const mq = window.matchMedia(REDUCED_MOTION);
        let teardown: (() => void) | null = null;
        const setup = () => {
            teardown?.();
            scrollStore.getState().setReduced(mq.matches);
            teardown = mq.matches ? startNative() : startLenis();
            ScrollTrigger.refresh();
        };
        setup();
        mq.addEventListener("change", setup);

        // First load: a reload or Back into this document restores its offset; a deep link
        // (/#about) lands again now that pins have added their spacing.
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        currentKey = window.location.pathname;
        const first = arrival(nav?.type === "reload" || nav?.type === "back_forward", currentKey);
        const raf = first.kind === "top" ? 0 : requestAnimationFrame(() => land(first));

        let alive = true;
        // Web fonts change text metrics; re-measure trigger positions once they settle.
        document.fonts?.ready.then(() => alive && ScrollTrigger.refresh());
        // Content above a pin can change height after the first measure (the archive swaps in its
        // client views, filters change how many rows show). Re-measure once it settles, or a pin
        // starts where its stage used to be (the Origin stage sat 69px high while pinned).
        let pending = 0;
        const ro = new ResizeObserver(() => {
            window.clearTimeout(pending);
            pending = window.setTimeout(() => alive && ScrollTrigger.refresh(), 150);
        });
        ro.observe(document.body);
        return () => {
            alive = false;
            ro.disconnect();
            window.clearTimeout(pending);
            cancelAnimationFrame(raf);
            window.removeEventListener("pagehide", onPageHide);
            ScrollTrigger.clearScrollMemory(restoration);
            mq.removeEventListener("change", setup);
            teardown?.();
            teardown = null;
        };
    }, []);

    // Back/Forward. A pathname change is handled by the route effect below; a same-page
    // change (only the hash differs) never re-renders, so it lands here.
    useEffect(() => {
        const onPop = () => {
            traversal = true;
            const path = window.location.pathname;
            requestAnimationFrame(() => {
                if (path !== prevPath.current || window.location.pathname !== path) return;
                traversal = false;
                land(arrival(true, path));
            });
        };
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);

    // Same-page anchors. Capture phase on window runs before Next's Link handler, which
    // then sees defaultPrevented and leaves the scroll to Lenis. Native scroll needs no help:
    // html scroll-padding-top already keeps targets clear of the navbar.
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            if (!scrollStore.getState().lenis) return;
            const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
            if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
            const url = new URL(a.href, window.location.href);
            const here = window.location;
            if (!url.hash || url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) return;
            if (!document.getElementById(decodeURIComponent(url.hash.slice(1)))) return;
            e.preventDefault();
            remember();
            scrollToHashTarget(url.hash, false);
            if (here.hash !== url.hash) window.history.pushState(window.history.state, "", url.hash);
        };
        window.addEventListener("click", onClick, { capture: true });
        return () => window.removeEventListener("click", onClick, { capture: true });
    }, []);

    // Route change, before paint: the new page's triggers already exist (SmoothScroll
    // renders after the page), so measure and land in the same frame.
    useLayoutEffect(() => {
        if (prevPath.current === pathname) return;
        prevPath.current = pathname;
        ScrollTrigger.clearScrollMemory();
        currentKey = pathname;
        const a = arrival(traversal, pathname);
        traversal = false;
        land(a);
    }, [pathname]);

    return null;
}
