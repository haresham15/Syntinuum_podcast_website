import { NextResponse } from "next/server";
import { buildEmail } from "@/lib/pitch/email";
import { isHoneypot, validatePitch, MAX_BODY_BYTES } from "@/lib/pitch/validate";

export const runtime = "nodejs";

const FALLBACK = { ok: false, fallback: "mailto" } as const;
const DEFAULT_FROM = "Syntinuum Pitches <onboarding@resend.dev>";
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;

// Best-effort limiter. State lives in this process only, so on serverless each
// warm instance counts separately; it blunts casual abuse, not a determined one.
const hits = new Map<string, number[]>();

function rateLimit(ip: string, now: number): number | null {
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_PER_WINDOW) {
        hits.set(ip, recent);
        return Math.max(1, Math.ceil((recent[0] + WINDOW_MS - now) / 1000));
    }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) {
        for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
    return null;
}

function json(body: unknown, status: number, headers?: Record<string, string>) {
    return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export async function POST(request: Request) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const retry = rateLimit(ip, Date.now());
    if (retry !== null) return json({ ok: false, error: "Too many submissions. Try again later." }, 429, { "Retry-After": String(retry) });

    const declared = Number(request.headers.get("content-length") ?? 0);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return json({ ok: false, error: "Request too large." }, 413);

    let raw: string;
    try {
        raw = await request.text();
    } catch {
        return json({ ok: false, error: "Invalid request." }, 400);
    }
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return json({ ok: false, error: "Request too large." }, 413);

    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return json({ ok: false, error: "Invalid JSON." }, 400);
    }

    // Honeypot: look identical to success so bots learn nothing.
    if (isHoneypot(data)) return json({ ok: true }, 200);

    const result = validatePitch(data);
    if (!result.ok) return json({ ok: false, errors: result.errors }, 400);

    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.PITCH_TO_EMAIL;
    if (!apiKey || !to) return json(FALLBACK, 503);

    const mail = buildEmail(result.value);
    try {
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                from: process.env.RESEND_FROM || DEFAULT_FROM,
                to: [to],
                reply_to: [result.value.email],
                subject: mail.subject,
                text: mail.text,
                html: mail.html,
            }),
            signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) {
            console.error(`[pitch] provider responded ${res.status}`);
            return json(FALLBACK, 502);
        }
    } catch (e) {
        console.error(`[pitch] send failed: ${e instanceof Error ? e.name : "unknown"}`);
        return json(FALLBACK, 502);
    }
    return json({ ok: true }, 200);
}
