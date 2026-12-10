import { test } from "node:test";
import assert from "node:assert/strict";
import { createAudioStore, RATES, SKIP_BACK_SECONDS, SKIP_FORWARD_SECONDS } from "./store.ts";

const ep = (slug, o = {}) => ({
    slug,
    title: `Title ${slug}`,
    guestNames: "A & B",
    coverImage: `/media/${slug}.png`,
    accentHex: "#ff0000",
    audioUrl: `https://anchor.fm/${slug}.m4a`,
    durationSeconds: 600,
    spotifyUrl: "https://open.spotify.com/show/x",
    appleUrl: "https://podcasts.apple.com/x",
    ...o,
});

/** Records every call; play() resolves unless `reject` is set. */
function fakeController({ reject = false } = {}) {
    const calls = [];
    return {
        calls,
        load: (url, startAt) => calls.push(["load", url, startAt]),
        play: () => {
            calls.push(["play"]);
            return reject
                ? Promise.reject(new DOMException("blocked", "NotAllowedError"))
                : Promise.resolve();
        },
        pause: () => calls.push(["pause"]),
        seek: (t) => calls.push(["seek", t]),
        setRate: (r) => calls.push(["setRate", r]),
    };
}

const names = (c) => c.calls.map((x) => x[0]);

test("initial state is idle with nothing loaded", () => {
    const s = createAudioStore().getState();
    assert.equal(s.episode, null);
    assert.equal(s.status, "idle");
    assert.equal(s.currentTime, 0);
    assert.equal(s.duration, 0);
    assert.equal(s.rate, 1);
    assert.equal(s.expanded, false);
    assert.equal(s.error, undefined);
});

test("seek clamps to [0, duration] and forwards to the controller", () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"));
    store.getState()._report({ duration: 100 });

    store.getState().seek(-5);
    assert.equal(store.getState().currentTime, 0);
    store.getState().seek(250);
    assert.equal(store.getState().currentTime, 100);
    store.getState().seek(42.5);
    assert.equal(store.getState().currentTime, 42.5);
    assert.deepEqual(c.calls.filter((x) => x[0] === "seek"), [["seek", 0], ["seek", 100], ["seek", 42.5]]);
});

test("seek before metadata clamps against the catalog duration", () => {
    const store = createAudioStore();
    store.getState().attach(fakeController());
    store.getState().load(ep("a", { durationSeconds: 300 }));
    assert.equal(store.getState().duration, 300);
    store.getState().seek(999);
    assert.equal(store.getState().currentTime, 300);
});

test("skip moves by delta and clamps at both ends", () => {
    const store = createAudioStore();
    store.getState().attach(fakeController());
    store.getState().load(ep("a"));
    store.getState()._report({ duration: 100 });

    store.getState().seek(10);
    store.getState().skip(SKIP_BACK_SECONDS);
    assert.equal(store.getState().currentTime, 0);
    store.getState().skip(SKIP_FORWARD_SECONDS);
    assert.equal(store.getState().currentTime, 30);
    store.getState().seek(90);
    store.getState().skip(SKIP_FORWARD_SECONDS);
    assert.equal(store.getState().currentTime, 100);
    assert.equal(SKIP_BACK_SECONDS, -15);
    assert.equal(SKIP_FORWARD_SECONDS, 30);
});

test("cycleRate goes 1 -> 1.25 -> 1.5 -> 2 -> 1 and drives the controller", () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    assert.deepEqual([...RATES], [1, 1.25, 1.5, 2]);
    const seen = [];
    for (let i = 0; i < 4; i++) {
        store.getState().cycleRate();
        seen.push(store.getState().rate);
    }
    assert.deepEqual(seen, [1.25, 1.5, 2, 1]);
    assert.deepEqual(c.calls.filter((x) => x[0] === "setRate").map((x) => x[1]), [1, 1.25, 1.5, 2, 1]);
});

test("setRate ignores values outside the allowed set", () => {
    const store = createAudioStore();
    store.getState().setRate(1.5);
    store.getState().setRate(3);
    assert.equal(store.getState().rate, 1.5);
});

