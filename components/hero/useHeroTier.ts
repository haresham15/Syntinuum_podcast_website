"use client";

import { useEffect, useState } from "react";

export type HeroTier = "pending" | "poster" | "webgl";

const TIMEOUT_MS = 3000;

function hasWebGL2(): boolean {
    try {
        const c = document.createElement("canvas");
        const gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return Boolean(gl);
    } catch {
        return false;
    }
}

/**
 * Decides whether the hero gets the WebGL sculpture or keeps the SVG poster.
 * Poster when: reduced motion, no WebGL2, detect-gpu tier < 2, or the tier lookup takes over 3s.
 * Benchmarks are self-hosted under /detect-gpu (no CDN call). `?hero=poster|webgl` forces a tier.
 * The check waits for an idle moment so it never competes with first paint.
 */
export function useHeroTier(): HeroTier {
    const [tier, setTier] = useState<HeroTier>("pending");

    useEffect(() => {
        let cancelled = false;
        const decide = async (): Promise<HeroTier> => {
            const forced = new URLSearchParams(window.location.search).get("hero");
            if (forced === "poster" || forced === "webgl") return forced;
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "poster";
            if (!hasWebGL2()) return "poster";
            const { getGPUTier } = await import("detect-gpu");
            const timeout = new Promise<null>((r) => setTimeout(() => r(null), TIMEOUT_MS));
            const result = await Promise.race([getGPUTier({ benchmarksURL: "/detect-gpu" }).catch(() => null), timeout]);
            return result && result.tier >= 2 ? "webgl" : "poster";
        };
        const run = () => {
            decide().then((t) => {
                if (!cancelled) setTier(t);
            });
        };
        const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
        const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
        const handle = idle(run, { timeout: 1500 });
        return () => {
            cancelled = true;
            cancelIdle(handle);
        };
    }, []);

    return tier;
}
