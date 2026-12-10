import { MAX_BODY_BYTES } from "./validate.ts";

export interface Rejection {
    status: number;
    error: string;
}

/**
 * Pre-parse request checks. Cross-site POSTs are refused (403): when Origin is present its
 * host must match the request host; when Sec-Fetch-Site is present it must be same-origin.
 * A request with neither header (curl, server-side tests) is allowed on purpose, since
 * browsers always send at least one of them on a cross-site POST.
 */
export function checkRequest(headers: Headers): Rejection | null {
    const ct = (headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (ct !== "application/json") return { status: 415, error: "Content-Type must be application/json." };

    const site = headers.get("sec-fetch-site");
    if (site !== null && site !== "same-origin") return { status: 403, error: "Forbidden." };

    const origin = headers.get("origin");
    if (origin !== null) {
        const host = headers.get("x-forwarded-host")?.split(",")[0].trim() || headers.get("host");
        let originHost: string | null = null;
        try {
            originHost = new URL(origin).host;
        } catch {
            /* malformed Origin is rejected below */
        }
        if (!host || originHost !== host) return { status: 403, error: "Forbidden." };
    }
    return null;
}

/** Reads the body as a stream and stops at the byte cap. Returns null when it is too large. */
export async function readCapped(request: Request, max: number = MAX_BODY_BYTES): Promise<string | null> {
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (Number.isFinite(declared) && declared > max) return null;
    if (!request.body) return "";
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > max) {
            await reader.cancel().catch(() => {});
            return null;
        }
        chunks.push(value);
    }
    const buf = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
    return new TextDecoder().decode(buf);
}
