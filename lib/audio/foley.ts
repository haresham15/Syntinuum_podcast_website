/**
 * Opt-in synthesized broadcast micro-foley (pure Web Audio API, zero audio downloads).
 * Default: OFF. Respects `prefers-reduced-motion` and auto-mutes while an episode is playing.
 */
import { audioStore } from "./store";

export type FoleyKind = "click" | "pulse" | "tick";

const STORAGE_KEY = "syntinuum:sfx";

let ctx: AudioContext | null = null;
let cachedEnabled: boolean | null = null;
const listeners = new Set<(enabled: boolean) => void>();

export function isFoleyEnabled(): boolean {
    if (typeof window === "undefined") return false;
    if (cachedEnabled !== null) return cachedEnabled;
    try {
        cachedEnabled = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
        cachedEnabled = false;
    }
    return cachedEnabled;
}

export function setFoleyEnabled(enabled: boolean): void {
    cachedEnabled = enabled;
    try {
        window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    } catch {
        // Ignore private-mode storage failures.
    }
    for (const cb of listeners) cb(enabled);
}

export function subscribeFoley(cb: (enabled: boolean) => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
}

function getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (ctx && ctx.state === "closed") ctx = null;
    if (!ctx) {
        const Ctor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        try {
            ctx = new Ctor();
        } catch {
            return null;
        }
    }
    if (ctx.state === "suspended") {
        // Trigger resume for subsequent interactions, but skip queuing burst oscillators now.
        void ctx.resume().catch(() => {});
        return null;
    }
    return ctx.state === "running" ? ctx : null;
}

function connectAndCleanup(ac: AudioContext, osc: OscillatorNode, gain: GainNode): void {
    osc.connect(gain).connect(ac.destination);
    osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
    };
}

export function playFoley(kind: FoleyKind): void {
    if (!isFoleyEnabled()) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (audioStore.getState().status === "playing") return;

    const ac = getContext();
    if (!ac) return;
    const now = ac.currentTime;

    if (kind === "click") {
        // 12ms damped relay click
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.012);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
        connectAndCleanup(ac, osc, gain);
        osc.start(now);
        osc.stop(now + 0.018);
        return;
    }

    if (kind === "tick") {
        // Subtle mechanical detent tick
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.009);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
        connectAndCleanup(ac, osc, gain);
        osc.start(now);
        osc.stop(now + 0.014);
        return;
    }

    // Soft harmonic valve chime (root + fifth)
    const freqs = [392, 587.33];
    for (const f of freqs) {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.015, now + 0.24);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(f === 392 ? 0.045 : 0.02, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        connectAndCleanup(ac, osc, gain);
        osc.start(now);
        osc.stop(now + 0.28);
    }
}
