/**
 * "Hear 60 seconds": play an episode from its hook and pause it automatically after
 * PREVIEW_SECONDS of audio. The preview only drives the audio store; the auto-stop is a store
 * subscription with one timer.
 *
 * The minute is media time: it ends when the position reaches start + 60 s, so at 2x it lasts
 * 30 s of wall time. While playing, one timer is armed for (what is left) / rate and re-armed on
 * every position or rate report; a reported position at or past the end stops it at once, so a
 * throttled background-tab timer can't overrun. Buffering ("loading") disarms the timer.
 *
 * The auto-stop is dropped (and playback left alone) as soon as the listener takes over:
 * a seek or skip (the store's seekCount moves), a pause or toggle, another episode, an
 * error, or a blocked autoplay.
 *
 * Module state, not component state: the preview keeps running across route changes,
 * like the deck it plays through.
 */
import { useSyncExternalStore } from "react";
import { audioStore, type AudioStore } from "./store.ts";
import type { PlayerEpisode } from "../content/types.ts";

export const PREVIEW_SECONDS = 60;

export interface Previewer {
    /** Load `ep` at `startAt` (default 0) with autoplay and arm the auto-stop. Replaces any running preview. */
    start(ep: PlayerEpisode, startAt?: number): void;
    /** Drop the auto-stop and pause playback. */
    stop(): void;
    /** Drop the auto-stop and leave playback as it is. */
    cancel(): void;
    /** Slug of the episode being previewed, or null. */
    getActive(): string | null;
    subscribe(listener: () => void): () => void;
}

interface Run {
    slug: string;
    /** Media position (s) at which the preview ends. */
    endAt: number;
    unsubscribe: () => void;
    timer: ReturnType<typeof setTimeout> | null;
    /** "currentTime|rate" the timer was armed for; re-armed only when it changes. */
    armedFor: string;
}

export function createPreviewer(store: AudioStore, seconds = PREVIEW_SECONDS): Previewer {
    let run: Run | null = null;
    const listeners = new Set<() => void>();
    const emit = () => listeners.forEach((l) => l());

    function disarm(r: Run) {
        if (r.timer !== null) clearTimeout(r.timer);
        r.timer = null;
        r.armedFor = "";
    }

    function cancel() {
        const r = run;
        if (!r) return;
        run = null;
        r.unsubscribe();
        disarm(r);
        emit();
    }

    function finish() {
        cancel();
        store.getState().pause();
    }

    return {
        start(ep, startAt = 0) {
            cancel();
            store.getState().load(ep, { autoplay: true, startAt });
            // Read after load: a same-episode load seeks to startAt itself, which is not the user's seek.
            const after = store.getState();
            const seekBase = after.seekCount;
            const r: Run = { slug: ep.slug, endAt: after.currentTime + seconds, unsubscribe: () => {}, timer: null, armedFor: "" };
            const sync = () => {
                if (run !== r) return;
                const s = store.getState();
                if (s.episode?.slug !== r.slug || s.seekCount !== seekBase) return cancel();
                if (s.status === "playing") {
                    if (s.currentTime >= r.endAt) return finish();
                    const rate = s.rate > 0 ? s.rate : 1;
                    const key = `${s.currentTime}|${rate}`;
                    if (r.timer !== null && r.armedFor === key) return;
                    disarm(r);
                    r.armedFor = key;
                    r.timer = setTimeout(finish, ((r.endAt - s.currentTime) / rate) * 1000);
                } else if (s.status === "loading") {
                    disarm(r);
                } else {
                    cancel(); // paused, error or idle
                }
            };
            run = r;
            r.unsubscribe = store.subscribe(sync);
            sync();
            if (run === r) emit();
        },
        stop() {
            cancel();
            store.getState().pause();
        },
        cancel,
        getActive: () => run?.slug ?? null,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
}

/** The app-wide previewer, driving the app-wide audio store. */
export const previewer = createPreviewer(audioStore);

/** React hook: true while `slug` is being previewed. */
export function usePreviewing(slug: string): boolean {
    return useSyncExternalStore(
        previewer.subscribe,
        () => previewer.getActive() === slug,
        () => false,
    );
}
