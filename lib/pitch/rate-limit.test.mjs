import { test } from "node:test";
import assert from "node:assert/strict";
import { createLimiter } from "./rate-limit.ts";

test("allows up to the limit then returns Retry-After seconds", () => {
    const l = createLimiter(2, 1000, 10);
    assert.equal(l.consume("a", 0), null);
    assert.equal(l.consume("a", 100), null);
    assert.equal(l.consume("a", 200), 1);
    assert.equal(l.consume("b", 200), null);
});

test("window slides", () => {
    const l = createLimiter(1, 1000, 10);
    assert.equal(l.consume("a", 0), null);
    assert.ok(l.consume("a", 500) > 0);
    assert.equal(l.consume("a", 1001), null);
});

test("key count is hard-capped, oldest evicted", () => {
    const l = createLimiter(1, 1000, 3);
    for (const k of ["a", "b", "c", "d", "e"]) l.consume(k, 0);
    assert.equal(l.size(), 3);
    assert.equal(l.consume("a", 1), null); // evicted earlier, so fresh
});
