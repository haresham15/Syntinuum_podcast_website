import test from "node:test";
import assert from "node:assert/strict";
import { safeEpisodeAccent } from "./episode-accent.ts";

test("allows valid non-banned episode accents (upper, lower, achromatic)", () => {
    assert.equal(safeEpisodeAccent("#5A96A7"), "#5A96A7");
    assert.equal(safeEpisodeAccent("#5a96a7"), "#5a96a7");
    assert.equal(safeEpisodeAccent("#C28161"), "#C28161");
    assert.equal(safeEpisodeAccent("#3F7592"), "#3F7592");
    assert.equal(safeEpisodeAccent("#7E837A"), "#7E837A");
    assert.equal(safeEpisodeAccent("#808080"), "#808080");
});

test("rejects indigo, violet, purple, and magenta hues (225-345 deg) with exact boundaries", () => {
    // Exact boundary checks around 225 deg and 345 deg
    assert.equal(safeEpisodeAccent("#0044FF"), "#0044FF"); // h = 224.0 deg (allowed)
    assert.equal(safeEpisodeAccent("#003FFF"), null); // h = 225.2 deg (rejected)
    assert.equal(safeEpisodeAccent("#FF0040"), null); // h = 344.9 deg (rejected)
    assert.equal(safeEpisodeAccent("#FF003B"), "#FF003B"); // h = 346.1 deg (allowed)

    assert.equal(safeEpisodeAccent("#565D84"), null); // h = 230.9 deg
    assert.equal(safeEpisodeAccent("#726076"), null); // h = 289.1 deg
    assert.equal(safeEpisodeAccent("#655676"), null); // h = 268.1 deg
    assert.equal(safeEpisodeAccent("#BD00FF"), null); // h = 284.5 deg
    assert.equal(safeEpisodeAccent("#6366F1"), null); // h = 238.7 deg
});

test("rejects missing, padded, 8-digit, or malformed hex strings", () => {
    assert.equal(safeEpisodeAccent(undefined), null);
    assert.equal(safeEpisodeAccent(""), null);
    assert.equal(safeEpisodeAccent("#123"), null);
    assert.equal(safeEpisodeAccent("#5A96A7FF"), null);
    assert.equal(safeEpisodeAccent(" #5A96A7 "), null);
    assert.equal(safeEpisodeAccent("#5A96A7\n"), null);
    assert.equal(safeEpisodeAccent("teal"), null);
});
