import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { createAudioStore } from "./store.ts";
import { createPreviewer, PREVIEW_SECONDS } from "./preview.ts";

const ep = (slug, o = {}) => ({
    slug,
    title: `Title ${slug}`,
    guestNames: "A",
    coverImage: `/media/${slug}.png`,
    accentHex: "#ff0000",
    audioUrl: `https://anchor.fm/${slug}.m4a`,
    durationSeconds: 3000,
    spotifyUrl: "https://open.spotify.com/show/x",
    appleUrl: "https://podcasts.apple.com/x",
    ...o,
});

function fakeController({ reject = false } = {}) {
    const calls = [];
    return {
        calls,
        load: (url, startAt) => calls.push(["load", url, startAt]),
        play: () => {
            calls.push(["play"]);
            return reject ? Promise.reject(new DOMException("blocked", "NotAllowedError")) : Promise.resolve();
        },
        pause: () => calls.push(["pause"]),
        seek: (t) => calls.push(["seek", t]),
        setRate: (r) => calls.push(["setRate", r]),
    };
}

const pauses = (c) => c.calls.filter((x) => x[0] === "pause").length;
const flush = () => new Promise((r) => setImmediate(r));

function setup(controllerOpts) {
    const store = createAudioStore();
    const c = fakeController(controllerOpts);
    store.getState().attach(c);
    const previewer = createPreviewer(store);
    return { store, c, previewer };
}

/** What the audio element reports once playback really starts. */
const playing = (store) => store.getState()._report({ status: "playing" });

beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
afterEach(() => mock.timers.reset());

test("PREVIEW_SECONDS is 60", () => {
    assert.equal(PREVIEW_SECONDS, 60);
});

test("start loads the episode at 0 with autoplay when no hook is given", () => {
    const { c, previewer } = setup();
    previewer.start(ep("a"));
    assert.deepEqual(c.calls.slice(1), [["load", "https://anchor.fm/a.m4a", 0], ["play"]]);
    assert.equal(previewer.getActive(), "a");
});

test("start honours a hook start time", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"), 754);
    assert.deepEqual(c.calls[1], ["load", "https://anchor.fm/a.m4a", 754]);
    assert.equal(store.getState().currentTime, 754);
});

test("pauses automatically after 60 seconds of playback", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(59_999);
    assert.equal(pauses(c), 0);
    assert.equal(previewer.getActive(), "a");
    mock.timers.tick(1);
    assert.equal(pauses(c), 1);
    assert.equal(store.getState().status, "paused");
    assert.equal(previewer.getActive(), null);
});

test("the countdown starts when playback starts, not on the click", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    mock.timers.tick(5_000); // still loading
    playing(store);
    mock.timers.tick(59_999);
    assert.equal(pauses(c), 0);
    mock.timers.tick(1);
    assert.equal(pauses(c), 1);
});

test("buffering holds the countdown", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(30_000);
    store.getState()._report({ currentTime: 30, status: "loading" });
    mock.timers.tick(60_000);
    assert.equal(pauses(c), 0);
    playing(store);
    mock.timers.tick(29_999);
    assert.equal(pauses(c), 0);
    mock.timers.tick(1);
    assert.equal(pauses(c), 1);
});

test("playback progress reports do not cancel", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    for (let t = 1; t <= 59; t++) {
        mock.timers.tick(1_000);
        store.getState()._report({ currentTime: t });
    }
    assert.equal(previewer.getActive(), "a");
    mock.timers.tick(1_000);
    assert.equal(pauses(c), 1);
});

test("counts media time: at 2x it stops after 30 seconds of wall time", () => {
    const { c, store, previewer } = setup();
    store.getState().setRate(2);
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(29_999);
    assert.equal(pauses(c), 0);
    mock.timers.tick(1);
    assert.equal(pauses(c), 1);
});

