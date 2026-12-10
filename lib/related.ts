import type { Episode } from "./content/types.ts";

function score(target: Episode, candidate: Episode): number {
    const sharedDomains = candidate.domains.filter((d) => target.domains.includes(d)).length;
    const sharedTags = candidate.tags.filter((t) => target.tags.includes(t)).length;
    const adjacentSeason = Math.abs(candidate.season - target.season) === 1 ? 1 : 0;
    return sharedDomains * 3 + adjacentSeason * 2 + sharedTags;
}

export function scoreRelated(target: Episode, pool: Episode[], count = 3): Episode[] {
    return pool
        .filter((e) => e.slug !== target.slug)
        .map((e) => ({ e, s: score(target, e) }))
        .sort(
            (a, b) =>
                b.s - a.s ||
                (a.e.releaseDate < b.e.releaseDate ? 1 : a.e.releaseDate > b.e.releaseDate ? -1 : 0) ||
                (a.e.slug < b.e.slug ? -1 : a.e.slug > b.e.slug ? 1 : 0),
        )
        .slice(0, count)
        .map((x) => x.e);
}
