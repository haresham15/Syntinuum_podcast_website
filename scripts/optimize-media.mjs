import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve("public/media");
let beforeTotal = 0;
let afterTotal = 0;
let converted = 0;

function walk(dir) {
    const entries = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) entries.push(...walk(full));
        else if (entry.name.toLowerCase().endsWith(".png")) entries.push(full);
    }
    return entries;
}

const files = walk(ROOT);
for (const file of files) {
    const out = file.replace(/\.png$/i, ".webp");
    const before = fs.statSync(file).size;
    await sharp(file)
        .resize({ width: 1280, withoutEnlargement: true })
        .webp({ quality: 84, effort: 6 })
        .toFile(out);
    const after = fs.statSync(out).size;
    beforeTotal += before;
    afterTotal += after;
    converted++;
    const pct = before > 0 ? (((before - after) / before) * 100).toFixed(1) : "0.0";
    console.log(
        `${path.relative(ROOT, file)} -> .webp  ${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB (-${pct}%)`,
    );
}
const totalPct = beforeTotal > 0 ? (((beforeTotal - afterTotal) / beforeTotal) * 100).toFixed(1) : "0.0";
console.log(
    `TOTAL (${converted} files): ${(beforeTotal / 1024 / 1024).toFixed(2)} MB -> ${(afterTotal / 1024 / 1024).toFixed(2)} MB (-${totalPct}%)`,
);
