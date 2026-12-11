"use client";

import { useEffect } from "react";

/**
 * The curtain footer sits behind the page at the bottom of the viewport. Its wordmark is hidden (CSS)
 * until the end of the page is within a viewport of the reader, so it is never the page's LCP element.
 * Without JS a noscript rule keeps it visible.
 */
export default function FooterReveal() {
    useEffect(() => {
        const footer = document.getElementById("site-footer");
        const sentinel = document.querySelector("[data-curtain-sentinel]");
        if (!footer || !sentinel) return;
        const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                footer.dataset.revealed = "true";
                io.disconnect();
            }
        }, { rootMargin: "0px 0px 100% 0px" });
        io.observe(sentinel);
        return () => io.disconnect();
    }, []);
    return null;
}
