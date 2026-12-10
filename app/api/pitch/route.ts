import { NextResponse } from "next/server";
import { buildEmail } from "@/lib/pitch/email";
import { checkRequest, readCapped } from "@/lib/pitch/guard";
import { createLimiter } from "@/lib/pitch/rate-limit";
import { isHoneypot, validatePitch } from "@/lib/pitch/validate";

export const runtime = "nodejs";

const FALLBACK = { ok: false, fallback: "mailto" } as const;
const DEFAULT_FROM = "Syntinuum Pitches <onboarding@resend.dev>";
const HOUR = 60 * 60 * 1000;
// Coarse per-IP cap on every POST (blocks floods), and the user-facing cap that only
// counts validated, non-honeypot submissions. Per-instance; see lib/pitch/rate-limit.ts.
const coarse = createLimiter(30, HOUR, 5000);
const perUser = createLimiter(5, HOUR, 5000);

function json(body: unknown, status: number, headers?: Record<string, string>) {
    return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function tooMany(retry: number) {
    return json({ ok: false, error: "Too many submissions. Try again later." }, 429, { "Retry-After": String(retry) });
}

export async function POST(request: Request) {
    // No client IP: only the coarse cap applies (shared bucket); the per-user cap needs an IP.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    const retryCoarse = coarse.consume(ip ?? "no-ip", Date.now());
    if (retryCoarse !== null) return tooMany(retryCoarse);

    const rejected = checkRequest(request.headers);
    if (rejected) return json({ ok: false, error: rejected.error }, rejected.status);

    let raw: string | null;
    try {
        raw = await readCapped(request);
    } catch {
        return json({ ok: false, error: "Invalid request." }, 400);
    }
    if (raw === null) return json({ ok: false, error: "Request too large." }, 413);

    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return json({ ok: false, error: "Invalid JSON." }, 400);
    }

    // Honeypot: short-circuited here, before validation, with a response identical to
    // success so bots learn nothing. It does not count toward the per-user cap.
    if (isHoneypot(data)) return json({ ok: true }, 200);

    const result = validatePitch(data);
    if (!result.ok) return json({ ok: false, errors: result.errors }, 400);

    if (ip) {
        const retryUser = perUser.consume(ip, Date.now());
        if (retryUser !== null) return tooMany(retryUser);
    }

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
