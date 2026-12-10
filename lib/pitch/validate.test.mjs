import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePitch, isHoneypot, MAX_BODY_BYTES } from "./validate.ts";
import { buildEmail, escapeHtml } from "./email.ts";

const good = () => ({
    name: "  Ada Lovelace ",
    email: "ada@example.com",
    organization: "Analytical Engines",
    role: "Founder",
    link: "https://example.com/ae",
    relationship: "innovator",
    domains: ["AI & Data", "CleanTech"],
    pitch: "x".repeat(60),
    company_website: "",
});

test("accepts a valid payload and trims strings", () => {
    const r = validatePitch(good());
    assert.equal(r.ok, true);
    assert.equal(r.value.name, "Ada Lovelace");
    assert.deepEqual(r.value.domains, ["AI & Data", "CleanTech"]);
});

test("optional fields may be omitted or empty", () => {
    const p = good();
    delete p.organization; delete p.role; p.link = "  ";
    const r = validatePitch(p);
    assert.equal(r.ok, true);
    assert.equal(r.value.link, "");
});

test("rejects bad email, short name, short pitch", () => {
    const r = validatePitch({ ...good(), email: "nope", name: "A", pitch: "short" });
    assert.equal(r.ok, false);
    assert.ok(r.errors.email && r.errors.name && r.errors.pitch);
});

test("rejects over-long fields", () => {
    assert.ok(validatePitch({ ...good(), name: "n".repeat(81) }).errors.name);
    assert.ok(validatePitch({ ...good(), pitch: "p".repeat(1501) }).errors.pitch);
    assert.ok(validatePitch({ ...good(), organization: "o".repeat(121) }).errors.organization);
    assert.ok(validatePitch({ ...good(), role: "r".repeat(81) }).errors.role);
});

test("link must be http(s) and <= 300", () => {
    assert.ok(validatePitch({ ...good(), link: "javascript:alert(1)" }).errors.link);
    assert.ok(validatePitch({ ...good(), link: "ftp://x.com" }).errors.link);
    assert.ok(validatePitch({ ...good(), link: "https://x.com/" + "a".repeat(300) }).errors.link);
    assert.equal(validatePitch({ ...good(), link: "http://x.com" }).ok, true);
});

test("domains: 1-3, only known", () => {
    assert.ok(validatePitch({ ...good(), domains: [] }).errors.domains);
    assert.ok(validatePitch({ ...good(), domains: ["Nope"] }).errors.domains);
    assert.ok(validatePitch({ ...good(), domains: ["AI & Data", "CleanTech", "Bio & FoodTech", "MedTech & Neuro"] }).errors.domains);
    assert.ok(validatePitch({ ...good(), domains: ["AI & Data", "AI & Data"] }).errors.domains);
});

test("relationship enum", () => {
    assert.ok(validatePitch({ ...good(), relationship: "boss" }).errors.relationship);
});

test("rejects unknown keys and non-objects", () => {
    assert.equal(validatePitch({ ...good(), extra: 1 }).ok, false);
    assert.equal(validatePitch(null).ok, false);
    assert.equal(validatePitch([]).ok, false);
    assert.equal(validatePitch({ ...good(), name: 5 }).ok, false);
});

test("honeypot detection", () => {
    assert.equal(isHoneypot({ company_website: "http://spam" }), true);
    assert.equal(isHoneypot({ company_website: "" }), false);
    assert.equal(isHoneypot({}), false);
    assert.equal(isHoneypot(null), false);
    assert.equal(validatePitch({ ...good(), company_website: "x" }).ok, false);
});

test("MAX_BODY_BYTES is 10KB", () => assert.equal(MAX_BODY_BYTES, 10240));

test("escapeHtml escapes the five characters", () => {
    assert.equal(escapeHtml(`<a href="x">&'</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
});

test("buildEmail escapes every user value in html and builds subject", () => {
    const v = { ...good(), name: "<b>Eve</b>", organization: "A&B", role: "<i>r</i>", link: "https://x.com/?a=1&b=\"2\"", pitch: "<script>alert(1)</script>" + "x".repeat(50), link_: "" };
    delete v.link_; delete v.company_website;
    const m = buildEmail(v);
    assert.equal(m.subject, "Guest pitch: <b>Eve</b> · A&B");
    assert.ok(!m.html.includes("<script>"));
    assert.ok(!m.html.includes("<b>Eve"));
    assert.ok(m.html.includes("&lt;script&gt;"));
    assert.ok(m.html.includes("&quot;2&quot;"));
    assert.ok(m.text.includes("<script>"));
});

test("subject has no newlines", () => {
    const m = buildEmail({ ...good(), name: "Ev\r\ne", organization: "" });
    assert.ok(!/[\r\n]/.test(m.subject));
});

test("link: whitespace/control chars rejected, href normalized", () => {
    assert.ok(validatePitch({ ...good(), link: "https://x.com/a b" }).errors.link);
    assert.ok(validatePitch({ ...good(), link: "https://x.com/\u0007" }).errors.link);
    assert.equal(validatePitch({ ...good(), link: "https://EXAMPLE.com" }).value.link, "https://example.com/");
});

test("email: rejects separators, quotes, brackets", () => {
    for (const e of ["a@b.com,c@d.com", "a@b.com;c@d.com", "a b@c.com", "<a@b.com>", '"a"@b.com', "a@b@c.com", "a@b"]) {
        assert.ok(validatePitch({ ...good(), email: e }).errors.email, e);
    }
});

test("optional fields given null/number say 'must be text'", () => {
    assert.equal(validatePitch({ ...good(), organization: null }).errors.organization, "Organization must be text.");
    assert.equal(validatePitch({ ...good(), role: 5 }).errors.role, "Role must be text.");
    assert.equal(validatePitch({ ...good(), link: 5 }).errors.link, "Link must be text.");
    assert.equal(validatePitch({ ...good(), pitch: 5 }).errors.pitch, "Pitch must be text.");
});
