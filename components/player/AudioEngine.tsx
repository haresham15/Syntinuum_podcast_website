"use client";

/**
 * The single <audio> element for the whole site. Mounted once in the root layout,
 * so playback survives route changes. It implements AudioController for the store
 * and reports element events back through `_report`. No UI.
 *
 * No `crossOrigin` and no Web Audio graph: the audio CDN sends no CORS headers,
 * and routing it through createMediaElementSource would mute it.
 */
import { useEffect, useRef } from "react";
import type { PlayerEpisode } from "@/lib/content/types";
import {
    audioStore,
    SKIP_BACK_SECONDS,
    SKIP_FORWARD_SECONDS,
    type AudioController,
    type PlaybackRate,
} from "@/lib/audio/store";

export const LAST_PLAYED_KEY = "syntinuum:last";
const PERSIST_EVERY_MS = 5000;
const TIMEUPDATE_EVERY_MS = 250;

interface LastPlayed {
    slug: string;
    currentTime: number;
}

function saveLast(slug: string, currentTime: number) {
    try {
        const value: LastPlayed = { slug, currentTime: Math.floor(currentTime) };
        localStorage.setItem(LAST_PLAYED_KEY, JSON.stringify(value));
    } catch {
        // Storage full or blocked (private mode): resuming is a nicety, not required.
    }
}

function readLast(): LastPlayed | null {
    try {
        const raw = localStorage.getItem(LAST_PLAYED_KEY);
        if (!raw) return null;
        const v: unknown = JSON.parse(raw);
        if (
            v && typeof v === "object" &&
            typeof (v as LastPlayed).slug === "string" &&
            typeof (v as LastPlayed).currentTime === "number" &&
            Number.isFinite((v as LastPlayed).currentTime)
        ) {
            return v as LastPlayed;
        }
    } catch {
        // Corrupt JSON or blocked storage.
    }
    return null;
}

/**
 * Cue the last-played episode at its saved position, without autoplay.
 * For the deck (Task 2.2) to call once on mount. Does nothing if an episode is
 * already loaded or the saved slug is unknown. Returns the restored episode.
 */
export function restoreLast(
    catalogLookup: (slug: string) => PlayerEpisode | undefined,
): PlayerEpisode | null {
    if (typeof window === "undefined" || audioStore.getState().episode) return null;
    const last = readLast();
    if (!last) return null;
    const ep = catalogLookup(last.slug);
    if (!ep) return null;
    audioStore.getState().load(ep, { startAt: last.currentTime, autoplay: false });
    return ep;
}

const MEDIA_ERRORS: Record<number, string> = {
    1: "Playback was aborted.",
    2: "A network error stopped the audio.",
    3: "The audio could not be decoded.",
    4: "The audio source is not available.",
};

