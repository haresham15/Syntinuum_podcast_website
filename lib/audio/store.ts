/**
 * Persistent audio store. UI talks only to this store; the single <audio> element
 * (components/player/AudioEngine.tsx) registers itself as the AudioController and
 * reports playback events back through `_report`. No DOM access in this file.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";
import type { PlayerEpisode } from "../content/types.ts";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";
export const RATES = [1, 1.25, 1.5, 2] as const;
export type PlaybackRate = (typeof RATES)[number];
export const SKIP_BACK_SECONDS = -15;
export const SKIP_FORWARD_SECONDS = 30;

/** Implemented by the audio engine; the store drives the element through it. */
export interface AudioController {
    load(url: string, startAt: number): void;
    play(): Promise<void>;
    pause(): void;
    seek(t: number): void;
    setRate(r: PlaybackRate): void;
}

export interface LoadOptions {
    autoplay?: boolean;
    startAt?: number;
}

/** Engine-only: what the <audio> element reports. Omitted fields are left unchanged. */
export interface AudioReport {
    currentTime?: number;
    duration?: number;
    status?: PlayerStatus;
    error?: string;
    rate?: number;
}

export interface AudioState {
    episode: PlayerEpisode | null;
    status: PlayerStatus;
    currentTime: number;
    duration: number;
    rate: PlaybackRate;
    expanded: boolean;
    error?: string;
    /** Bumped by every seek() and skip(), never by playback progress, so observers can tell them apart. */
    seekCount: number;

    load(ep: PlayerEpisode, opts?: LoadOptions): void;
    play(): Promise<void>;
    pause(): void;
    toggle(): Promise<void>;
    seek(t: number): void;
    skip(delta: number): void;
    setRate(r: PlaybackRate): void;
    cycleRate(): void;
    setExpanded(expanded: boolean): void;

    attach(controller: AudioController): void;
    detach(): void;
    _report(report: AudioReport): void;
}

export type AudioStore = ReturnType<typeof createAudioStore>;

function isRate(r: number): r is PlaybackRate {
    return (RATES as readonly number[]).includes(r);
}

/** Factory so tests get a fresh store; the app uses the `audioStore` singleton. */
export function createAudioStore() {
    let controller: AudioController | null = null;
    // Load requested before any controller attached; applied (latest wins) on attach.
    let pending: { url: string; startAt: number; autoplay: boolean } | null = null;
    // Bumped on every play/load so a stale play() rejection cannot clobber newer state.
    let playSeq = 0;

    return createStore<AudioState>()((set, get) => {
        async function startPlayback(): Promise<void> {
            const c = controller;
            if (!c) return;
            const seq = ++playSeq;
            // Already playing: el.play() resolves without firing play/playing, so a
            // "loading" set here would never be cleared.
            if (get().status !== "playing") set({ status: "loading", error: undefined });
            try {
                await c.play();
            } catch {
                // Autoplay policy (NotAllowedError) or an interrupted play (AbortError).
                // Keep "error" if the element's error event already landed.
                if (seq === playSeq && get().status !== "error") set({ status: "paused" });
            }
        }

        return {
            episode: null,
            status: "idle",
            currentTime: 0,
            duration: 0,
            rate: 1,
            expanded: false,
            error: undefined,
            seekCount: 0,

            load(ep, opts = {}) {
                const { autoplay = false } = opts;
                let { startAt } = opts;
                const current = get();
                if (current.episode?.slug === ep.slug) {
                    if (current.status !== "error") {
                        // Same episode: startAt goes through seek(), which bumps seekCount. Callers watching
                        // seekCount (the 60-second preview) treat that as a user seek and drop their auto-stop.
                        if (startAt !== undefined) get().seek(startAt);
                        if (autoplay) void get().play();
                        return;
                    }
                    // Retry after an error: reload the source where it stopped.
                    startAt ??= current.currentTime;
                }
                const max = ep.durationSeconds > 0 ? ep.durationSeconds : Infinity;
                const at = startAt !== undefined && Number.isFinite(startAt)
                    ? Math.min(Math.max(0, startAt), max)
                    : 0;
                playSeq++;
                set({
                    episode: ep,
                    status: autoplay ? "loading" : "paused",
                    currentTime: at,
                    duration: ep.durationSeconds,
                    error: undefined,
                });
                if (!controller) {
                    pending = { url: ep.audioUrl, startAt: at, autoplay };
                    return;
                }
                controller.load(ep.audioUrl, at);
                if (autoplay) void startPlayback();
            },

            async play() {
                if (!get().episode) return;
                if (!controller) {
                    if (pending) pending.autoplay = true;
                    set({ status: "loading" });
                    return;
                }
                await startPlayback();
            },

            pause() {
                if (!get().episode) return;
                playSeq++;
                if (pending) pending.autoplay = false;
                controller?.pause();
                set({ status: "paused" });
            },

            async toggle() {
                const { status } = get();
                if (status === "playing" || status === "loading") get().pause();
                else await get().play();
            },

            seek(t) {
                if (!Number.isFinite(t)) return;
                const { duration } = get();
                const max = duration > 0 ? duration : Infinity;
                const clamped = Math.min(Math.max(0, t), max);
                set({ currentTime: clamped, seekCount: get().seekCount + 1 });
                if (pending) pending.startAt = clamped;
                else controller?.seek(clamped);
            },

            skip(delta) {
                get().seek(get().currentTime + delta);
            },

            setRate(r) {
                if (!isRate(r)) return;
                set({ rate: r });
                controller?.setRate(r);
            },

            cycleRate() {
                const i = RATES.indexOf(get().rate);
                get().setRate(RATES[(i + 1) % RATES.length]);
            },

            setExpanded(expanded) {
                set({ expanded });
            },

            attach(c) {
                controller = c;
                c.setRate(get().rate);
                const p = pending;
                pending = null;
                if (!p) return;
                c.load(p.url, p.startAt);
                if (p.autoplay) void startPlayback();
            },

            detach() {
                controller = null;
            },

            _report(report) {
                const patch: Partial<AudioState> = {};
                if (report.currentTime !== undefined) patch.currentTime = report.currentTime;
                if (report.duration !== undefined && Number.isFinite(report.duration) && report.duration > 0) {
                    patch.duration = report.duration;
                }
                if (report.rate !== undefined && isRate(report.rate)) patch.rate = report.rate;
                if (report.status !== undefined) {
                    patch.status = report.status;
                    patch.error = report.status === "error" ? report.error : undefined;
                } else if (report.error !== undefined) {
                    patch.error = report.error;
                }
                set(patch);
            },
        };
    });
}

/** The app-wide store. Module-level is fine: actions only run in the browser. */
export const audioStore = createAudioStore();

/** React hook: subscribe to a slice of the audio store. */
export function useAudio<T>(selector: (state: AudioState) => T): T {
    return useStore(audioStore, selector);
}
