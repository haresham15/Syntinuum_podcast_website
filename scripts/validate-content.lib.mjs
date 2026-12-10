import { DOMAINS } from "../lib/content/types.ts";

const SLUG_RE = /^s([1-3])-e(\d+)$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;
const HEX_RE = /^#[0-9A-F]{6}$/i;
const YT_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Pure content checks. Returns an array of "slug: message" strings.
 * @param {Array<object>} episodes
 * @param {{ fileExists: (relPath: string) => boolean, now?: Date }} opts
 */
export function validateEpisodes(episodes, { fileExists, now = new Date() }) {
    const errors = [];
    const seen = new Set();

    for (const e of episodes) {
        const id = e.slug;
        const err = (msg) => errors.push(`${id}: ${msg}`);

        if (seen.has(e.slug)) err("duplicate slug");
        seen.add(e.slug);

        const m = SLUG_RE.exec(e.slug);
        if (!m) {
            err(`slug must match ${SLUG_RE}`);
        } else {
            if (e.season !== Number(m[1])) err(`season ${e.season} does not match slug`);
            if (e.episodeNumber !== Number(m[2])) err(`episodeNumber ${e.episodeNumber} does not match slug`);
        }

        const t = Date.parse(e.releaseDate);
        if (!ISO_RE.test(String(e.releaseDate)) || Number.isNaN(t)) err(`releaseDate "${e.releaseDate}" is not ISO 8601`);
        else if (t > now.getTime()) err(`releaseDate "${e.releaseDate}" is in the future`);

        if (!(e.durationSeconds > 0)) err(`durationSeconds must be > 0 (got ${e.durationSeconds})`);
        if (e.hookStartSeconds != null && !(e.hookStartSeconds >= 0 && e.hookStartSeconds < e.durationSeconds)) {
            err(`hookStartSeconds ${e.hookStartSeconds} must be >= 0 and before durationSeconds ${e.durationSeconds}`);
        }

        for (const d of e.domains) {
            if (!DOMAINS.includes(d)) err(`domain "${d}" is not in DOMAINS`);
        }

        if (!e.guests.length) err("guests must be non-empty");
        for (const g of e.guests) {
            if (/^(Mr|Mrs)\./.test(g.name)) err(`guest name "${g.name}" must not start with Mr./Mrs.`);
        }

        if (e.takeaways.length < 2 || e.takeaways.length > 5) {
            err(`takeaways must have 2-5 items (got ${e.takeaways.length})`);
        }

        let prev = -Infinity;
        for (const c of e.chapters) {
            if (!(c.timeSeconds < e.durationSeconds)) {
                err(`chapter "${c.label}" at ${c.timeSeconds}s is not before durationSeconds ${e.durationSeconds}`);
            }
            if (c.timeSeconds < prev) err(`chapters must be ascending (${c.timeSeconds}s after ${prev}s)`);
            prev = c.timeSeconds;
        }

        const media = e.media;
        if (!String(media.rssAudioUrl).startsWith("https://")) err(`rssAudioUrl must start with https:// (got ${media.rssAudioUrl})`);
        if (!HEX_RE.test(String(media.accentHex))) err(`accentHex "${media.accentHex}" must match #RRGGBB`);
        if (!fileExists(`public${media.coverImage}`)) err(`coverImage public${media.coverImage} does not exist`);
        if (media.youtubeId != null && !YT_RE.test(media.youtubeId)) err(`youtubeId "${media.youtubeId}" must be 11 chars [A-Za-z0-9_-]`);
    }

    return errors;
}

/**
 * Cross-checks the metrics file against the episode catalog and itself.
 * @param {Array<{id: string, value: number, display: string}>} metrics
 * @param {number} episodeCount
 * @param {Array<{value: number}>} [platformSplit]
 */
export function validateMetrics(metrics, episodeCount, platformSplit = []) {
    const errors = [];
    const err = (msg) => errors.push(`metrics: ${msg}`);

    const eps = metrics.find((m) => m.id === "episodes");
    if (!eps) err("missing episodes metric");
    else {
        if (eps.value !== episodeCount) err(`episodes value ${eps.value} does not match catalog length ${episodeCount}`);
        if (eps.display !== String(episodeCount)) err(`episodes display "${eps.display}" does not match catalog length ${episodeCount}`);
    }

    const reach = metrics.find((m) => m.id === "reach");
    if (!platformSplit.length) err("platformSplit is empty or missing");
    else if (reach) {
        const total = platformSplit.reduce((s, p) => s + p.value, 0);
        if (total !== reach.value) err(`platform split totals ${total}, reach is ${reach.value}`);
    }
    return errors;
}
