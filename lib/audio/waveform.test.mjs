import { test } from "node:test";
import assert from "node:assert/strict";
import { getPeaks } from "./waveform.ts";

test("returns exactly count peaks, each within 0.15..1", () => {
    for (const count of [1, 7, 64, 200, 1000]) {
        const peaks = getPeaks("s3-e3", count);
        assert.equal(peaks.length, count);
        for (const p of peaks) assert.ok(Number.isFinite(p) && p >= 0.15 && p <= 1, `peak ${p} out of range`);
    }
});

test("count of 0 or less gives an empty array", () => {
    assert.deepEqual(getPeaks("s3-e3", 0), []);
    assert.deepEqual(getPeaks("s3-e3", -4), []);
});

test("deterministic per slug, and different slugs differ", () => {
    assert.deepEqual(getPeaks("s1-e1", 120), getPeaks("s1-e1", 120));
    assert.notDeepEqual(getPeaks("s1-e1", 120), getPeaks("s1-e2", 120));
});

test("speech-like texture: loud bursts separated by short quiet gaps", () => {
    const peaks = getPeaks("s2-e4", 300);
    const quiet = peaks.filter((p) => p < 0.3).length;
    const loud = peaks.filter((p) => p > 0.6).length;
    assert.ok(quiet >= 15, `expected gaps, got ${quiet} quiet bars`);
    assert.ok(loud >= 100, `expected bursts, got ${loud} loud bars`);
    // gaps are short: no run of quiet bars longer than 4
    let run = 0;
    let longest = 0;
    for (const p of peaks) {
        run = p < 0.3 ? run + 1 : 0;
        longest = Math.max(longest, run);
    }
    assert.ok(longest <= 4, `quiet run of ${longest} is not a short gap`);
});
