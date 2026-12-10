/**
 * Per-history-entry scroll positions, so Back/Forward and reload can restore where the
 * reader was (the app sets history.scrollRestoration to "manual"). No DOM access here;
 * SmoothScroll owns the keys, the sessionStorage I/O and the scrolling.
 */

export const MEMORY_LIMIT = 50;
export const MEMORY_STORAGE_KEY = "syntinuum:scroll";

export interface ScrollMemory {
    save(key: string, y: number): void;
    get(key: string): number | undefined;
    /** JSON for sessionStorage: [[key, y], ...], oldest first. */
    toJSON(): string;
}

/** `json` is a previous `toJSON()` (or anything else, which is ignored). */
export function createScrollMemory(json?: string | null, limit = MEMORY_LIMIT): ScrollMemory {
    const entries = new Map<string, number>();
    if (json) {
        try {
            const parsed: unknown = JSON.parse(json);
            if (Array.isArray(parsed)) {
                for (const e of parsed) {
                    if (Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "number" && Number.isFinite(e[1]) && e[1] >= 0) {
                        entries.set(e[0], e[1]);
                    }
                }
            }
        } catch {
            // Foreign or corrupt storage: start empty.
        }
    }
    return {
        save(key, y) {
            if (!Number.isFinite(y) || y < 0) return;
            entries.delete(key);
            entries.set(key, Math.round(y));
            while (entries.size > limit) entries.delete(entries.keys().next().value as string);
        },
        get: (key) => entries.get(key),
        toJSON: () => JSON.stringify([...entries]),
    };
}

export type Arrival = { kind: "restore"; y: number } | { kind: "hash"; hash: string } | { kind: "top" };

/**
 * Where a page should land when it is reached. History traversal (Back/Forward, reload)
 * to a non-home page restores its remembered offset. Everything else, and the home page
 * (pinned intro), goes to the hash target if there is one, otherwise to the top.
 */
export function arrivalScroll({
    traversal,
    pathname,
    key,
    hash,
    memory,
}: {
    traversal: boolean;
    pathname: string;
    key: string;
    hash: string;
    memory: ScrollMemory;
}): Arrival {
    if (traversal && pathname !== "/") {
        const y = memory.get(key);
        if (y !== undefined) return { kind: "restore", y };
    }
    if (hash && hash !== "#") return { kind: "hash", hash };
    return { kind: "top" };
}
