import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAsOf, latestAsOf, sourceNotes, guestOrganizations, metricById, recentEpisodes, catalogDomains, pressDescription } from "./metrics.ts";
import { metrics, rankings } from "./content/metrics.ts";

test("latestAsOf ignores bare-year dates", () => {
    assert.equal(latestAsOf(), "2026-12-09");
});

test("formatAsOf formats ISO days and passes years through", () => {
    assert.equal(formatAsOf("2026-12-09"), "Dec 9, 2026");
    assert.equal(formatAsOf("2026"), "2026");
});

test("sourceNotes numbers metrics then rankings", () => {
    const n = sourceNotes();
    assert.equal(n.length, metrics.length + rankings.length);
    assert.equal(n[0].n, 1);
    assert.equal(n[metrics.length].source, rankings[0].source);
});

test("guestOrganizations is unique and sorted", () => {
    const ep = (...orgs) => ({ guests: orgs.map((organization) => ({ name: "x", organization })) });
    assert.deepEqual(guestOrganizations([ep("Zed", "Alpha"), ep("Alpha", undefined)]), ["Alpha", "Zed"]);
});

test("recentEpisodes is newest first", () => {
    const e = (releaseDate) => ({ releaseDate });
    const out = recentEpisodes([e("2024-01-01"), e("2025-01-01"), e("2023-01-01")], 2);
    assert.deepEqual(out.map((x) => x.releaseDate), ["2025-01-01", "2024-01-01"]);
});

test("pressDescription lists only catalog domains, in DOMAINS order", () => {
    const eps = [{ domains: ["CleanTech"] }, { domains: ["AI & Data", "CleanTech"] }];
    assert.deepEqual(catalogDomains(eps), ["AI & Data", "CleanTech"]);
    assert.match(pressDescription(eps), /across AI & Data and CleanTech\.$/);
});

test("metricById returns the metric or throws", () => {
    assert.equal(metricById("reach").display, "137K+");
    assert.throws(() => metricById("nope"), /Unknown metric id/);
});
