import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseFeed, parseDuration, parseChapters, htmlToText } from "./parse.mjs";

const fixture = readFileSync(new URL("./__fixtures__/feed.xml", import.meta.url), "utf8");

test("parseDuration handles HH:MM:SS, MM:SS and raw seconds", () => {
  assert.equal(parseDuration("00:35:51"), 2151);
  assert.equal(parseDuration("1:02:03"), 3723);
  assert.equal(parseDuration("35:51"), 2151);
  assert.equal(parseDuration("2151"), 2151);
  assert.equal(parseDuration(" 00:00:10 "), 10);
});

test("parseDuration rejects garbage", () => {
  assert.throws(() => parseDuration("abc"));
  assert.throws(() => parseDuration(""));
});

test("htmlToText strips tags and decodes entities", () => {
  assert.equal(htmlToText("<p>A &amp; B</p><p>&lt;x&gt; &quot;q&quot; it&#39;s&nbsp;ok</p>"), "A & B\n\n<x> \"q\" it's ok");
  assert.equal(htmlToText("<p>caf&#233; &#x2014; dash</p>"), "café — dash");
  assert.equal(htmlToText("a<br>b<p><br></p>c"), "a\nb\n\nc");
});

test("parseChapters accepts en dash, hyphen and em dash, and H:MM:SS", () => {
  const text = "00:00 – Intro\n12:40 - Middle\n1:05:00 — Late\nnot a chapter";
  assert.deepEqual(parseChapters(text, 4000), [
    { timeSeconds: 0, label: "Intro" },
    { timeSeconds: 760, label: "Middle" },
    { timeSeconds: 3900, label: "Late" },
  ]);
});

test("parseChapters drops chapters at or beyond duration, sorts and dedupes", () => {
  const text = "20:00 – B\n00:00 – A\n20:00 – B\n30:00 – Edge\n40:00 – Past";
  const warnings = [];
  const out = parseChapters(text, 1800, (m) => warnings.push(m));
  assert.deepEqual(out.map((c) => c.timeSeconds), [0, 1200]);
  assert.equal(warnings.length, 2);
});

test("parseFeed returns 3 items with the exact shape", () => {
  const items = parseFeed(fixture, { onWarn() {} });
  assert.equal(items.length, 3);
  const keys = ["guid", "slug", "season", "episode", "title", "pubDate", "durationSeconds", "audioUrl", "audioBytes", "imageUrl", "descriptionText", "chapters"];
  for (const it of items) assert.deepEqual(Object.keys(it).sort(), [...keys].sort());
});

test("slug derivation, prefix stripping and ISO date", () => {
  const items = parseFeed(fixture, { onWarn() {} });
  const bySlug = Object.fromEntries(items.map((i) => [i.slug, i]));
  assert.deepEqual(Object.keys(bySlug).sort(), ["s1-e1", "s2-e1", "s3-e4"]);
  assert.equal(bySlug["s1-e1"].title, "AI Assisted Architecture");
  assert.equal(bySlug["s2-e1"].title, "Nuwa Smart AI Pen");
  assert.equal(bySlug["s3-e4"].title, "Edthena AI Teaching Coach");
  assert.equal(bySlug["s3-e4"].pubDate, "2026-11-30T21:00:00.000Z");
  assert.equal(bySlug["s3-e4"].season, 3);
  assert.equal(bySlug["s3-e4"].episode, 4);
});

test("audio, image and guid fields", () => {
  const e = parseFeed(fixture, { onWarn() {} }).find((i) => i.slug === "s3-e4");
  assert.equal(e.guid, "0b694654-2db4-4a5b-8c96-5dd75b9f4271");
  assert.equal(e.durationSeconds, 2151);
  assert.equal(e.audioBytes, 34418519);
  assert.match(e.audioUrl, /^https:\/\/anchor\.fm\/.*\.mp3$/);
  assert.match(e.imageUrl, /^https:\/\/.*\.jpg$/);
});

test("S3E4 out-of-range chapters are dropped with a warning naming the episode", () => {
  const warnings = [];
  const e = parseFeed(fixture, { onWarn: (m) => warnings.push(m) }).find((i) => i.slug === "s3-e4");
  assert.equal(e.chapters.length, 7);
  assert.equal(e.chapters.at(-1).timeSeconds, 35 * 60 + 20);
  assert.ok(e.chapters.every((c) => c.timeSeconds < e.durationSeconds));
  assert.equal(e.chapters[0].label, "Intro: Initializing Syntinuum S3E4");
  assert.ok(warnings.some((w) => w.includes("s3-e4") && /46:30|2790/.test(w)));
});

test("descriptionText is decoded plain text", () => {
  const e = parseFeed(fixture, { onWarn() {} }).find((i) => i.slug === "s3-e4");
  assert.ok(!/<[a-z]/i.test(e.descriptionText));
  assert.ok(!e.descriptionText.includes("&quot;"));
  assert.ok(e.descriptionText.includes('"Evidence of Practice'));
});

test("missing season with ambiguous info throws naming the title", () => {
  const xml = `<rss><channel><item><title><![CDATA[Mystery: Thing]]></title><description>x</description><guid>g</guid><pubDate>Mon, 30 Nov 2026 21:00:00 GMT</pubDate><enclosure url="https://a/b.mp3" length="1" type="audio/mpeg"/><itunes:duration>00:01:00</itunes:duration><itunes:episode>2</itunes:episode></item></channel></rss>`;
  assert.throws(() => parseFeed(xml, { onWarn() {} }), /Mystery: Thing/);
});

test("htmlToText emits paragraph breaks for the feed's block markup", () => {
  // Real pattern from the feed: <p>..</p><p><br></p><p>..</p> and <ul><li><p><br></p><p>..</p></li>
  const html = "<p>Intro line. </p><p><br></p><p>Second para:</p><ul><li><p><br></p><p><strong>One:</strong> a</p></li><li><p>Two</p></li></ul><p>Outro</p>";
  assert.equal(htmlToText(html), "Intro line.\n\nSecond para:\n\nOne: a\n\nTwo\n\nOutro");
  assert.equal(htmlToText("a<br><br>b<br>c"), "a\n\nb\nc");
  assert.ok(!/\n{3,}/.test(htmlToText("<div>x</div><div></div><div>y</div>")));
});
