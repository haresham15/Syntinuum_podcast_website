import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSource } from "./unslop-check.lib.mjs";

const rules = (src, file = "x.tsx") => checkSource(src, file).map((h) => h.rule);

test("flags purple, indigo and pink utilities, including gradient stops", () => {
    assert.deepEqual(rules('<div className="bg-gradient-to-r from-purple-500 via-indigo-500 to-pink-500" />'), ["ai-gradient-hue"]);
    assert.deepEqual(rules('<p className="hover:text-violet-400" />'), ["ai-gradient-hue"]);
    assert.deepEqual(rules('<p className="text-(--structure) bg-vermilion" />'), []);
});

test("flags translucent rounded card soup but not a sharp chassis", () => {
    assert.deepEqual(rules('<div className="rounded-2xl border border-white/10 bg-white/5 p-6" />'), ["card-soup"]);
    assert.deepEqual(rules('<div className="surface-chassis p-6" />'), []);
});

test("flags rounded-full pills but allows circles", () => {
    assert.deepEqual(rules('<span className="rounded-full bg-white/10 px-3 py-1" />'), ["pill-badge"]);
    assert.deepEqual(rules('<span className="size-2 rounded-full bg-(--life)" />'), []);
    assert.deepEqual(rules('<button className="grid size-11 place-items-center rounded-full bg-vermilion" />'), []);
});

test("flags hover:scale-105 and flat black canvases", () => {
    assert.deepEqual(rules('<a className="transition hover:scale-105" />'), ["hover-scale"]);
    assert.deepEqual(rules('<main className="bg-black text-ink" />'), ["flat-black"]);
    assert.deepEqual(rules('<main className="bg-abyss" />'), []);
});

test("reads clsx arguments and CSS lines, one hit per rule per line", () => {
    assert.deepEqual(rules('clsx("rounded-full px-4 py-2", on && "x")'), ["pill-badge"]);
    assert.deepEqual(rules(".a { @apply from-purple-600; }", "a.css"), ["ai-gradient-hue"]);
});

test("reads template literals with interpolations", () => {
    assert.deepEqual(rules("<a className={`relative rounded-full px-3 ${color} ${ring}`} />"), ["pill-badge"]);
    assert.deepEqual(rules("<a className={`size-2 rounded-full ${on ? 'bg-(--life)' : ''}`} />"), []);
});
