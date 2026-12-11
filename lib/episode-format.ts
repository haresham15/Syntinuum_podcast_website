import type { Chapter } from "./content/types.ts";

/** "S03 · E03" */
export function indexLabel(season: number, episode: number): string {
    return `S${String(season).padStart(2, "0")} · E${String(episode).padStart(2, "0")}`;
}

/** "Aug 13, 2026" (UTC, so the day never shifts with the server's zone) */
export function formatReleaseDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "Aug 2023 – Jul 2024": first and last release month of a set of ISO dates (UTC). One month gives "Mar 2026". */
export function seasonSpan(releaseDates: string[]): string {
    if (!releaseDates.length) return "";
    const sorted = [...releaseDates].sort();
    const month = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
    const first = month(sorted[0]);
    const last = month(sorted[sorted.length - 1]);
    return first === last ? first : `${first} – ${last}`;
}

/** "50 min" */
export function formatMinutes(seconds: number): string {
    return `${Math.floor(seconds / 60)} min`;
}

/** ISO 8601 duration, "PT50M55S". Zero parts are omitted ("PT1H", "PT45S"). */
export function isoDuration(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const body = `${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
    return `PT${body}`;
}

const CHAPTER_LINE = /^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}\s*[–—-]\s*\S/;

const TITLE_LINE = /^(?:Syntinuum|Adapt)(?: Special Episode)?:/i;

/**
 * Show notes to paragraphs (split on blank lines). When chapters render
 * separately, timestamped chapter lines are dropped from the text.
 *
 * Some feed items (e.g. s3-e3) are one <p> with no separators, so sentences run
 * together ("(CAS)Hello", "Columbus.With"). Sentence punctuation directly followed by
 * a capitalised word, or by a hashtag, is treated as a paragraph break. A leading
 * "Syntinuum: <title>" line is dropped because the page already shows the title.
 */
export function showNotesParagraphs(showNotes: string, chapters: Chapter[]): string[] {
    const lines = showNotes.replace(/\r\n/g, "\n").split("\n");
    const kept = chapters.length ? lines.filter((l) => !CHAPTER_LINE.test(l)) : lines;
    const paragraphs = kept
        .join("\n")
        .replace(/([.!?:)])(?=[A-Z][a-z])/g, "$1\n\n")
        .replace(/([.!?])(?=#[A-Za-z])/g, "$1\n\n")
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
    if (paragraphs.length > 1 && paragraphs[0].length <= 220 && TITLE_LINE.test(paragraphs[0])) paragraphs.shift();
    return paragraphs;
}

/** Drops "Mr." / "Mrs." / "Ms." before a name, so guests are named the same way everywhere. */
export function stripHonorifics(text: string): string {
    return text.replace(/\b(?:Mr|Mrs|Ms)\.\s+(?=[A-Z])/g, "");
}

/** Protocol episode code: "S03 · EP_03". */
export function episodeCode(season: number, episode: number): string {
    return `S${String(season).padStart(2, "0")} · EP_${String(episode).padStart(2, "0")}`;
}

const LIFE_DOMAINS = new Set(["Bio & FoodTech", "MedTech & Neuro", "CleanTech"]);

/** Ambient tone for a card: green for the living sciences, blue for machines, data and buildings. */
export function domainTone(domains: readonly string[]): "life" | "structure" {
    return domains[0] && LIFE_DOMAINS.has(domains[0]) ? "life" : "structure";
}

/** Broadcast timecode: "00:50:56". */
export function timecode(seconds: number): string {
    const t = Math.max(0, Math.floor(seconds));
    return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