test("load of a new slug loads the url and resets position", async () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"), { startAt: 12 });
    let s = store.getState();
    assert.equal(s.episode.slug, "a");
    assert.equal(s.currentTime, 12);
    assert.equal(s.status, "paused");
    assert.deepEqual(c.calls.at(-1), ["load", "https://anchor.fm/a.m4a", 12]);

    store.getState()._report({ currentTime: 50, status: "playing" });
    store.getState().load(ep("b"), { autoplay: true });
    await Promise.resolve();
    s = store.getState();
    assert.equal(s.episode.slug, "b");
    assert.equal(s.currentTime, 0);
    assert.equal(s.status, "loading");
    assert.deepEqual(c.calls.slice(-2), [["load", "https://anchor.fm/b.m4a", 0], ["play"]]);
});

test("load of the same slug does not reload; it only seeks and plays if asked", () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"));
    store.getState()._report({ duration: 600, currentTime: 100 });
    const before = c.calls.length;

    store.getState().load(ep("a"));
    assert.equal(c.calls.length, before, "no-op without options");
    assert.equal(store.getState().currentTime, 100);

    store.getState().load(ep("a"), { startAt: 200 });
    assert.deepEqual(c.calls.slice(before), [["seek", 200]]);

    store.getState().load(ep("a"), { autoplay: true });
    assert.deepEqual(names(c).slice(before), ["seek", "play"]);
    assert.equal(names(c).filter((n) => n === "load").length, 1);
});

test("load of the same slug after an error reloads the source (retry)", () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"));
    store.getState()._report({ currentTime: 80, status: "error", error: "A network error stopped the audio." });
    const before = c.calls.length;
    store.getState().load(ep("a"), { autoplay: true });
    assert.deepEqual(c.calls.slice(before), [["load", "https://anchor.fm/a.m4a", 80], ["play"]]);
    assert.equal(store.getState().error, undefined);
});

test("load before attach is queued and applied on attach (latest wins)", () => {
    const store = createAudioStore();
    store.getState().load(ep("a"), { startAt: 5 });
    store.getState().load(ep("b"), { startAt: 7, autoplay: true });
    assert.equal(store.getState().episode.slug, "b");

    const c = fakeController();
    store.getState().attach(c);
    assert.deepEqual(c.calls, [
        ["setRate", 1],
        ["load", "https://anchor.fm/b.m4a", 7],
        ["play"],
    ]);

    // A second attach (e.g. React StrictMode remount) does not replay the queue.
    store.getState().detach();
    const c2 = fakeController();
    store.getState().attach(c2);
    assert.deepEqual(c2.calls, [["setRate", 1]]);
});

test("seek and pause before attach update the queued load", () => {
    const store = createAudioStore();
    store.getState().load(ep("a"), { autoplay: true });
    store.getState().seek(40);
    store.getState().pause();
    const c = fakeController();
    store.getState().attach(c);
    assert.deepEqual(c.calls, [["setRate", 1], ["load", "https://anchor.fm/a.m4a", 40]]);
    assert.equal(store.getState().status, "paused");
});

test("play() rejection (autoplay policy) ends in paused without throwing", async () => {
    const store = createAudioStore();
    store.getState().attach(fakeController({ reject: true }));
    store.getState().load(ep("a"));
    await assert.doesNotReject(store.getState().play());
    assert.equal(store.getState().status, "paused");

    store.getState().load(ep("b"), { autoplay: true });
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(store.getState().status, "paused");
});

test("a stale play() rejection does not clobber a newer load", async () => {
    const store = createAudioStore();
    let rejectFirst;
    const c = fakeController();
    c.play = () => {
        c.calls.push(["play"]);
        if (!rejectFirst) return new Promise((_, rej) => { rejectFirst = rej; });
        return Promise.resolve();
    };
    store.getState().attach(c);
    store.getState().load(ep("a"), { autoplay: true });
    store.getState().load(ep("b"), { autoplay: true });
    rejectFirst(new DOMException("interrupted", "AbortError"));
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(store.getState().status, "loading");
});