test("a rate change mid-preview rescales what is left", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(20_000);
    store.getState()._report({ currentTime: 20 });
    store.getState().setRate(2); // 40 s of audio left = 20 s of wall time
    mock.timers.tick(19_999);
    assert.equal(pauses(c), 0);
    mock.timers.tick(1);
    assert.equal(pauses(c), 1);
});

test("counts from the hook start, and a reported position past the minute stops at once", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"), 754);
    playing(store);
    store.getState()._report({ currentTime: 813.9 });
    assert.equal(pauses(c), 0);
    // timers can lag in a background tab; the element's own position still ends the preview
    store.getState()._report({ currentTime: 814 });
    assert.equal(pauses(c), 1);
    assert.equal(previewer.getActive(), null);
});

for (const [name, act] of [
    ["seek", (s) => s.getState().seek(500)],
    ["skip forward", (s) => s.getState().skip(30)],
    ["skip back", (s) => s.getState().skip(-15)],
]) {
    test(`a user ${name} cancels the auto-stop and playback continues`, () => {
        const { c, store, previewer } = setup();
        previewer.start(ep("a"));
        playing(store);
        mock.timers.tick(10_000);
        act(store);
        assert.equal(previewer.getActive(), null);
        mock.timers.tick(120_000);
        assert.equal(pauses(c), 0);
        assert.equal(store.getState().status, "playing");
    });
}

test("pause (or toggle) cancels; resuming plays on without an auto-stop", async () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(10_000);
    await store.getState().toggle();
    assert.equal(previewer.getActive(), null);
    await store.getState().toggle();
    playing(store);
    mock.timers.tick(120_000);
    assert.equal(pauses(c), 1); // only the user's pause
    assert.equal(store.getState().status, "playing");
});

test("picking another episode cancels", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    store.getState().load(ep("b"), { autoplay: true });
    assert.equal(previewer.getActive(), null);
    playing(store);
    mock.timers.tick(120_000);
    assert.equal(pauses(c), 0);
    assert.equal(store.getState().episode.slug, "b");
});

test("an error cancels", () => {
    const { store, previewer } = setup();
    previewer.start(ep("a"));
    store.getState()._report({ status: "error", error: "x" });
    assert.equal(previewer.getActive(), null);
});

test("a blocked autoplay cancels", async () => {
    const { store, previewer } = setup({ reject: true });
    previewer.start(ep("a"));
    await flush();
    assert.equal(store.getState().status, "paused");
    assert.equal(previewer.getActive(), null);
});

test("previewing the episode already playing restarts it at the hook without cancelling itself", () => {
    const { c, store, previewer } = setup();
    store.getState().load(ep("a"), { autoplay: true });
    playing(store);
    store.getState()._report({ currentTime: 900 });
    previewer.start(ep("a"), 120);
    assert.deepEqual(c.calls.filter((x) => x[0] === "seek"), [["seek", 120]]);
    assert.equal(previewer.getActive(), "a");
    mock.timers.tick(60_000);
    assert.equal(pauses(c), 1);
});

test("starting a new preview replaces the old one and its countdown", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(50_000);
    previewer.start(ep("b"));
    assert.equal(previewer.getActive(), "b");
    playing(store);
    mock.timers.tick(59_999);
    assert.equal(pauses(c), 0);
    mock.timers.tick(1);
    assert.equal(pauses(c), 1);
    assert.equal(store.getState().episode.slug, "b");
});

test("stop cancels and pauses", () => {
    const { c, store, previewer } = setup();
    previewer.start(ep("a"));
    playing(store);
    previewer.stop();
    assert.equal(previewer.getActive(), null);
    assert.equal(pauses(c), 1);
    assert.equal(store.getState().status, "paused");
    mock.timers.tick(120_000);
    assert.equal(pauses(c), 1);
});

test("subscribers hear start and end", () => {
    const { store, previewer } = setup();
    const seen = [];
    const off = previewer.subscribe(() => seen.push(previewer.getActive()));
    previewer.start(ep("a"));
    playing(store);
    mock.timers.tick(60_000);
    off();
    previewer.start(ep("b"));
    assert.deepEqual(seen, ["a", null]);
});
