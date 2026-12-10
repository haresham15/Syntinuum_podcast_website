/**
 * Synthetic playback envelope for audio-reactive visuals.
 *
 * The episode audio is served cross-origin without CORS headers, so real analysis
 * (AnalyserNode) would mute playback. This produces deterministic, smooth motion
 * from layered sines seeded by the episode slug instead. Pure; safe in any env.
 */
import { hashString, seededRandom } from "./hash.ts";

export interface Envelope {
    level: number;
    bass: number;
    mid: number;
}

interface Sine {
    amp: number;
    freq: number;
    phase: number;
}

interface Profile {
    bass: Sine[];
    mid: Sine[];
}

const TAU = Math.PI * 2;
const IDLE_W = TAU * 0.2; // 0.2 Hz breathing

// Base partials. Per-slug seeding scales each frequency by 0.9..1.1 and picks a phase.
// Peak slope stays under 2.5 units/s, so 60fps frames differ by < 0.05.
const BASS_PARTIALS = [
    { amp: 0.18, freq: 0.35 },
    { amp: 0.12, freq: 0.62 },
    { amp: 0.08, freq: 1.1 },
];
const MID_PARTIALS = [
    { amp: 0.07, freq: 1.5 },
    { amp: 0.05, freq: 2.1 },
    { amp: 0.04, freq: 2.9 },
];

const profiles = new Map<string, Profile>();

function profileFor(slug: string): Profile {
    let p = profiles.get(slug);
    if (p) return p;
    const rand = seededRandom(hashString(slug));
    const seed = (base: { amp: number; freq: number }[]) =>
        base.map(({ amp, freq }) => ({ amp, freq: freq * (0.9 + 0.2 * rand()), phase: TAU * rand() }));
    p = { bass: seed(BASS_PARTIALS), mid: seed(MID_PARTIALS) };
    profiles.set(slug, p);
    return p;
}

function sum(t: number, partials: Sine[]): number {
    let v = 0;
    for (const { amp, freq, phase } of partials) v += amp * Math.sin(TAU * freq * t + phase);
    return v;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function getEnvelope(timeSeconds: number, playing: boolean, slug: string): Envelope {
    const t = timeSeconds;
    if (!playing) {
        return {
            level: clamp01(0.16 + 0.06 * Math.sin(IDLE_W * t)),
            bass: clamp01(0.18 + 0.07 * Math.sin(IDLE_W * t - 0.4)),
            mid: clamp01(0.12 + 0.04 * Math.sin(IDLE_W * t + 0.9)),
        };
    }
    const p = profileFor(slug);
    const bass = clamp01(0.5 + sum(t, p.bass));
    const mid = clamp01(0.42 + sum(t, p.mid));
    return { level: clamp01(0.55 * bass + 0.45 * mid), bass, mid };
}
