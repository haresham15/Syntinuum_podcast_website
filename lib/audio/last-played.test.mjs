import { test } from "node:test";
import assert from "node:assert/strict";
import { LAST_PLAYED_KEY, parsePlayerEpisode, readLast, saveLast } from "./last-played.ts";

const ep = (o = {}) => ({
    slug: "s3-e3", title: "T", guestNames: "A & B", coverImage: "/c.png", accentHex: "#f00",
    audioUrl: "https://x/a.m4a", durationSeconds: 600, spotifyUrl: "https://s", appleUrl: "https://a", ...o,
});
function mem(initial) {
    const m = new Map(initial === undefined ? [] : [[LAST_PLAYED_KEY, initial]]);
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), m };
}

test("round-trips the episode and floors the time", () => {
    const s = mem();
    saveLast(ep({ youtubeId: "yt" }), 12.9, s);
    assert.deepEqual(readLast(s), { episode: ep({ youtubeId: "yt" }), currentTime: 12 });
});

test("old {slug,currentTime} format is ignored and cleared", () => {
    const s = mem(JSON.stringify({ slug: "s3-e3", currentTime: 5 }));
    assert.equal(readLast(s), null);
    assert.equal(s.m.has(LAST_PLAYED_KEY), false);
});

test("malformed JSON and bad shapes are cleared", () => {
    for (const raw of ["{nope", "null", JSON.stringify({ episode: ep({ audioUrl: 3 }), currentTime: 1 }),
        JSON.stringify({ episode: ep(), currentTime: "1" }), JSON.stringify({ episode: ep(), currentTime: -1 })]) {
        const s = mem(raw);
        assert.equal(readLast(s), null, raw);
        assert.equal(s.m.has(LAST_PLAYED_KEY), false);
    }
});

test("missing record returns null; storage errors are swallowed", () => {
    assert.equal(readLast(mem()), null);
    const boom = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); }, removeItem() {} };
    assert.equal(readLast(boom), null);
    saveLast(ep(), 1, boom);
});

test("parsePlayerEpisode drops unknown fields", () => {
    assert.equal("extra" in parsePlayerEpisode({ ...ep(), extra: 1 }), false);
});
