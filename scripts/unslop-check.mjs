import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { checkSource } from "./unslop-check.lib.mjs";

const root = resolve(import.meta.dirname, "..");
const files = [];
const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(tsx|ts|css)$/.test(e.name)) files.push(p);
    }
};
["app", "components"].forEach((d) => walk(join(root, d)));

const hits = files.flatMap((f) => checkSource(readFileSync(f, "utf8"), relative(root, f).replaceAll("\\", "/")));
if (hits.length) {
    for (const h of hits) console.error(`${h.file}:${h.line}  [${h.rule}] ${h.message}`);
    console.error(`unslop: ${hits.length} violation(s)`);
    process.exit(1);
}
console.log(`unslop ok: ${files.length} files`);
