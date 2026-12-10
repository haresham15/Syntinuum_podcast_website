import { DOMAINS } from "../content/types.ts";
import type { Domain } from "../content/types.ts";

export const MAX_BODY_BYTES = 10240;
export const RELATIONSHIPS = ["innovator", "representative", "fan"] as const;
export type Relationship = (typeof RELATIONSHIPS)[number];

export interface PitchInput {
    name: string;
    email: string;
    organization: string;
    role: string;
    link: string;
    relationship: Relationship;
    domains: Domain[];
    pitch: string;
}

export type PitchResult =
    | { ok: true; value: PitchInput }
    | { ok: false; errors: Record<string, string> };

const KEYS = new Set(["name", "email", "organization", "role", "link", "relationship", "domains", "pitch", "company_website"]);
// No whitespace, comma, semicolon, angle brackets, quotes or extra "@" (header/recipient-list tricks).
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

function isRecord(x: unknown): x is Record<string, unknown> {
    return typeof x === "object" && x !== null && !Array.isArray(x);
}

/** True when the hidden honeypot field carries any value. */
export function isHoneypot(input: unknown): boolean {
    return isRecord(input) && typeof input.company_website === "string" && input.company_website.trim() !== "";
}

export function validatePitch(input: unknown): PitchResult {
    if (!isRecord(input)) return { ok: false, errors: { _form: "Invalid submission." } };
    const errors: Record<string, string> = {};
    for (const k of Object.keys(input)) if (!KEYS.has(k)) errors._form = "Invalid submission.";
    // The route short-circuits honeypot hits with a fake 200 before calling this; this
    // is a backstop so a filled honeypot can never validate.
    if (isHoneypot(input)) errors._form = "Invalid submission.";

    // Single-line text: must be a string; control chars and runs of whitespace collapse to one space.
    const line = (key: string, min: number, max: number, label: string, optional: boolean): string => {
        const raw = input[key];
        if (raw === undefined) {
            if (!optional) errors[key] = `${label} is required.`;
            return "";
        }
        if (typeof raw !== "string") { errors[key] = `${label} must be text.`; return ""; }
        const v = raw.replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim();
        if (v === "" && optional) return "";
        if (v.length < min) errors[key] = v === "" ? `${label} is required.` : `${label} must be at least ${min} characters.`;
        else if (v.length > max) errors[key] = `${label} must be ${max} characters or fewer.`;
        return v;
    };

    const name = line("name", 2, 80, "Name", false);
    const email = line("email", 1, 120, "Email", false);
    if (!errors.email && !EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
    const organization = line("organization", 0, 120, "Organization", true);
    const role = line("role", 0, 80, "Role", true);

    let link = "";
    if (input.link !== undefined) {
        if (typeof input.link !== "string") errors.link = "Link must be text.";
        else {
            link = input.link.trim();
            if (link.length > 300) errors.link = "Link must be 300 characters or fewer.";
            else if (/[\s\u0000-\u001f\u007f]/.test(link)) errors.link = "Link cannot contain spaces.";
            else if (link !== "") {
                try {
                    const u = new URL(link);
                    if (u.protocol !== "http:" && u.protocol !== "https:") errors.link = "Link must start with http:// or https://.";
                    else if (u.href.length > 300) errors.link = "Link must be 300 characters or fewer.";
                    else link = u.href; // normalized form is what gets emailed
                } catch {
                    errors.link = "Enter a valid link.";
                }
            }
        }
    }

    const relationship = input.relationship;
    if (typeof relationship !== "string" || !(RELATIONSHIPS as readonly string[]).includes(relationship)) {
        errors.relationship = "Choose how you relate to this innovator.";
    }

    let domains: Domain[] = [];
    const d = input.domains;
    if (!Array.isArray(d) || d.length < 1 || d.length > 3) errors.domains = "Choose one to three domains.";
    else if (!d.every((x) => typeof x === "string" && (DOMAINS as readonly string[]).includes(x)) || new Set(d).size !== d.length) {
        errors.domains = "Choose from the listed domains.";
    } else domains = d as Domain[];

    let pitch = "";
    if (input.pitch === undefined) errors.pitch = "Pitch is required.";
    else if (typeof input.pitch !== "string") errors.pitch = "Pitch must be text.";
    else {
        pitch = input.pitch.replace(/\r\n?/g, "\n").trim();
        if (pitch.length < 50) errors.pitch = "Tell us a little more: at least 50 characters.";
        else if (pitch.length > 1500) errors.pitch = "Keep the pitch to 1,500 characters or fewer.";
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors };
    return { ok: true, value: { name, email, organization, role, link, relationship: relationship as Relationship, domains, pitch } };
}
