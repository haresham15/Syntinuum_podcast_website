import type { Episode } from "./content/types.ts";

function score(target: Episode, candidate: Episode): number {
    const sharedDomains = candidate.domains.filter((d) => target.domains.includes(d)).length;
    const sharedTags = candidate.tags.filter((t) => target.tags.includes(t)).length;
    const nearSeason = Math.abs(candidate.season - target.season) <= 1 ? 1 : 0;
    return sharedDomains * 3 + nearSeason * 2 + sharedTags;
}

// FNV-1a 32-bit: stable per-pair tiebreak so pages vary but stay deterministic.
function pairHash(a: string, b: string): number {
    let h = 0x811c9dc5;
    for (const ch of `${a}|${b}`) {
        h ^= ch.charCodeAt(0);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h;
}

export function scoreRelated(target: Episode, pool: Episode[], count = 3): Episode[] {
    return pool
        .filter((e) => e.slug !== target.slug)
        .map((e) => ({ e, s: score(target, e), h: pairHash(target.slug, e.slug) }))
        .sort(
            (a, b) =>
                b.s - a.s ||
                a.h - b.h ||
                (a.e.slug < b.e.slug ? -1 : a.e.slug > b.e.slug ? 1 : 0),
        )
        .slice(0, count)
        .map((x) => x.e);
}
