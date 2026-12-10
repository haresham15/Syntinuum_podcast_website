'use client';

import { SITE_URL } from '@/lib/content/platforms';

export const SHARE_LINK =
    'inline-flex min-h-11 items-center font-mono text-sm text-(--text) underline decoration-(--hairline) underline-offset-4 transition-colors hover:text-amber-ink hover:decoration-amber-ink focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-ink';

/** Mono text links that open the X and LinkedIn share dialogs for an episode. */
export default function ShareButtons({ title, slug }: { title: string; slug: string }) {
    const url = `${SITE_URL}/episodes/${slug}`;
    return (
        <>
            <a
                href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(`Listening to ${title} on the Syntinuum Podcast`)}`}
                target="_blank"
                rel="noreferrer"
                className={SHARE_LINK}
            >
                X / Twitter
            </a>
            <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noreferrer"
                className={SHARE_LINK}
            >
                LinkedIn
            </a>
        </>
    );
}
