import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRequest, readCapped } from "./guard.ts";

const H = (o) => new Headers({ "content-type": "application/json", host: "site.test", ...o });

test("requires application/json", () => {
    assert.equal(checkRequest(H({ "content-type": "text/plain" })).status, 415);
    assert.equal(checkRequest(new Headers({ host: "site.test" })).status, 415);
    assert.equal(checkRequest(H({ "content-type": "application/json; charset=utf-8" })), null);
});

test("cross-site requests get 403", () => {
    assert.equal(checkRequest(H({ origin: "https://evil.test" })).status, 403);
    assert.equal(checkRequest(H({ "sec-fetch-site": "cross-site" })).status, 403);
    assert.equal(checkRequest(H({ origin: "not a url" })).status, 403);
});

test("same-origin and header-less (curl) requests pass", () => {
    assert.equal(checkRequest(H({ origin: "https://site.test", "sec-fetch-site": "same-origin" })), null);
    assert.equal(checkRequest(H({})), null);
});

test("readCapped streams and caps without content-length", async () => {
    const mk = (n) => new Request("http://x.test", { method: "POST", body: new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode("a".repeat(n))); c.close(); } }), duplex: "half" });
    assert.equal((await readCapped(mk(100))).length, 100);
    assert.equal(await readCapped(mk(20000)), null);
});

test("readCapped honors a declared oversize content-length", async () => {
    const r = new Request("http://x.test", { method: "POST", body: "{}", headers: { "content-length": "99999" } });
    assert.equal(await readCapped(r), null);
});
