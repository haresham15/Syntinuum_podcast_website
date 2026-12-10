"use client";

import "lenis/dist/lenis.css";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { scrollStore } from "@/lib/scroll/store";
import { gsap, ScrollTrigger, REDUCED_MOTION } from "./gsap";

/** Lenis driven by the GSAP ticker, feeding ScrollTrigger and the scroll store. Returns its teardown. */
function startLenis(): () => void {
    const lenis = new Lenis({ autoRaf: false });
    const store = scrollStore.getState();
    lenis.on("scroll", (l: Lenis) => {
        ScrollTrigger.update();
        store.setScroll({ progress: l.progress, velocity: l.velocity, direction: l.direction });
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

/** Reduced motion: native scroll. One page-wide ScrollTrigger keeps the store's progress current. */
function startNative(): () => void {
    const store = scrollStore.getState();
    const st = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => store.setScroll({ progress: self.progress, velocity: self.getVelocity(), direction: self.direction }),
    });
    return () => st.kill();
}

function scrollToHashTarget(hash: string, immediate: boolean): boolean {
    if (!hash || hash === "#") return false;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return false;
    // Lenis, like native scrolling, honours html scroll-padding-top (the navbar) and the target's scroll-margin-top.
    const lenis = scrollStore.getState().lenis;
    if (lenis) lenis.scrollTo(el, { immediate, force: immediate });
    else el.scrollIntoView();
    return true;
}

/**
 * Page scroll engine, mounted once in Providers. Renders nothing.
 * - Smooth scroll (Lenis) unless prefers-reduced-motion: reduce, which keeps native scroll.
 * - Same-page anchor links scroll through Lenis, clear of the navbar (html scroll-padding-top).
 * - On a route change: back to the top (or to the hash target), then ScrollTrigger.refresh().
 */
export default function SmoothScroll() {
    const pathname = usePathname();
    const prevPath = useRef(pathname);

    // Engine: rebuilt live if the motion preference changes.
    useEffect(() => {
        // Route changes always start at the top (below), so neither the browser nor ScrollTrigger may
        // restore an old offset on back/forward. ScrollTrigger re-applies its own scrollRestoration value
        // after every refresh, so it is set through ScrollTrigger rather than on history directly.
        const restoration = window.history.scrollRestoration;
        ScrollTrigger.clearScrollMemory("manual");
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
        // A deep link (/#about) jumped before pins added their spacing; land on the target again.
        const raf = requestAnimationFrame(() => scrollToHashTarget(window.location.hash, true));
        let alive = true;
        // Web fonts change text metrics; re-measure trigger positions once they settle.
        document.fonts?.ready.then(() => alive && ScrollTrigger.refresh());
        return () => {
            alive = false;
            cancelAnimationFrame(raf);
            ScrollTrigger.clearScrollMemory(restoration);
            mq.removeEventListener("change", setup);
            teardown?.();
            teardown = null;
        };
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
            scrollToHashTarget(url.hash, false);
            if (here.hash !== url.hash) window.history.pushState(window.history.state, "", url.hash);
        };
        window.addEventListener("click", onClick, { capture: true });
        return () => window.removeEventListener("click", onClick, { capture: true });
    }, []);

    // Route change: top of the new page (or its hash target), then re-measure triggers after paint.
    useEffect(() => {
        if (prevPath.current === pathname) return;
        prevPath.current = pathname;
        ScrollTrigger.clearScrollMemory();
        if (!scrollToHashTarget(window.location.hash, true)) {
            const lenis = scrollStore.getState().lenis;
            if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
            else window.scrollTo(0, 0);
        }
        const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
        return () => cancelAnimationFrame(raf);
    }, [pathname]);

    return null;
}
