"use client";

import { useEffect } from "react";
import { scrollStore } from "@/lib/scroll/store";

/**
 * Client enhancements for the curtain footer (without JS it is a plain static footer):
 *  - turns the sticky curtain on (data-curtain) only while the footer, deck clearance included, fits in
 *    the viewport. A taller footer stays static, so every link is reachable and focus scrolling works.
 *  - when focus enters the footer while the page still covers it, jumps to the page end so the focused
 *    link is revealed.
 *  - reveals the wordmark (hidden in CSS) once the page end is within one viewport, so the occluded
 *    wordmark is never the page's LCP element. A noscript rule keeps it visible without JS.
 */
export default function FooterReveal() {
    useEffect(() => {
        const footer = document.getElementById("site-footer");
        if (!footer) return;
        const measure = () => {
            const h = footer.offsetHeight;
            footer.style.setProperty("--footer-h", `${h}px`);
            if (h <= window.innerHeight) footer.dataset.curtain = "true";
            else delete footer.dataset.curtain;
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(footer, { box: "border-box" });
        window.addEventListener("resize", measure);

        const onFocusIn = () => {
            const page = footer.previousElementSibling;
            if (!page || page.getBoundingClientRect().bottom <= footer.getBoundingClientRect().top + 1) return;
            const end = document.documentElement.scrollHeight;
            const lenis = scrollStore.getState().lenis;
            if (lenis) lenis.scrollTo(end, { immediate: true });
            else window.scrollTo({ top: end });
        };
        footer.addEventListener("focusin", onFocusIn);

        const sentinel = document.querySelector("[data-curtain-sentinel]");
        let io: IntersectionObserver | null = null;
        if (sentinel) {
            io = new IntersectionObserver((entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    footer.dataset.revealed = "true";
                    io?.disconnect();
                }
            }, { rootMargin: "0px 0px 100% 0px" });
            io.observe(sentinel);
        }
        return () => {
            ro.disconnect();
            io?.disconnect();
            window.removeEventListener("resize", measure);
            footer.removeEventListener("focusin", onFocusIn);
            delete footer.dataset.curtain;
            footer.style.removeProperty("--footer-h");
        };
    }, []);
    return null;
}
