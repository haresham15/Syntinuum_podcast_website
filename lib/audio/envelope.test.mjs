import { test } from "node:test";
import assert from "node:assert/strict";
import { getEnvelope } from "./envelope.ts";

const KEYS = ["level", "bass", "mid"];
const FRAME = 1 / 60;

function sample(playing, slug, from, to, step) {
    const out = [];
    for (let t = from; t <= to; t += step) out.push(getEnvelope(t, playing, slug));
    return out;
}

const spread = (xs, k) => Math.max(...xs.map((e) => e[k])) - Math.min(...xs.map((e) => e[k]));

test("every component stays within 0..1 (idle and playing, many slugs, long spans)", () => {
    for (const slug of ["s1-e1", "s3-e3", "", "x".repeat(40)]) {
        for (const playing of [true, false]) {
            for (const e of sample(playing, slug, 0, 3600, 0.37)) {
                for (const k of KEYS) {
                    assert.ok(Number.isFinite(e[k]), `${k} finite`);
                    assert.ok(e[k] >= 0 && e[k] <= 1, `${k}=${e[k]} out of range (${slug}, ${playing})`);
                }
            }
        }
    }
});

test("continuity: adjacent 60fps frames differ by < 0.05 per component", () => {
    for (const slug of ["s1-e1", "s2-e7", "s3-e3"]) {
        for (const playing of [true, false]) {
            let prev = getEnvelope(0, playing, slug);
            for (let i = 1; i < 60 * 120; i++) {
                const cur = getEnvelope(i * FRAME, playing, slug);
                for (const k of KEYS) {
                    const d = Math.abs(cur[k] - prev[k]);
                    assert.ok(d < 0.05, `${slug} ${playing} ${k} jumped ${d} at frame ${i}`);
                }
                prev = cur;
            }
        }
    }
});

test("idle is a slow, small breath (~0.2 Hz)", () => {
    const idle = sample(false, "s3-e3", 0, 30, 0.05);
    for (const k of KEYS) assert.ok(spread(idle, k) < 0.2, `idle ${k} spread too large`);
    assert.ok(spread(idle, "level") > 0.02, "idle should still breathe");
    // 0.2 Hz => period of 5 s
    for (const t of [0.3, 1.7, 4.2]) {
        const a = getEnvelope(t, false, "s3-e3");
        const b = getEnvelope(t + 5, false, "s3-e3");
        for (const k of KEYS) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `idle ${k} not 5s-periodic`);
    }
});

test("playing moves much more than idle, bass more than mid", () => {
    const play = sample(true, "s3-e3", 0, 120, 0.05);
    const idle = sample(false, "s3-e3", 0, 120, 0.05);
    for (const k of KEYS) assert.ok(spread(play, k) > spread(idle, k) * 2, `${k} playing should move more`);
    assert.ok(spread(play, "bass") > spread(play, "mid"), "bass swings larger than mid");
});

test("mid moves faster than bass (more direction changes)", () => {
    const play = sample(true, "s1-e1", 0, 60, 0.02);
    const turns = (k) => {
        let n = 0;
        for (let i = 2; i < play.length; i++) {
            const a = play[i - 1][k] - play[i - 2][k];
            const b = play[i][k] - play[i - 1][k];
            if (a * b < 0) n++;
        }
        return n;
    };
    assert.ok(turns("mid") > turns("bass"), `mid turns ${turns("mid")} <= bass turns ${turns("bass")}`);
});

test("deterministic per (t, playing, slug) and seeded by slug", () => {
    for (const t of [0, 1.234, 99.9, 1800]) {
        assert.deepEqual(getEnvelope(t, true, "s2-e1"), getEnvelope(t, true, "s2-e1"));
    }
    const a = sample(true, "s2-e1", 0, 10, 0.5);
    const b = sample(true, "s2-e2", 0, 10, 0.5);
    assert.notDeepEqual(a, b, "different slugs should produce different motion");
});
