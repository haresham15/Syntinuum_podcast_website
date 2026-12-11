import { test } from "node:test";
import assert from "node:assert/strict";
import { indexLabel, formatReleaseDate, formatMinutes, isoDuration, showNotesParagraphs, seasonSpan, stripHonorifics, episodeCode, domainTone, timecode } from "./episode-format.ts";
import { jsonLdString } from "./jsonld.ts";

test("indexLabel pads season and episode", () => {
    assert.equal(indexLabel(3, 3), "S03 · E03");
    assert.equal(indexLabel(2, 12), "S02 · E12");
});

test("formatReleaseDate is stable in UTC", () => {
    assert.equal(formatReleaseDate("2026-08-13T00:30:00.000Z"), "Aug 13, 2026");
});

test("seasonSpan gives the first and last release month in UTC, in any input order", () => {
    assert.equal(seasonSpan(["2024-07-31T19:00:00.000Z", "2023-08-19T03:16:38.000Z", "2024-01-23T00:43:08.000Z"]), "Aug 2023 – Jul 2024");
    // 23:30 UTC on Dec 31 is still December in UTC
    assert.equal(seasonSpan(["2024-12-31T23:30:00.000Z", "2025-01-01T00:10:00.000Z"]), "Dec 2024 – Jan 2025");
    assert.equal(seasonSpan(["2026-03-20T22:00:00.000Z", "2026-03-28T22:00:00.000Z"]), "Mar 2026");
    assert.equal(seasonSpan([]), "");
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

test("stripHonorifics drops the title before a name and leaves other text alone", () => {
    assert.equal(
        stripHonorifics("Joined by Mr. Dave Segal. Mr. Segal and Ms. Lee met U.S. officials."),
        "Joined by Dave Segal. Segal and Lee met U.S. officials.",
    );
    assert.equal(stripHonorifics("Mr. smith stays"), "Mr. smith stays");
});

test("episodeCode pads season and episode in protocol form", () => {
    assert.equal(episodeCode(3, 4), "S03 · EP_04");
    assert.equal(episodeCode(1, 12), "S01 · EP_12");
});

test("domainTone maps the first domain to green or blue", () => {
    assert.equal(domainTone(["MedTech & Neuro", "AI & Data"]), "life");
    assert.equal(domainTone(["AI & Data", "CleanTech"]), "structure");
    assert.equal(domainTone([]), "structure");
});

test("timecode renders hh:mm:ss", () => {
    assert.equal(timecode(3056), "00:50:56");
    assert.equal(timecode(3661.9), "01:01:01");
    assert.equal(timecode(-4), "00:00:00");
});
