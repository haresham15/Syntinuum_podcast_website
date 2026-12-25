import { test } from "node:test";
import assert from "node:assert/strict";
import { getPeaks, resamplePeaks } from "./waveform.ts";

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

test("resamples realPeaks up and down cleanly and clamps to 0.08..1", () => {
    assert.deepEqual(resamplePeaks([], 10), []);
    assert.deepEqual(resamplePeaks([0.5], 4), [0.5, 0.5, 0.5, 0.5]);
    assert.deepEqual(resamplePeaks([0, 2], 3), [0.08, 1, 1]);
    const up = getPeaks("s3-e4", 5, [0.2, 1]);
    assert.equal(up.length, 5);
    assert.ok(Math.abs(up[0] - 0.2) < 1e-6);
    assert.ok(Math.abs(up[2] - 0.6) < 1e-6);
    assert.ok(Math.abs(up[4] - 1) < 1e-6);
    // Empty realPeaks falls back to deterministic seeded peaks
    assert.deepEqual(getPeaks("s3-e4", 24, []), getPeaks("s3-e4", 24));
    // Non-finite counts & values are sanitized instead of hanging or returning NaN
    assert.deepEqual(resamplePeaks([0.4, 0.8], Number.POSITIVE_INFINITY), []);
    assert.deepEqual(resamplePeaks([0.4, 0.8], Number.NaN), []);
    assert.deepEqual(resamplePeaks([Number.NaN], 3), [0.15, 0.15, 0.15]);
    assert.deepEqual(resamplePeaks([0.5, Number.NaN, 0.9], 3), [0.5, 0.15, 0.9]);
    assert.deepEqual(resamplePeaks([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY], 2), [0.15, 0.15]);
});
