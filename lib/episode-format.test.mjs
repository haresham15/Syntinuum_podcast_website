import { test } from "node:test";
import assert from "node:assert/strict";
import { indexLabel, formatReleaseDate, formatMinutes, isoDuration, showNotesParagraphs } from "./episode-format.ts";
import { jsonLdString } from "./jsonld.ts";

test("indexLabel pads season and episode", () => {
    assert.equal(indexLabel(3, 3), "S03 · E03");
    assert.equal(indexLabel(2, 12), "S02 · E12");
});

test("formatReleaseDate is stable in UTC", () => {
    assert.equal(formatReleaseDate("2026-08-13T00:30:00.000Z"), "Aug 13, 2026");
});

test("formatMinutes floors", () => {
    assert.equal(formatMinutes(3055), "50 min");
});

test("isoDuration", () => {
    assert.equal(isoDuration(3055), "PT50M55S");
    assert.equal(isoDuration(3600), "PT1H");
    assert.equal(isoDuration(3661), "PT1H1M1S");
    assert.equal(isoDuration(45), "PT45S");
    assert.equal(isoDuration(0), "PT0S");
});

test("showNotesParagraphs strips chapter lines only when chapters exist", () => {
    const notes = "Intro line\nsecond\n\n00:00 – Intro\n01:30 – Meet\n\nOutro";
    const ch = [{ timeSeconds: 0, label: "Intro" }];
    assert.deepEqual(showNotesParagraphs(notes, ch), ["Intro line\nsecond", "Outro"]);
    assert.deepEqual(showNotesParagraphs(notes, []), ["Intro line\nsecond", "00:00 – Intro\n01:30 – Meet", "Outro"]);
});

test("jsonLdString escapes <", () => {
    const out = jsonLdString({ a: "</script><b>" });
    assert.ok(!out.includes("<"));
    assert.deepEqual(JSON.parse(out), { a: "</script><b>" });
});

test("showNotesParagraphs splits glued sentences and drops the leading title line", () => {
    const glued = "Syntinuum: CAS Newton & the Future with Andrea Jacobs (CAS)Hello listeners. We talk in Columbus.With over 15 years of work.Tune in!#CASNewton #AI";
    assert.deepEqual(showNotesParagraphs(glued, []), [
        "Hello listeners. We talk in Columbus.",
        "With over 15 years of work.",
        "Tune in!",
        "#CASNewton #AI",
    ]);
});

test("showNotesParagraphs keeps normal text and abbreviations intact", () => {
    assert.deepEqual(showNotesParagraphs("Mr. Smith met U.S. officials at 3:30 pm. Great.", []), ["Mr. Smith met U.S. officials at 3:30 pm. Great."]);
});
