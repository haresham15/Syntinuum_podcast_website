/**
 * Deterministic placeholder waveform for an episode (no audio decoding: the audio
 * host sends no CORS headers). Speech-like: syllable bursts with short quiet gaps.
 */
import { hashString, seededRandom } from "./hash.ts";

const MIN = 0.15;

export function getPeaks(slug: string, count: number): number[] {
    const n = Math.max(0, Math.floor(count));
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
