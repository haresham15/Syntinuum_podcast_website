import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { getAllEpisodes } from "../lib/episodes.ts";
import { metrics, platformSplit } from "../lib/content/metrics.ts";
import { validateEpisodes, validateMetrics } from "./validate-content.lib.mjs";

const root = resolve(import.meta.dirname, "..");
const episodes = await getAllEpisodes();
const errors = [
    ...validateEpisodes(episodes, {
        fileExists: (rel) => existsSync(resolve(root, rel)),
    }),
    ...validateMetrics(metrics, episodes.length, platformSplit),
];

if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`content invalid: ${errors.length} violation(s)`);
    process.exit(1);
}
console.log(`content ok: ${episodes.length} episodes`);
