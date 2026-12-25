"use client";

import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import KineticCarousel from "./KineticCarousel";
import { CHIP } from "@/components/acts/DiscographyIndex";

export interface ArchiveItem {
    slug: string;
    season: number;
    domains: string[];
    /** Lowercased title, guests, organizations and product, for the search box. */
    text: string;
}

export interface ArchiveSeason {
    season: number;
    label: string;
}

const VIEWS = [
    { id: "deck", label: "DECK VIEW" },
    { id: "coverflow", label: "3D COVERFLOW" },
    { id: "index", label: "INDEX" },
] as const;
type View = (typeof VIEWS)[number]["id"];

/**
 * The archive's three views over one set of server-rendered cards:
 *   DECK      one kinetic carousel per season (default, and what renders without JS)
 *   COVERFLOW every matching episode on a CSS 3D cylinder
 *   INDEX     the ruled-row list (DiscographyIndex, which reads the same URL state)
 * ?view=, ?domain= and ?q= live in the URL, so every view shares one filter. Hovering a card moves the section's
 * ambient light to green or blue by the card's domain.
 */
export default function ArchiveViews({
    items,
    seasons,
    cards,
    domains,
    index,
}: {
    items: ArchiveItem[];
    seasons: ArchiveSeason[];
    cards: Record<string, ReactNode>;
    domains: string[];
    index: ReactNode;
}) {
    const params = useSearchParams();
    const [query, setQueryState] = useState(() => params.get("q") ?? "");
    const [tone, setTone] = useState<"life" | "structure" | null>(null);

    const viewParam = params.get("view");
    const view: View = VIEWS.some((v) => v.id === viewParam) ? (viewParam as View) : "deck";
    const selected = params.getAll("domain").flatMap((d) => d.split(",")).filter((d) => domains.includes(d));

    // Native replaceState, not router.replace: it updates useSearchParams without a server round trip, so fast typing
    // or a chip clicked straight after a search never builds on a stale query string.
    const replace = (mutate: (q: URLSearchParams) => void) => {
        const { pathname, search } = window.location;
        const q = new URLSearchParams(search);
        mutate(q);
        const qs = q.toString();
        window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    };
    const setView = (v: View) => replace((q) => (v === "deck" ? q.delete("view") : q.set("view", v)));
    const setDomains = (next: string[]) =>
        replace((q) => {
            q.delete("domain");
            for (const d of next) q.append("domain", d);
        });
    const setQuery = (v: string) => {
        setQueryState(v);
        replace((q) => (v.trim() ? q.set("q", v) : q.delete("q")));
    };
    const toggle = (d: string) => setDomains(selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d]);

    const needle = query.trim().toLowerCase();
    const visible = items.filter(
        (i) => (!selected.length || i.domains.some((d) => selected.includes(d))) && (!needle || i.text.includes(needle)),
    );
    const filterKey = `${selected.join("|")}::${needle}`;

    const onPointerOver = (e: React.PointerEvent) => {
        const t = (e.target as HTMLElement).closest<HTMLElement>("[data-tone]")?.dataset.tone;
        if (t === "life" || t === "structure") setTone(t);
    };

    return (
        <div className="relative" onPointerOver={onPointerOver} onPointerLeave={() => setTone(null)}>
            {/* Ambient light: one colour at a time, never blended with the other. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10 overflow-hidden">
                <div className={`absolute inset-0 bg-[radial-gradient(50%_40%_at_70%_35%,color-mix(in_oklch,var(--color-syn-green)_14%,transparent),transparent_70%)] transition-opacity duration-700 ${tone === "life" ? "opacity-100" : "opacity-0"}`} />
                <div className={`absolute inset-0 bg-[radial-gradient(50%_40%_at_30%_35%,color-mix(in_oklch,var(--color-syn-blue)_22%,transparent),transparent_70%)] transition-opacity duration-700 ${tone === "structure" ? "opacity-100" : "opacity-0"}`} />
            </div>

            {/* View switcher and filters need JS; without it the decks render as native scroll rows. */}
            <div className="page-container flex flex-col gap-6 px-6 sm:px-10 [@media(scripting:none)]:hidden">
                <div role="group" aria-label="Archive view" className="flex flex-wrap gap-2">
                    {VIEWS.map((v) => (
                        <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)} className={`${CHIP} min-w-28`}>
                            [ {v.label} ]
                        </button>
                    ))}
                </div>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div role="group" aria-label="Filter by domain" className="hide-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 max-sm:[&>button]:shrink-0 max-sm:[&>button]:whitespace-nowrap sm:mx-0 sm:flex-wrap sm:px-0">
                        <button type="button" aria-pressed={selected.length === 0} onClick={() => setDomains([])} className={CHIP}>
                            All
                        </button>
                        {domains.map((d) => (
                            <button key={d} type="button" aria-pressed={selected.includes(d)} onClick={() => toggle(d)} className={CHIP}>
                                {d}
                            </button>
                        ))}
                    </div>
                    <label className="flex min-h-11 items-center gap-3 border-b border-(--hairline) focus-within:border-(--life) lg:w-72">
                        <span className="telemetry text-caption text-(--text-muted)">SEARCH</span>
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="guest, company, topic"
                            className="min-w-0 flex-1 bg-transparent py-2 text-body text-(--text) placeholder:text-(--text-muted)/70 focus:outline-none"
                        />
                    </label>
                </div>
                <p aria-live="polite" className="telemetry text-xs text-(--text-muted)">
                    {String(visible.length).padStart(2, "0")} / {String(items.length).padStart(2, "0")} EPISODES
                </p>
            </div>

            <div className="mt-10">
                {view === "deck" && (
                    <div className="space-y-20">
                        {seasons.map((s) => {
                            const slugs = visible.filter((i) => i.season === s.season).map((i) => i.slug);
                            const heading = <h3 className="font-display text-display-2 uppercase text-(--text)">{s.label}</h3>;
                            if (!slugs.length)
                                return (
                                    <div key={s.season} className="page-container px-6 sm:px-10">
                                        {heading}
                                        <p className="telemetry mt-4 text-caption text-(--text-muted)">NO MATCHES IN THIS SEASON</p>
                                    </div>
                                );
                            return (
                                <KineticCarousel key={`${s.season}:${filterKey}`} label={`${s.label} episodes`} heading={heading}>
                                    {slugs.map((slug) => (
                                        <div key={slug} className="h-full">{cards[slug]}</div>
                                    ))}
                                </KineticCarousel>
                            );
                        })}
                    </div>
                )}
                {view === "coverflow" &&
                    (visible.length ? (
                        <KineticCarousel key={`cover:${filterKey}`} label="Archive coverflow" variant="coverflow">
                            {visible.map((i) => (
                                <div key={i.slug} className="h-full">{cards[i.slug]}</div>
                            ))}
                        </KineticCarousel>
                    ) : (
                        <p className="page-container telemetry px-6 text-caption text-(--text-muted) sm:px-10">NO MATCHES</p>
                    ))}
                {view === "index" && <div className="page-container px-6 sm:px-10">{index}</div>}
            </div>
        </div>
    );
}
