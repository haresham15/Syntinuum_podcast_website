/*
 * Static "unslop" guard (see /CLAUDE.md). Scans source text for the banned template patterns.
 * Each rule works on one class string (a className="..." / `...` / '...' literal, or a whole
 * line of CSS), so two classes on different elements never combine into a false hit.
 */

const HUE = "purple|indigo|violet|fuchsia|pink";
const COLOR_UTIL = "bg|text|border|from|via|to|ring|shadow|fill|stroke|outline|decoration|accent|caret|divide";

export const RULES = [
    {
        id: "ai-gradient-hue",
        message: "purple/indigo/violet/pink utilities are banned",
        test: (s) => new RegExp(`(?:^|[\\s:"'\`])(?:${COLOR_UTIL})-(?:${HUE})(?:-\\d+)?(?:/\\d+)?(?![\\w-])`).test(s),
    },
    {
        id: "card-soup",
        message: "rounded-2xl + translucent white card soup is banned; use surface-chassis/glass-hud/poster",
        test: (s) => /(?:^|\s)rounded-(?:2xl|3xl|xl)(?:\s|$)/.test(s) && /(?:^|\s)(?:bg-white\/\d+|bg-ink\/(?:5|10)|border-white\/\d+)(?:\s|$)/.test(s),
    },
    {
        id: "pill-badge",
        message: "rounded-full pills are banned; tags are squared (chamfer / rounded-[2px]); rounded-full is for circles only",
        test: (s) => /(?:^|[\s:])rounded-full(?:\s|$)/.test(s) && /(?:^|[\s:])(?:px|pl|pr)-(?:\d|\[)/.test(s),
    },
    {
        id: "hover-scale",
        message: "hover:scale-105 on containers is banned",
        test: (s) => /(?:^|\s)(?:group-)?hover:scale-1(?:05|10)(?:\s|$)/.test(s),
    },
    {
        id: "flat-black",
        message: "flat black / zinc-950 canvas is banned; use the abyss/carbon tokens",
        test: (s) => /(?:^|\s)bg-(?:black|zinc-950|\[#000(?:000)?\])(?:\/\d+)?(?:\s|$)/.test(s),
    },
];

const CLASS_LITERAL = /className=\{?\s*(["'`])([\s\S]*?)\1/g;

/** Class strings in a source file: className literals for TSX, whole lines for CSS. */
export function classStrings(source, file) {
    if (file.endsWith(".css")) return source.split("\n").map((s, i) => ({ s, line: i + 1 }));
    const out = [];
    for (const m of source.matchAll(CLASS_LITERAL)) {
        const line = source.slice(0, m.index).split("\n").length;
        out.push({ s: m[2], line });
    }
    // Template literals with interpolations: check the static parts as one class string.
    for (const m of source.matchAll(/`([^`]*\$\{[^`]*)`/g)) {
        const line = source.slice(0, m.index).split("\n").length;
        out.push({ s: m[1].replace(/\$\{[^}]*\}/g, " "), line });
    }
    // clsx/cn arguments and const class strings: any string literal that looks like utilities.
    for (const m of source.matchAll(/(["'`])((?:[\w:[\]/().%#-]+\s+){2,}[\w:[\]/().%#-]+)\1/g)) {
        const line = source.slice(0, m.index).split("\n").length;
        out.push({ s: m[2], line });
    }
    return out;
}

export function checkSource(source, file) {
    const hits = [];
    const seen = new Set();
    for (const { s, line } of classStrings(source, file)) {
        for (const r of RULES) {
            const key = `${r.id}:${line}`;
            if (!seen.has(key) && r.test(s)) {
                seen.add(key);
                hits.push({ file, line, rule: r.id, message: r.message });
            }
        }
    }
    return hits;
}
