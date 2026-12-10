"use client";

import { useEffect, useRef, useState } from "react";
import { Link2 } from "lucide-react";
import { audioStore } from "@/lib/audio/store";
import ShareButtons from "@/components/features/ShareButtons";

/** "Copy link at current time" plus the existing share buttons. */
export default function ShareBar({ slug, title }: { slug: string; title: string }) {
    const [toast, setToast] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    const copy = async () => {
        const s = audioStore.getState();
        const base = `https://syntinuumpodcast.com/episodes/${slug}`;
        const live = s.episode?.slug === slug && s.status === "playing";
        const url = live ? `${base}?t=${Math.floor(s.currentTime)}` : base;
        try {
            await navigator.clipboard.writeText(url);
            setToast(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setToast(false), 2000);
        } catch {
            /* clipboard blocked: stay silent rather than claim success */
        }
    };

    return (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-2 rounded-full border border-(--hairline) px-5 py-2.5 font-mono text-sm text-(--text) transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-ink"
            >
                <Link2 size={16} aria-hidden />
                Copy link at current time
            </button>
            <ShareButtons title={title} slug={slug} />
            <div role="status" aria-live="polite" className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2" style={{ bottom: "calc(var(--deck-h, 0px) + 1rem)" }}>
                {toast && <span className="rounded-full bg-obsidian px-4 py-2 font-mono text-sm text-alabaster shadow-lg">Link copied</span>}
            </div>
        </div>
    );
}
