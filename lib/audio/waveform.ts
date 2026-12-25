/**
 * Episode waveform peaks. When offline-extracted `realPeaks` are supplied (e.g. from
 * `rss-snapshot.json`), resamples them cleanly with linear interpolation. Otherwise generates
 * deterministic speech-like peaks seeded by slug (the audio host sends no CORS headers).
 */
import { hashString, seededRandom } from "./hash.ts";

const MIN = 0.15;

export function resamplePeaks(source: readonly number[], count: number): number[] {
    if (!Number.isFinite(count) || count <= 0 || source.length === 0) return [];
    const n = Math.floor(count);
    if (n === 0) return [];
    if (source.length === 1) {
        const s0 = Number.isFinite(source[0]) ? source[0] : MIN;
        const v = Math.min(1, Math.max(0.08, s0));
        return Array.from({ length: n }, () => v);
    }
    const out: number[] = [];
    const maxIdx = source.length - 1;
    for (let i = 0; i < n; i++) {
        const pos = n === 1 ? 0 : (i / (n - 1)) * maxIdx;
        const lo = Math.floor(pos);
        const hi = Math.min(maxIdx, lo + 1);
        const frac = pos - lo;
        const raw = frac === 0 ? source[lo] : source[lo] * (1 - frac) + source[hi] * frac;
        out.push(Math.min(1, Math.max(0.08, Number.isFinite(raw) ? raw : MIN)));
    }
    return out;
}

export function getPeaks(slug: string, count: number, realPeaks?: readonly number[]): number[] {
    const n = Math.max(0, Math.floor(count));
    if (n === 0) return [];
    if (realPeaks && realPeaks.length > 0) return resamplePeaks(realPeaks, n);

    const rand = seededRandom(hashString(`peaks:${slug}`));
    const peaks: number[] = [];
    while (peaks.length < n) {
        // Burst of 3..12 bars shaped like a syllable, loudest in the middle.
        const burst = 3 + Math.floor(rand() * 10);
        const loudness = 0.85 + 0.15 * rand();
        for (let j = 0; j < burst && peaks.length < n; j++) {
            const shape = Math.sin((Math.PI * (j + 0.5)) / burst);
            const v = (0.5 + 0.4 * shape) * loudness + (rand() - 0.5) * 0.2;
            peaks.push(Math.min(1, Math.max(0.35, v)));
        }
        // Short gap of 1..3 quiet bars.
        const gap = 1 + Math.floor(rand() * 3);
        for (let j = 0; j < gap && peaks.length < n; j++) peaks.push(MIN + rand() * 0.1);
    }
    return peaks;
}
