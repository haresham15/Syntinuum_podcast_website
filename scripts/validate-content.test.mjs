import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEpisodes } from "./validate-content.lib.mjs";

const fileExists = () => true;

function ep(over = {}, mediaOver = {}) {
    return {
        slug: "s1-e1",
        season: 1,
        episodeNumber: 1,
        title: "T",
        product: "P",
        guests: [{ name: "Jane Doe" }],
        domains: ["AI & Data"],
        tags: [],
        releaseDate: "2024-01-01T00:00:00.000Z",
        durationSeconds: 1000,
        summary: "s",
        showNotes: "n",
        takeaways: ["a", "b", "c"],
        chapters: [
            { timeSeconds: 0, label: "x" },
            { timeSeconds: 100, label: "y" },
        ],
        media: {
            coverImage: "/media/s1/9.png",
            accentHex: "#A27F72",
            rssAudioUrl: "https://example.com/a.mp3",
            youtubeId: "YKkqn0x3mEQ",
            spotifyUrl: "https://x",
            appleUrl: "https://x",
            ...mediaOver,
        },
        ...over,
    };
}

const run = (episodes, opts = { fileExists }) => validateEpisodes(episodes, opts);
const has = (errs, re) => errs.some((e) => re.test(e));

test("valid episode passes", () => {
    assert.deepEqual(run([ep()]), []);
});

test("duplicate slug", () => {
    assert.ok(has(run([ep(), ep()]), /s1-e1: duplicate slug/));
});

test("bad slug format", () => {
    assert.ok(has(run([ep({ slug: "s4-e1" })]), /s4-e1: slug/));
});

test("season mismatch", () => {
    assert.ok(has(run([ep({ season: 2 })]), /s1-e1: season/));
});

test("episodeNumber mismatch", () => {
    assert.ok(has(run([ep({ episodeNumber: 5 })]), /s1-e1: episodeNumber/));
});

test("unparseable releaseDate", () => {
    assert.ok(has(run([ep({ releaseDate: "nope" })]), /releaseDate/));
});

test("future releaseDate", () => {
    const future = new Date(Date.now() + 864e5 * 30).toISOString();
    assert.ok(has(run([ep({ releaseDate: future })]), /releaseDate.*future/));
});

test("durationSeconds must be > 0", () => {
    assert.ok(has(run([ep({ durationSeconds: 0 })]), /durationSeconds/));
});

test("unknown domain", () => {
    assert.ok(has(run([ep({ domains: ["Nope"] })]), /domain "Nope"/));
});

test("empty guests", () => {
    assert.ok(has(run([ep({ guests: [] })]), /guests/));
});

test("guest name with Mr. / Mrs.", () => {
    assert.ok(has(run([ep({ guests: [{ name: "Mr. Bob" }] })]), /guest.*Mr\./));
    assert.ok(has(run([ep({ guests: [{ name: "Mrs. Bob" }] })]), /guest.*Mrs\./));
});

test("takeaways 2-5", () => {
    assert.ok(has(run([ep({ takeaways: ["a"] })]), /takeaways/));
    assert.ok(has(run([ep({ takeaways: "abcdef".split("") })]), /takeaways/));
    assert.deepEqual(run([ep({ takeaways: ["a", "b"] })]), []);
});

test("chapter time must be < duration", () => {
    const c = [{ timeSeconds: 1000, label: "x" }];
    assert.ok(has(run([ep({ chapters: c })]), /chapter/));
});

test("chapters must ascend", () => {
    const c = [
        { timeSeconds: 100, label: "x" },
        { timeSeconds: 50, label: "y" },
    ];
    assert.ok(has(run([ep({ chapters: c })]), /chapters.*ascending/));
});

test("rssAudioUrl must be https", () => {
    assert.ok(has(run([ep({}, { rssAudioUrl: "http://a/b.mp3" })]), /rssAudioUrl/));
});

test("accentHex format", () => {
    assert.ok(has(run([ep({}, { accentHex: "A27F72" })]), /accentHex/));
});

test("coverImage must exist under public/", () => {
    const seen = [];
    const errs = run([ep()], { fileExists: (p) => (seen.push(p), false) });
    assert.ok(has(errs, /coverImage/));
    assert.deepEqual(seen, ["public/media/s1/9.png"]);
});

test("youtubeId format when set", () => {
    assert.ok(has(run([ep({}, { youtubeId: "short" })]), /youtubeId/));
    assert.deepEqual(run([ep({}, { youtubeId: undefined })]), []);
});

test("hookStartSeconds is optional and must fall inside the episode", () => {
    assert.deepEqual(run([ep({ hookStartSeconds: undefined })]), []);
    assert.deepEqual(run([ep({ hookStartSeconds: 0 })]), []);
    assert.deepEqual(run([ep({ hookStartSeconds: 754 })]), []);
    assert.ok(has(run([ep({ hookStartSeconds: -1 })]), /hookStartSeconds/));
    assert.ok(has(run([ep({ hookStartSeconds: 1000 })]), /hookStartSeconds/));
    assert.ok(has(run([ep({ hookStartSeconds: Number.NaN })]), /hookStartSeconds/));
});

import { validateMetrics } from "./validate-content.lib.mjs";

const epMetric = (over = {}) => ({ id: "episodes", value: 20, display: "20", ...over });

test("metrics: matching episode count passes", () => {
    assert.deepEqual(validateMetrics([epMetric()], 20, [{ value: 1 }]), []);
});

test("metrics: episode count mismatch fails", () => {
    assert.ok(has(validateMetrics([epMetric()], 21, [{ value: 1 }]), /episodes value 20 does not match catalog length 21/));
    assert.ok(has(validateMetrics([epMetric({ display: "19" })], 20, [{ value: 1 }]), /display/));
});

test("metrics: display must equal the count exactly", () => {
    assert.ok(has(validateMetrics([epMetric({ display: "20+" })], 20, [{ value: 1 }]), /display/));
});

test("metrics: empty platform split fails", () => {
    assert.ok(has(validateMetrics([epMetric()], 20), /platformSplit is empty/));
    assert.ok(has(validateMetrics([epMetric()], 20, []), /platformSplit is empty/));
});

test("metrics: missing episodes metric fails", () => {
    assert.ok(has(validateMetrics([], 20), /missing episodes metric/));
});

test("metrics: platform split must total reach", () => {
    const reach = { id: "reach", value: 10, display: "10" };
    assert.deepEqual(validateMetrics([epMetric(), reach], 20, [{ value: 4 }, { value: 6 }]), []);
    assert.ok(has(validateMetrics([epMetric(), reach], 20, [{ value: 4 }]), /platform split totals 4/));
});
