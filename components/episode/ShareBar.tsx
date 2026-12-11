"use client";

import { useEffect, useRef, useState } from "react";
import { audioStore, useAudio } from "@/lib/audio/store";
import { SITE_URL } from "@/lib/content/platforms";
import ShareButtons, { SHARE_LINK } from "@/components/features/ShareButtons";

type Notice = "copied" | "failed" | null;

/** One share row: copy link (at the current time while playing), X and LinkedIn. */
export default function ShareBar({ slug, title }: { slug: string; title: string }) {
    const [notice, setNotice] = useState<Notice>(null);
    const [failedUrl, setFailedUrl] = useState("");
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);
    const live = useAudio((s) => s.episode?.slug === slug && s.status === "playing");

    const flash = (n: Notice) => {
        setNotice(n);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setNotice(null), 2000);
    };

    const copy = async () => {
        const s = audioStore.getState();
        const base = `${SITE_URL}/episodes/${slug}`;
        const url = s.episode?.slug === slug && s.status === "playing" ? `${base}?t=${Math.floor(s.currentTime)}` : base;
        try {
            await navigator.clipboard.writeText(url);
            setFailedUrl("");
            flash("copied");
        } catch {
            setFailedUrl(url);
            flash("failed");
        }
    };

    const message = notice === "copied" ? "Link copied" : notice === "failed" ? "Copy failed — select the text" : "";

    return (
        <div>
            <div className="flex flex-wrap items-center gap-x-8">
                <button type="button" onClick={copy} className={SHARE_LINK}>
                    {live ? "Copy link at current time" : "Copy link"}
                </button>
                <ShareButtons title={title} slug={slug} />
            </div>
            {failedUrl && (
                <p className="mt-2 break-all font-mono text-sm text-(--text-muted) select-all">{failedUrl}</p>
            )}
            <span role="status" aria-live="polite" className="sr-only">{message}</span>
            <div className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2" style={{ bottom: "calc(var(--deck-h, 0px) + 1rem)" }} aria-hidden>
                {notice && <span className="rounded-[2px] border border-(--hairline) bg-abyss px-4 py-2 font-mono text-sm text-ink">{message}</span>}
            </div>
        </div>
    );
}