test("toggle plays when paused and pauses when playing or loading", async () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"));
    await store.getState().toggle();
    assert.equal(store.getState().status, "loading");
    assert.equal(c.calls.at(-1)[0], "play");
    await store.getState().toggle();
    assert.equal(store.getState().status, "paused");
    assert.equal(c.calls.at(-1)[0], "pause");
    store.getState()._report({ status: "playing" });
    await store.getState().toggle();
    assert.equal(c.calls.at(-1)[0], "pause");
});

test("play with no episode is a no-op", async () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    await store.getState().play();
    assert.equal(store.getState().status, "idle");
    assert.deepEqual(names(c), ["setRate"]);
});

test("_report merges only provided fields and records errors", () => {
    const store = createAudioStore();
    store.getState().load(ep("a"));
    store.getState()._report({ currentTime: 3 });
    assert.equal(store.getState().currentTime, 3);
    assert.equal(store.getState().duration, 600);
    store.getState()._report({ status: "error", error: "Network error" });
    assert.equal(store.getState().status, "error");
    assert.equal(store.getState().error, "Network error");
    store.getState()._report({ status: "playing" });
    assert.equal(store.getState().error, undefined);
});

test("play while already playing keeps status playing (same-slug autoplay, MediaSession play)", async () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"));
    store.getState()._report({ status: "playing" });

    store.getState().load(ep("a"), { autoplay: true });
    assert.equal(store.getState().status, "playing");
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(store.getState().status, "playing");

    await store.getState().play();
    assert.equal(store.getState().status, "playing");
    assert.equal(names(c).filter((n) => n === "load").length, 1);
});

test("a play() rejection after the error event keeps status error", async () => {
    const store = createAudioStore();
    let rejectPlay;
    const c = fakeController();
    c.play = () => new Promise((_, rej) => { rejectPlay = rej; });
    store.getState().attach(c);
    store.getState().load(ep("a"), { autoplay: true });
    store.getState()._report({ status: "error", error: "The audio source is not available." });
    rejectPlay(new DOMException("no source", "NotSupportedError"));
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(store.getState().status, "error");
    assert.equal(store.getState().error, "The audio source is not available.");
});

test("seek and skip ignore non-finite input", () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a"));
    store.getState().seek(42);
    const before = c.calls.length;
    store.getState().seek(NaN);
    store.getState().seek(Infinity);
    store.getState().skip(NaN);
    store.getState().skip(-Infinity);
    assert.equal(store.getState().currentTime, 42);
    assert.equal(c.calls.length, before, "controller not called for bad input");
});

test("a new-slug load clamps startAt to the catalog duration", () => {
    const store = createAudioStore();
    const c = fakeController();
    store.getState().attach(c);
    store.getState().load(ep("a", { durationSeconds: 600 }), { startAt: 9999 });
    assert.equal(store.getState().currentTime, 600);
    assert.deepEqual(c.calls.at(-1), ["load", "https://anchor.fm/a.m4a", 600]);

    store.getState().load(ep("b"), { startAt: NaN });
    assert.equal(store.getState().currentTime, 0);
    assert.deepEqual(c.calls.at(-1), ["load", "https://anchor.fm/b.m4a", 0]);
});

test("setExpanded toggles the deck flag", () => {
    const store = createAudioStore();
    store.getState().setExpanded(true);
    assert.equal(store.getState().expanded, true);
    store.getState().setExpanded(false);
    assert.equal(store.getState().expanded, false);
});

test("seek and skip bump seekCount; playback reports and loads do not", () => {
    const store = createAudioStore();
    store.getState().attach(fakeController());
    store.getState().load(ep("a"), { startAt: 30 });
    assert.equal(store.getState().seekCount, 0);
    store.getState()._report({ currentTime: 31, status: "playing" });
    assert.equal(store.getState().seekCount, 0);
    store.getState().seek(100);
    store.getState().skip(SKIP_FORWARD_SECONDS);
    assert.equal(store.getState().seekCount, 2);
});
