import type { PlayerEpisode } from "../content/types.ts";

export const LAST_PLAYED_KEY = "syntinuum:last";

export interface LastPlayed {
    episode: PlayerEpisode;
    currentTime: number;
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const REQUIRED_STRINGS = [
    "slug", "title", "guestNames", "coverImage", "accentHex", "audioUrl", "spotifyUrl", "appleUrl",
] as const;

/** Returns a clean PlayerEpisode, or null if the value is not one. */
export function parsePlayerEpisode(v: unknown): PlayerEpisode | null {
    if (!v || typeof v !== "object") return null;
    const o = v as Record<string, unknown>;
    for (const k of REQUIRED_STRINGS) if (typeof o[k] !== "string") return null;
    if (typeof o.durationSeconds !== "number" || !Number.isFinite(o.durationSeconds) || o.durationSeconds < 0) return null;
    if (o.youtubeId !== undefined && typeof o.youtubeId !== "string") return null;
    const ep: PlayerEpisode = {
        slug: o.slug as string,
        title: o.title as string,
        guestNames: o.guestNames as string,
        coverImage: o.coverImage as string,
        accentHex: o.accentHex as string,
        audioUrl: o.audioUrl as string,
        durationSeconds: o.durationSeconds,
        spotifyUrl: o.spotifyUrl as string,
        appleUrl: o.appleUrl as string,
    };
    if (typeof o.youtubeId === "string") ep.youtubeId = o.youtubeId;
    return ep;
}

export function saveLast(episode: PlayerEpisode, currentTime: number, storage?: Store): void {
    try {
        const s = storage ?? localStorage;
        s.setItem(LAST_PLAYED_KEY, JSON.stringify({ episode, currentTime: Math.floor(currentTime) }));
    } catch {
        // Storage full or blocked (private mode): resuming is a nicety, not required.
    }
}

/** Reads and validates the record. Malformed or old-format ({slug,currentTime}) data is cleared. */
export function readLast(storage?: Store): LastPlayed | null {
    try {
        const s = storage ?? localStorage;
        const raw = s.getItem(LAST_PLAYED_KEY);
        if (raw === null) return null;
        let parsed: unknown = null;
        try { parsed = JSON.parse(raw); } catch { /* handled below */ }
        const rec = parsed as { episode?: unknown; currentTime?: unknown } | null;
        const episode = rec && typeof rec === "object" ? parsePlayerEpisode(rec.episode) : null;
        if (
            episode && rec && typeof rec.currentTime === "number" &&
            Number.isFinite(rec.currentTime) && rec.currentTime >= 0
        ) {
            return { episode, currentTime: rec.currentTime };
        }
        s.removeItem(LAST_PLAYED_KEY);
    } catch {
        // Blocked storage.
    }
    return null;
}
