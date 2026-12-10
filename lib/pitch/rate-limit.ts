// In-memory sliding-window limiter with a hard key cap. State is per process, so on
// serverless each warm instance counts separately. For production use the host's
// WAF rate limiting (e.g. Vercel WAF) or a shared store (Vercel KV / Upstash).
export interface Limiter {
    /** Records a hit. Returns null when allowed, else seconds until a slot frees up. */
    consume(key: string, now: number): number | null;
    size(): number;
}

export function createLimiter(limit: number, windowMs: number, maxKeys: number): Limiter {
    // Map iterates in insertion order; re-inserting on touch keeps the oldest key first.
    const hits = new Map<string, number[]>();
    return {
        consume(key, now) {
            const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
            hits.delete(key);
            let retry: number | null = null;
            if (recent.length >= limit) retry = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
            else recent.push(now);
            hits.set(key, recent);
            while (hits.size > maxKeys) {
                const oldest = hits.keys().next().value;
                if (oldest === undefined) break;
                hits.delete(oldest);
            }
            return retry;
        },
        size: () => hits.size,
    };
}
