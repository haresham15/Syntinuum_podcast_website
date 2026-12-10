import { test } from "node:test";
import assert from "node:assert/strict";
import { getAllEpisodes, getRelatedEpisodes } from "./episodes.ts";
import { scoreRelated } from "./related.ts";

const ep = (slug, o = {}) => ({
    slug,
    season: 1,
    domains: [],
    tags: [],
    releaseDate: "2024-01-01T00:00:00Z",
    ...o,
});

test("synthetic fixture pins exact arithmetic", () => {
    const target = ep("t", { season: 2, domains: ["AI & Data", "CleanTech"], tags: ["a", "b"] });
    const pool = [
        target,
        // 2 domains (6) + adjacent season (2) + 2 tags (2) = 10
        ep("top", { season: 3, domains: ["AI & Data", "CleanTech"], tags: ["a", "b"] }),
        // 1 domain (3) + same season (0) + 1 tag (1) = 4
        ep("mid", { season: 2, domains: ["CleanTech"], tags: ["a"] }),
        // 0 domains + adjacent (2) + 0 tags = 2
        ep("adj", { season: 1 }),
        // season diff 2 => no bonus; 0 total
        ep("far", { season: 4 }),
    ];
    assert.deepEqual(scoreRelated(target, pool, 4).map((e) => e.slug), ["top", "mid", "adj", "far"]);
});

test("ties break by releaseDate desc then slug asc", () => {
    const target = ep("t");
    const pool = [
        ep("b", { releaseDate: "2024-01-01T00:00:00Z" }),
        ep("a", { releaseDate: "2024-01-01T00:00:00Z" }),
        ep("new", { releaseDate: "2025-01-01T00:00:00Z" }),
    ];
    assert.deepEqual(scoreRelated(target, pool).map((e) => e.slug), ["new", "a", "b"]);
});

test("real catalog: s3-e3 is AI & Data and not the S1 trio", async () => {
    const all = await getAllEpisodes();
    const target = all.find((e) => e.slug === "s3-e3");
    const related = await getRelatedEpisodes("s3-e3", 3);
    assert.notDeepEqual(related.map((e) => e.slug), ["s1-e1", "s1-e2", "s1-e3"]);
    const candidates = all.filter((e) => e.slug !== "s3-e3" && e.domains.includes("AI & Data"));
    assert.ok(candidates.length >= 3);
    assert.ok(target.domains.includes("AI & Data"));
    for (const e of related) assert.ok(e.domains.includes("AI & Data"), e.slug);
});

test("real catalog: s3-e2 top result shares Bio & FoodTech or CleanTech", async () => {
    const [top] = await getRelatedEpisodes("s3-e2", 3);
    assert.ok(top.domains.some((d) => d === "Bio & FoodTech" || d === "CleanTech"), top.slug);
});

test("deterministic, excludes target, respects count", async () => {
    const all = await getAllEpisodes();
    for (const e of all) {
        const a = await getRelatedEpisodes(e.slug, 3);
        const b = await getRelatedEpisodes(e.slug, 3);
        assert.deepEqual(a.map((x) => x.slug), b.map((x) => x.slug));
        assert.equal(a.length, 3);
        assert.ok(!a.some((x) => x.slug === e.slug));
    }
    assert.equal((await getRelatedEpisodes("s3-e3", 1)).length, 1);
    assert.equal((await getRelatedEpisodes("s3-e3", 5)).length, 5);
});
