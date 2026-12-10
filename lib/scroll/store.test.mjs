import { test } from "node:test";
import assert from "node:assert/strict";
import { createScrollStore } from "./store.ts";

/** Records stop/start/scrollTo calls; stands in for a Lenis instance. */
function fakeEngine() {
    const calls = [];
    return {
        calls,
        stop: () => calls.push("stop"),
        start: () => calls.push("start"),
        resize: () => calls.push("resize"),
        scrollTo: (target, opts) => calls.push(["scrollTo", target, opts]),
    };
}

test("starts at the top, dark, unlocked, with no engine", () => {
    const s = createScrollStore().getState();
    assert.equal(s.progress, 0);
    assert.equal(s.velocity, 0);
    assert.equal(s.direction, 0);
    assert.equal(s.reduced, false);
    assert.equal(s.activeAct, null);
    assert.equal(s.polarity, "dark");
    assert.equal(s.lenis, null);
    assert.equal(s.locks, 0);
});

test("setScroll clamps progress to 0..1 and normalises direction to a sign", () => {
    const store = createScrollStore();
    store.getState().setScroll({ progress: 1.4, velocity: 12.5, direction: 3 });
    assert.equal(store.getState().progress, 1);
    assert.equal(store.getState().velocity, 12.5);
    assert.equal(store.getState().direction, 1);
    store.getState().setScroll({ progress: -0.2, velocity: -4, direction: -0.5 });
    assert.equal(store.getState().progress, 0);
    assert.equal(store.getState().velocity, -4);
    assert.equal(store.getState().direction, -1);
    store.getState().setScroll({ direction: 0 });
    assert.equal(store.getState().direction, 0);
});

test("setScroll leaves omitted fields alone and ignores non-finite input", () => {
    const store = createScrollStore();
    store.getState().setScroll({ progress: 0.25, velocity: 3, direction: 1 });
    store.getState().setScroll({ progress: Number.NaN, velocity: Number.POSITIVE_INFINITY, direction: Number.NaN });
    assert.equal(store.getState().progress, 0.25);
    assert.equal(store.getState().velocity, 3);
    assert.equal(store.getState().direction, 1);
    store.getState().setScroll({ velocity: 0 });
    assert.equal(store.getState().progress, 0.25);
    assert.equal(store.getState().velocity, 0);
});

test("setScroll with unchanged values does not notify subscribers", () => {
    const store = createScrollStore();
    store.getState().setScroll({ progress: 0.5, velocity: 1, direction: 1 });
    let n = 0;
    const unsub = store.subscribe(() => n++);
    store.getState().setScroll({ progress: 0.5, velocity: 1, direction: 1 });
    store.getState().setScroll({});
    assert.equal(n, 0);
    store.getState().setScroll({ progress: 0.6 });
    assert.equal(n, 1);
    unsub();
});

test("setReduced, setActiveAct and setPolarity update their fields", () => {
    const store = createScrollStore();
    store.getState().setReduced(true);
    store.getState().setActiveAct("act-hero");
    store.getState().setPolarity("light");
    assert.equal(store.getState().reduced, true);
    assert.equal(store.getState().activeAct, "act-hero");
    assert.equal(store.getState().polarity, "light");
    store.getState().setActiveAct(null);
    assert.equal(store.getState().activeAct, null);
});

test("setPolarity ignores values other than dark and light", () => {
    const store = createScrollStore();
    store.getState().setPolarity("light");
    store.getState().setPolarity("sepia");
    assert.equal(store.getState().polarity, "light");
});

test("lockScroll stops the engine on the first lock and starts it on the last release", () => {
    const store = createScrollStore();
    const engine = fakeEngine();
    store.getState().setLenis(engine);
    const releaseA = store.getState().lockScroll();
    const releaseB = store.getState().lockScroll();
    assert.deepEqual(engine.calls, ["stop"]);
    assert.equal(store.getState().locks, 2);
    releaseA();
    assert.deepEqual(engine.calls, ["stop"]);
    releaseB();
    assert.deepEqual(engine.calls, ["stop", "start"]);
    assert.equal(store.getState().locks, 0);
});

test("a release function only counts once", () => {
    const store = createScrollStore();
    const engine = fakeEngine();
    store.getState().setLenis(engine);
    const releaseA = store.getState().lockScroll();
    const releaseB = store.getState().lockScroll();
    releaseA();
    releaseA();
    assert.equal(store.getState().locks, 1);
    assert.deepEqual(engine.calls, ["stop"]);
    releaseB();
    assert.deepEqual(engine.calls, ["stop", "start"]);
});

test("an engine set while locked is stopped right away; locking without an engine still counts", () => {
    const store = createScrollStore();
    const release = store.getState().lockScroll();
    assert.equal(store.getState().locks, 1);
    const engine = fakeEngine();
    store.getState().setLenis(engine);
    assert.deepEqual(engine.calls, ["stop"]);
    release();
    assert.deepEqual(engine.calls, ["stop", "start"]);
    store.getState().setLenis(null);
    assert.equal(store.getState().lenis, null);
    store.getState().lockScroll()();
    assert.equal(store.getState().locks, 0);
});
