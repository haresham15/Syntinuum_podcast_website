'use client';

import { useEffect, useRef, useState } from 'react';

const LINK =
    'inline-flex min-h-11 items-center font-mono text-sm text-(--text) underline decoration-(--hairline) underline-offset-4 transition-colors hover:text-amber-ink hover:decoration-amber-ink focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-ink';

/** Mono text links to share an episode: X / Twitter, LinkedIn, copy link. */
export default function ShareButtons({ title, slug }: { title: string; slug: string }) {
    const [copied, setCopied] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);
    const url = `https://syntinuumpodcast.com/episodes/${slug}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            /* clipboard blocked: stay silent rather than claim success */
        }
    };

    return (
        <div className="flex flex-wrap items-center gap-x-6">
            <span className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">Share</span>
            <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Listening to ${title} on the Syntinuum Podcast`)}&url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noreferrer"
                className={LINK}
            >
                X / Twitter
            </a>
            <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noreferrer"
                className={LINK}
            >
                LinkedIn
            </a>
            <button type="button" onClick={handleCopy} className={LINK} aria-live="polite">
                {copied ? 'Link copied' : 'Copy link'}
            </button>
        </div>
    );
}
