import type { PitchInput } from "./validate.ts";

export function escapeHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const REL_LABEL: Record<string, string> = {
    innovator: "The innovator",
    representative: "Represents the innovator",
    fan: "A listener / fan",
};

export function buildEmail(v: PitchInput): { subject: string; text: string; html: string } {
    const subject = `Guest pitch: ${v.name}${v.organization ? ` · ${v.organization}` : ""}`.replace(/[\r\n]+/g, " ").slice(0, 200);
    const rows: [string, string][] = [
        ["Name", v.name],
        ["Email", v.email],
        ["Organization", v.organization || "-"],
        ["Role", v.role || "-"],
        ["Link", v.link || "-"],
        ["Relationship", REL_LABEL[v.relationship] ?? v.relationship],
        ["Domains", v.domains.join(", ")],
    ];
    const text = [...rows.map(([k, val]) => `${k}: ${val}`), "", "Pitch:", v.pitch].join("\n");
    const html =
        `<table cellpadding="6" style="font-family:system-ui,sans-serif;font-size:14px">` +
        rows.map(([k, val]) => `<tr><th align="left" valign="top">${escapeHtml(k)}</th><td>${escapeHtml(val)}</td></tr>`).join("") +
        `</table><h3 style="font-family:system-ui,sans-serif">Pitch</h3>` +
        `<p style="font-family:system-ui,sans-serif;font-size:14px;white-space:pre-wrap">${escapeHtml(v.pitch)}</p>`;
    return { subject, text, html };
}
