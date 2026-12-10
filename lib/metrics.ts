import { metrics, rankings, showIntro, showFormat } from "./content/metrics.ts";
import { DOMAINS } from "./content/types.ts";
import type { Metric, Ranking } from "./content/metrics.ts";
import { formatReleaseDate } from "./episode-format.ts";
import type { Episode } from "./content/types.ts";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "Dec 9, 2026" for a full ISO date; a bare year ("2026") passes through. */
export function formatAsOf(asOf: string): string {
    return ISO_DAY.test(asOf) ? formatReleaseDate(asOf) : asOf;
}

/** Most recent full ISO date across metrics and rankings. */
export function latestAsOf(ms: Metric[] = metrics, rs: Ranking[] = rankings): string {
    return [...ms.map((m) => m.asOf), ...rs.map((r) => r.asOf)].filter((d) => ISO_DAY.test(d)).sort().at(-1) ?? "";
}

export interface SourceNote {
    n: number;
    source: string;
    asOf: string;
}

/** Footnote numbers: headline metrics first, then rankings, in array order. */
export function sourceNotes(ms: Metric[] = metrics, rs: Ranking[] = rankings): SourceNote[] {
    return [...ms, ...rs].map((x, i) => ({ n: i + 1, source: x.source, asOf: x.asOf }));
}

/** Look up a headline metric by id; throws if the id is not in the data. */
export function metricById(id: string, ms: Metric[] = metrics): Metric {
    const m = ms.find((x) => x.id === id);
    if (!m) throw new Error(`Unknown metric id: ${id}`);
    return m;
}

/** Unique guest organizations, sorted. */
export function guestOrganizations(episodes: Episode[]): string[] {
    const orgs = new Set<string>();
    for (const e of episodes) for (const g of e.guests) if (g.organization) orgs.add(g.organization);
    return [...orgs].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

/** Newest first. */
export function recentEpisodes(episodes: Episode[], count: number): Episode[] {
    return [...episodes].sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate)).slice(0, count);
}

/** Domains that appear in the catalog, in DOMAINS order. */
export function catalogDomains(episodes: Episode[]): string[] {
    const seen = new Set(episodes.flatMap((e) => e.domains));
    return DOMAINS.filter((d) => seen.has(d));
}

/** Two plain sentences; the topic list comes from the catalog. */
export function pressDescription(episodes: Episode[]): string {
    const d = catalogDomains(episodes);
    const list = d.length > 1 ? `${d.slice(0, -1).join(", ")} and ${d.at(-1)}` : d.join("");
    return `${showIntro} ${showFormat} ${list}.`;
}
