'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Item {
    slug: string;
    /** Lowercased searchable text: title, guests, product, summary. */
    text: string;
}

/**
 * Search box over the server-rendered ruled-row list (`children`). The list stays complete in the HTML;
 * typing only toggles `data-off` on rows and season groups, like the home discography filter.
 */
export default function EpisodeSearch({ items, children }: { items: Item[]; children: ReactNode }) {
    const [query, setQuery] = useState('');
    const root = useRef<HTMLDivElement>(null);
    const q = query.trim().toLowerCase();
    const hits = new Set(items.filter((i) => i.text.includes(q)).map((i) => i.slug));

    useEffect(() => {
        const el = root.current;
        if (!el) return;
        for (const r of el.querySelectorAll<HTMLElement>('[data-row]')) r.toggleAttribute('data-off', !hits.has(r.dataset.row ?? ''));
        for (const g of el.querySelectorAll<HTMLElement>('[data-season-group]')) g.toggleAttribute('data-off', !g.querySelector('[data-row]:not([data-off])'));
    });

    return (
        <div ref={root}>
            <label htmlFor="episode-search" className="block font-mono text-xs uppercase tracking-[0.14em] text-(--text-muted)">
                Search
            </label>
            <input
                id="episode-search"
                type="search"
                placeholder="Title, guest or topic"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="mt-2 min-h-11 w-full max-w-xl border-0 border-b border-(--hairline) bg-transparent px-0 font-display text-2xl text-(--text) placeholder:text-(--text-muted) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--text)"
            />
            <p aria-live="polite" className="mt-3 mb-10 font-mono text-xs text-(--text-muted)">
                {q ? `${hits.size} of ${items.length} episodes` : `${items.length} episodes`}
            </p>
            {q && hits.size === 0 && <p className="py-10 text-body-lg text-(--text-muted)">No episodes match &quot;{query}&quot;.</p>}
            {children}
        </div>
    );
}