export default function AudioEngine() {
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const { _report } = audioStore.getState();
        let startAt = 0;
        let rate: PlaybackRate = 1;
        let lastTick = 0;
        let lastSave = 0;

        const persist = () => {
            const slug = audioStore.getState().episode?.slug;
            if (slug) saveLast(slug, el.currentTime);
            lastSave = Date.now();
        };

        const controller: AudioController = {
            load(url, at) {
                startAt = at;
                el.src = url;
                el.load();
            },
            async play() {
                await el.play();
                // If it was already playing, no play/playing event fires; settle here.
                if (!el.paused) _report({ status: "playing" });
            },
            pause: () => el.pause(),
            seek(t) {
                // Before metadata the element cannot seek; apply on loadedmetadata.
                if (el.readyState >= HTMLMediaElement.HAVE_METADATA) el.currentTime = t;
                else startAt = t;
            },
            setRate(r) {
                rate = r;
                // load() resets playbackRate to defaultPlaybackRate, so set both.
                el.defaultPlaybackRate = r;
                el.playbackRate = r;
            },
        };

        const onLoadedMetadata = () => {
            el.playbackRate = rate;
            if (startAt > 0) el.currentTime = startAt;
            startAt = 0;
            _report({ duration: el.duration, currentTime: el.currentTime });
        };
        const onDurationChange = () => _report({ duration: el.duration });
        const onPlay = () => _report({ status: "loading" });
        // Queued playing/waiting events can land after a pause; ignore them then.
        const onPlaying = () => {
            if (el.paused) return;
            _report({ status: "playing" });
        };
        const onWaiting = () => {
            if (el.paused) return;
            _report({ status: "loading" });
        };
        const onPause = () => {
            // A queued pause from swapping src can land after a new play() call.
            if (!el.paused) return;
            _report({ status: "paused", currentTime: el.currentTime });
            persist();
        };
        const onEnded = () => {
            _report({ status: "paused", currentTime: el.currentTime });
            const slug = audioStore.getState().episode?.slug;
            if (slug) saveLast(slug, 0);
        };
        const onError = () => {
            if (!el.error) return;
            _report({ status: "error", error: MEDIA_ERRORS[el.error.code] ?? "Playback failed." });
        };
        const onRateChange = () => _report({ rate: el.playbackRate });
        const onTimeUpdate = () => {
            const now = Date.now();
            if (now - lastTick < TIMEUPDATE_EVERY_MS) return;
            lastTick = now;
            _report({ currentTime: el.currentTime });
            if (!el.paused && now - lastSave >= PERSIST_EVERY_MS) persist();
        };

        const events: [string, () => void][] = [
            ["loadedmetadata", onLoadedMetadata],
            ["durationchange", onDurationChange],
            ["play", onPlay],
            ["playing", onPlaying],
            ["waiting", onWaiting],
            ["pause", onPause],
            ["ended", onEnded],
            ["error", onError],
            ["ratechange", onRateChange],
            ["timeupdate", onTimeUpdate],
        ];
        for (const [type, fn] of events) el.addEventListener(type, fn);
        audioStore.getState().attach(controller);

        // MediaSession: lock screen / hardware keys drive the store, like any UI.
        const ms = typeof navigator !== "undefined" ? navigator.mediaSession : undefined;
        const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
            ["play", () => void audioStore.getState().play()],
            ["pause", () => audioStore.getState().pause()],
            ["seekbackward", (d) => audioStore.getState().skip(-(d.seekOffset ?? -SKIP_BACK_SECONDS))],
            ["seekforward", (d) => audioStore.getState().skip(d.seekOffset ?? SKIP_FORWARD_SECONDS)],
            ["seekto", (d) => { if (d.seekTime !== undefined) audioStore.getState().seek(d.seekTime); }],
        ];
        const setHandlers = (on: boolean) => {
            if (!ms) return;
            for (const [action, fn] of handlers) {
                try {
                    ms.setActionHandler(action, on ? fn : null);
                } catch {
                    // Action not supported by this browser.
                }
            }
        };
        setHandlers(true);

        const syncSession = (ep: PlayerEpisode | null) => {
            if (!ms || typeof MediaMetadata === "undefined") return;
            ms.metadata = ep
                ? new MediaMetadata({
                    title: ep.title,
                    artist: ep.guestNames,
                    album: "Syntinuum",
                    artwork: [{ src: new URL(ep.coverImage, location.href).href }],
                })
                : null;
        };
        syncSession(audioStore.getState().episode);
        const unsubscribe = audioStore.subscribe((s, prev) => {
            if (s.episode !== prev.episode) syncSession(s.episode);
            if (ms && s.status !== prev.status) {
                ms.playbackState = s.status === "playing" || s.status === "loading" ? "playing"
                    : s.episode ? "paused" : "none";
            }
        });

        return () => {
            unsubscribe();
            setHandlers(false);
            audioStore.getState().detach();
            for (const [type, fn] of events) el.removeEventListener(type, fn);
        };
    }, []);

    return <audio ref={audioRef} preload="metadata" hidden />;
}
