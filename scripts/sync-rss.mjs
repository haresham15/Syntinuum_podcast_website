// Fetches the podcast RSS feed and writes lib/content/rss-snapshot.json.
// Dev-time only; the site never fetches the feed at runtime.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFeed } from "./rss/parse.mjs";

const APPLE_ID = "1729494958";
const OUT = fileURLToPath(new URL("../lib/content/rss-snapshot.json", import.meta.url));
const TIMEOUT_MS = 4000;

async function getText(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

async function main() {
  const lookup = JSON.parse(await getText(`https://itunes.apple.com/lookup?id=${APPLE_ID}`));
  const feedUrl = lookup.results?.[0]?.feedUrl;
  if (!feedUrl) throw new Error("Apple lookup returned no feedUrl");

  const warnings = [];
  const items = parseFeed(await getText(feedUrl), { onWarn: (m) => warnings.push(m) });
  if (items.length === 0) throw new Error("Feed contained no items");
  const slugs = new Set(items.map((i) => i.slug));
  if (slugs.size !== items.length) throw new Error("Duplicate slugs in feed");
  items.sort((a, b) => a.season - b.season || a.episode - b.episode);

  const snapshot = { feedUrl, fetchedAt: new Date().toISOString(), items };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(snapshot, null, 2) + "\n");

  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`synced ${items.length} items, ${warnings.length} chapter warning(s) -> lib/content/rss-snapshot.json`);
}

main().catch((err) => {
  console.error(`sync failed, existing snapshot kept: ${err.message ?? err}`);
  process.exit(1);
});
