/**
 * "Hear 60 seconds": play an episode from its hook and pause it automatically after
 * PREVIEW_SECONDS of actual playback. The preview only drives the audio store; the
 * auto-stop is a store subscription with one timer.
 *
 * The auto-stop is dropped (and playback left alone) as soon as the listener takes over:
 * a seek or skip (the store's seekCount moves), a pause or toggle, another episode, an
 * error, or a blocked autoplay. Buffering ("loading") holds the countdown instead of
 * spending it, so a slow network still gets a full minute.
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
    unsubscribe: () => void;
    timer: ReturnType<typeof setTimeout> | null;
    remainingMs: number;
    resumedAt: number;
}

export function createPreviewer(store: AudioStore, seconds = PREVIEW_SECONDS): Previewer {
    let run: Run | null = null;
    const listeners = new Set<() => void>();
    const emit = () => listeners.forEach((l) => l());

    function cancel() {
        const r = run;
        if (!r) return;
        run = null;
        r.unsubscribe();
        if (r.timer !== null) clearTimeout(r.timer);
        emit();
    }

    function finish() {
        cancel();
        store.getState().pause();
    }

    function resume(r: Run) {
        if (r.timer !== null) return;
        r.resumedAt = Date.now();
        r.timer = setTimeout(finish, r.remainingMs);
    }

    function hold(r: Run) {
        if (r.timer === null) return;
        clearTimeout(r.timer);
        r.timer = null;
        r.remainingMs = Math.max(0, r.remainingMs - (Date.now() - r.resumedAt));
    }

    return {
        start(ep, startAt = 0) {
            cancel();
            store.getState().load(ep, { autoplay: true, startAt });
            // Read after load: a same-episode load seeks to startAt itself, which is not the user's seek.
            const seekBase = store.getState().seekCount;
            const r: Run = { slug: ep.slug, unsubscribe: () => {}, timer: null, remainingMs: seconds * 1000, resumedAt: 0 };
            const sync = () => {
                if (run !== r) return;
                const s = store.getState();
                if (s.episode?.slug !== r.slug || s.seekCount !== seekBase) return cancel();
                if (s.status === "playing") resume(r);
                else if (s.status === "loading") hold(r);
                else cancel(); // paused, error or idle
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
