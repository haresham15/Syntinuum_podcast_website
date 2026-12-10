import { test } from "node:test";
import assert from "node:assert/strict";
import { createScrollMemory, arrivalScroll, MEMORY_LIMIT } from "./memory.ts";

test("remembers the last y per key and serialises round-trip", () => {
    const m = createScrollMemory();
    m.save("/episodes", 400);
    m.save("/episodes", 1200);
    m.save("/metrics", 90);
    assert.equal(m.get("/episodes"), 1200);
    const again = createScrollMemory(m.toJSON());
    assert.equal(again.get("/episodes"), 1200);
    assert.equal(again.get("/metrics"), 90);
    assert.equal(again.get("/pitch"), undefined);
});

test("ignores non-finite or negative positions and rounds", () => {
    const m = createScrollMemory();
    m.save("/a", Number.NaN);
    m.save("/b", -5);
    m.save("/c", 10.6);
    assert.equal(m.get("/a"), undefined);
    assert.equal(m.get("/b"), undefined);
    assert.equal(m.get("/c"), 11);
});

test("survives corrupt or foreign storage", () => {
    assert.equal(createScrollMemory("not json").get("/x"), undefined);
    assert.equal(createScrollMemory('{"a":1}').get("a"), undefined);
    assert.equal(createScrollMemory('[["/ok",5],["/bad","x"],[3,4]]').get("/ok"), 5);
    assert.equal(createScrollMemory(null).get("/x"), undefined);
});

test("keeps only the most recent entries", () => {
    const m = createScrollMemory();
    for (let i = 0; i < MEMORY_LIMIT + 5; i++) m.save(`/p${i}`, i);
    assert.equal(m.get("/p0"), undefined);
    assert.equal(m.get(`/p${MEMORY_LIMIT + 4}`), MEMORY_LIMIT + 4);
    m.save("/p5", 999); // re-saving moves an entry to the most recent end
    for (let i = 0; i < MEMORY_LIMIT - 1; i++) m.save(`/q${i}`, i);
    assert.equal(m.get("/p5"), 999);
});

test("arrival: history traversal to a remembered non-home page restores it", () => {
    const m = createScrollMemory();
    m.save("http://x/episodes", 1200);
    assert.deepEqual(arrivalScroll({ traversal: true, pathname: "/episodes", key: "http://x/episodes", hash: "", memory: m }), { kind: "restore", y: 1200 });
});

test("arrival: push navigation, unknown entries and home go to the hash or the top", () => {
    const m = createScrollMemory();
    m.save("http://x/episodes", 1200);
    m.save("http://x/", 3000);
    assert.deepEqual(arrivalScroll({ traversal: false, pathname: "/episodes", key: "http://x/episodes", hash: "", memory: m }), { kind: "top" });
    assert.deepEqual(arrivalScroll({ traversal: true, pathname: "/metrics", key: "http://x/metrics", hash: "", memory: m }), { kind: "top" });
    assert.deepEqual(arrivalScroll({ traversal: true, pathname: "/", key: "http://x/", hash: "", memory: m }), { kind: "top" });
    assert.deepEqual(arrivalScroll({ traversal: true, pathname: "/", key: "http://x/#about", hash: "#about", memory: m }), { kind: "hash", hash: "#about" });
    assert.deepEqual(arrivalScroll({ traversal: false, pathname: "/episodes", key: "k", hash: "#list", memory: m }), { kind: "hash", hash: "#list" });
});
