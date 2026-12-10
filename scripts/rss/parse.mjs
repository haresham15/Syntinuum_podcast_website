// Pure RSS parsing helpers. No I/O.

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const cp = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    const v = NAMED[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

export function htmlToText(html) {
  const text = html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/?\s*(p|div|li|h[1-6]|ul|ol|blockquote)(?:\s[^>]*)?>/gi, "\n\n")
    .replace(/<[^>]*>/g, "");
  return decodeEntities(text)
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseDuration(value) {
  const s = String(value ?? "").trim();
  if (!/^\d+(:\d{1,2}){0,2}$/.test(s)) throw new Error(`Invalid duration: "${value}"`);
  return s.split(":").reduce((acc, p) => acc * 60 + Number(p), 0);
}

const CHAPTER_RE = /^(\d{1,2}(?::\d{2}){1,2})\s*[–—-]\s*(.+)$/;

function fmt(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, "0");
  return (h ? `${h}:${mm}` : mm) + ":" + String(s).padStart(2, "0");
}

export function parseChapters(descriptionText, durationSeconds, onWarn = () => {}) {
  const seen = new Set();
  const out = [];
  for (const line of descriptionText.split("\n")) {
    const m = CHAPTER_RE.exec(line.trim());
    if (!m) continue;
    const timeSeconds = parseDuration(m[1]);
    const label = m[2].trim();
    if (timeSeconds >= durationSeconds) {
      onWarn(`dropped chapter at ${fmt(timeSeconds)} (>= duration ${fmt(durationSeconds)}): ${label}`);
      continue;
    }
    const key = `${timeSeconds}|${label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ timeSeconds, label });
  }
  return out.sort((a, b) => a.timeSeconds - b.timeSeconds);
}

function tagContent(xml, tag) {
  const open = new RegExp(String.raw`<${tag}(?:\s[^>]*)?>`).exec(xml);
  if (!open) return null;
  const start = open.index + open[0].length;
  const end = xml.indexOf(`</${tag}>`, start);
  return end < 0 ? null : xml.slice(start, end);
}

function attr(xml, tag, name) {
  const m = new RegExp(String.raw`<${tag}\s[^>]*?\b${name}="([^"]*)"`).exec(xml);
  return m ? decodeEntities(m[1]) : null;
}

function cdataOrText(raw) {
  if (raw === null) return null;
  const m = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return m ? { text: m[1], cdata: true } : { text: raw, cdata: false };
}

function inferSeason(rawTitle, pubDate) {
  if (/^\s*Syntinuum:/i.test(rawTitle)) return 3;
  if (/^\s*Adapt:/i.test(rawTitle)) {
    const t = Date.parse(pubDate);
    if (t <= Date.parse("2024-08-31T23:59:59Z")) return 1;
    if (t >= Date.parse("2024-12-01T00:00:00Z")) return 2;
  }
  return null;
}

export function parseFeed(xmlString, { onWarn = () => {} } = {}) {
  const blocks = xmlString.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return blocks.map((block) => {
    const titleRaw = cdataOrText(tagContent(block, "title"));
    if (!titleRaw) throw new Error("Item without title");
    const rawTitle = (titleRaw.cdata ? titleRaw.text : decodeEntities(titleRaw.text)).trim();
    const title = rawTitle.replace(/^\s*(Adapt|Syntinuum):\s*/i, "").trim();

    const pubRaw = tagContent(block, "pubDate");
    const pubMs = Date.parse(pubRaw ?? "");
    if (Number.isNaN(pubMs)) throw new Error(`Bad pubDate for "${rawTitle}"`);
    const pubDate = new Date(pubMs).toISOString();

    const episode = Number(tagContent(block, "itunes:episode"));
    if (!Number.isInteger(episode) || episode <= 0) throw new Error(`Missing episode number for "${rawTitle}"`);
    const seasonRaw = tagContent(block, "itunes:season");
    const season = seasonRaw !== null && seasonRaw.trim() !== "" ? Number(seasonRaw) : inferSeason(rawTitle, pubDate);
    if (!Number.isInteger(season) || season <= 0) {
      throw new Error(`Cannot determine season for "${rawTitle}" (add itunes:season or fix manually)`);
    }
    const slug = `s${season}-e${episode}`;

    const durationSeconds = parseDuration(tagContent(block, "itunes:duration"));
    const guid = (cdataOrText(tagContent(block, "guid"))?.text ?? "").trim();
    const audioUrl = attr(block, "enclosure", "url");
    if (!audioUrl) throw new Error(`Missing enclosure url for "${rawTitle}"`);
    const audioBytes = Number(attr(block, "enclosure", "length")) || 0;
    const imageUrl = attr(block, "itunes:image", "href");

    const desc = cdataOrText(tagContent(block, "description")) ?? { text: "", cdata: true };
    const descriptionText = htmlToText(desc.cdata ? desc.text : decodeEntities(desc.text));
    const chapters = parseChapters(descriptionText, durationSeconds, (m) => onWarn(`${slug} (${title}): ${m}`));

    return { guid, slug, season, episode, title, pubDate, durationSeconds, audioUrl, audioBytes, imageUrl, descriptionText, chapters };
  });
}
