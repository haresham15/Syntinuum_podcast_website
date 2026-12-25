"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { DOMAINS } from "@/lib/content/types";
import type { Domain } from "@/lib/content/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/content/platforms";

type Relationship = "innovator" | "representative" | "fan";
type Errors = Record<string, string>;
type Phase = "editing" | "pending" | "sent" | "fallback";

const RELATIONSHIPS: { value: Relationship; label: string }[] = [
    { value: "innovator", label: "I am the innovator" },
    { value: "representative", label: "I represent them" },
    { value: "fan", label: "I am a listener" },
];

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const PITCH_MIN = 50;
const PITCH_MAX = 1500;

const FOCUS = "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vermilion";
const INPUT_BASE = "block w-full bg-transparent text-body-lg text-(--text) outline-none transition-colors placeholder:text-(--text-muted) aria-[invalid=true]:border-vermilion";
// 2px vermilion underline on focus (1px border + 1px shadow)
const INPUT = `${INPUT_BASE} border-0 border-b border-(--text)/40 px-0 py-3 focus:border-vermilion focus:shadow-[0_1px_0_0_var(--color-vermilion)]`;
// Textarea gets a hairline box; focus thickens it to 2px vermilion
const TEXTAREA = `${INPUT_BASE} border border-(--text)/40 px-3 py-3 focus:border-vermilion focus:shadow-[inset_0_0_0_1px_var(--color-vermilion)]`;

function Field({ id, label, optional, error, hint, children }: { id: string; label: string; optional?: boolean; error?: string; hint?: string; children: React.ReactNode }) {
    return (
        <div>
            <label htmlFor={id} className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">
                {label}
                {optional && <span className="ml-2 normal-case tracking-normal">optional</span>}
            </label>
            {children}
            {hint && !error && <p id={`${id}-hint`} className="mt-2 font-mono text-xs text-(--text-muted)">{hint}</p>}
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-vermilion">{error}</p>}
        </div>
    );
}

export default function PitchForm({ initialDomain }: { initialDomain?: Domain }) {
    const [phase, setPhase] = useState<Phase>("editing");
    const [errors, setErrors] = useState<Errors>({});
    const [domains, setDomains] = useState<Domain[]>(initialDomain ? [initialDomain] : []);
    const [relationship, setRelationship] = useState<Relationship>("innovator");
    const [pitch, setPitch] = useState("");
    const [copied, setCopied] = useState<"idle" | "ok" | "failed">("idle");
    const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(copyTimer.current), []);
    // Every field is controlled so values survive the fallback panel and "Back to the form".
    const [f, setF] = useState({ name: "", email: "", organization: "", role: "", link: "" });
    const [snapshot, setSnapshot] = useState<Record<string, string>>({});
    const bind = (k: keyof typeof f) => ({ id: k, name: k, value: f[k], onChange: (e: ChangeEvent<HTMLInputElement>) => setF((cur) => ({ ...cur, [k]: e.target.value })) });

    const toggle = (d: Domain) =>
        setDomains((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : cur.length >= 3 ? cur : [...cur, d]));

    const describe = (id: string, hint?: boolean) => (errors[id] ? `${id}-error` : hint ? `${id}-hint` : undefined);

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const payload = { ...f, relationship, domains, pitch, company_website: String(new FormData(e.currentTarget).get("company_website") ?? "") };
        setSnapshot({ ...payload, domains: domains.join(", ") });
        setErrors({});
        setPhase("pending");
        try {
            const res = await fetch("/api/pitch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(10000),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) return setPhase("sent");
            if (res.status === 400 && data.errors) {
                setErrors(data.errors);
                setPhase("editing");
                requestAnimationFrame(() => document.getElementById("form-errors")?.focus());
                return;
            }
            if (res.status === 429) {
                setErrors({ _form: "You have sent a few pitches already. Please try again in an hour." });
                return setPhase("editing");
            }
            setPhase("fallback");
        } catch {
            setPhase("fallback");
        }
    }

    if (phase === "sent") {
        return (
            <div role="status" className="border-t border-(--text) pt-8">
                <h2 className="font-display text-display-2">Thank you.</h2>
                <p className="mt-6 max-w-lg text-body-lg">Your nomination is in. If it fits an upcoming season, we will reply to the email you gave us.</p>
            </div>
        );
    }

    if (phase === "fallback") {
        const body = [
            `Name: ${snapshot.name}`, `Email: ${snapshot.email}`, `Organization: ${snapshot.organization}`, `Role: ${snapshot.role}`,
            `Link: ${snapshot.link}`, `Relationship: ${snapshot.relationship}`, `Domains: ${snapshot.domains}`, "", snapshot.pitch,
        ].join("\n");
        const copyMessage = async () => {
            try {
                await navigator.clipboard.writeText(body);
                setCopied("ok");
            } catch {
                setCopied("failed");
            }
            clearTimeout(copyTimer.current);
            copyTimer.current = setTimeout(() => setCopied("idle"), 2000);
        };
        const href = CONTACT ? `mailto:${CONTACT}?subject=${encodeURIComponent(`Guest pitch: ${snapshot.name}`)}&body=${encodeURIComponent(body)}` : null;
        return (
            <div role="alert" className="border-t border-(--text) pt-8">
                <h2 className="font-display text-display-2">We could not send that.</h2>
                {href ? (
                    <>
                        <p className="mt-6 max-w-lg text-body-lg">Nothing is lost. Send it from your own mail app instead; the message is already written.</p>
                        <a href={href} className={`mt-8 inline-flex rounded-[2px] bg-(--text) px-6 py-3 font-mono text-sm text-(--surface) transition-opacity hover:opacity-85 ${FOCUS}`}>Open in your email app</a>
                    </>
                ) : (
                    <p className="mt-6 max-w-lg text-body-lg">Please reach out on Instagram, <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center font-mono underline underline-offset-4 ${FOCUS}`}>{INSTAGRAM_HANDLE}</a>, and we will take it from there. Copy your message below and paste it in a DM.</p>
                )}
                <label htmlFor="fallback-message" className="mt-8 block font-mono text-sm uppercase tracking-widest text-(--text-muted)">Your message</label>
                <textarea id="fallback-message" readOnly rows={8} value={body} onFocus={(e) => e.currentTarget.select()} className="mt-2 block w-full border border-(--text)/40 bg-transparent px-3 py-3 font-mono text-sm text-(--text) outline-none focus-visible:border-vermilion focus-visible:shadow-[inset_0_0_0_1px_var(--color-vermilion)]" />
                <div className="mt-6 flex flex-wrap items-center gap-x-8">
                    <button type="button" onClick={copyMessage} className={`inline-flex min-h-11 items-center rounded-[2px] px-6 font-mono text-sm text-(--text) ring-1 ring-(--text)/40 transition-colors hover:bg-(--surface-raised) ${FOCUS}`}>{copied === "ok" ? "Message copied" : "Copy my message"}</button>
                    <span role="status" className="font-mono text-sm text-vermilion">{copied === "failed" ? "Copy failed — select the text" : ""}</span>
                    <button type="button" onClick={() => setPhase("editing")} className={`inline-flex min-h-11 items-center font-mono text-sm underline underline-offset-4 ${FOCUS}`}>Back to the form</button>
                </div>
            </div>
        );
    }

    const pending = phase === "pending";
    const pitchLen = pitch.trim().length; // same measure as the server (trimmed)
    const over = pitchLen > PITCH_MAX;

    return (
        <form onSubmit={onSubmit} noValidate aria-busy={pending} className="space-y-10">
            {(errors._form || Object.keys(errors).length > 0) && (
                <p id="form-errors" tabIndex={-1} role="alert" className={`border-l-2 border-vermilion pl-4 text-body ${FOCUS}`}>
                    {errors._form ?? "Please fix the highlighted fields."}
                </p>
            )}

            <div className="grid gap-10 sm:grid-cols-2">
                <Field id="name" label="Your name" error={errors.name}>
                    <input {...bind("name")} required maxLength={80} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describe("name")} className={INPUT} />
                </Field>
                <Field id="email" label="Email" error={errors.email}>
                    <input {...bind("email")} type="email" required maxLength={120} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describe("email")} className={INPUT} />
                </Field>
                <Field id="organization" label="Organization" optional error={errors.organization}>
                    <input {...bind("organization")} maxLength={120} autoComplete="organization" aria-invalid={!!errors.organization} aria-describedby={describe("organization")} className={INPUT} />
                </Field>
                <Field id="role" label="Role" optional error={errors.role}>
                    <input {...bind("role")} maxLength={80} autoComplete="organization-title" aria-invalid={!!errors.role} aria-describedby={describe("role")} className={INPUT} />
                </Field>
            </div>

            <Field id="link" label="Link" optional error={errors.link} hint="A website, paper or demo.">
                <input {...bind("link")} type="url" maxLength={300} placeholder="https://" autoComplete="off" aria-invalid={!!errors.link} aria-describedby={describe("link", true)} className={INPUT} />
            </Field>

            <fieldset aria-describedby={errors.relationship ? "relationship-error" : undefined}>
                <legend className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">Who is pitching</legend>
                <div className="mt-2 flex flex-wrap gap-x-8">
                    {RELATIONSHIPS.map((r) => (
                        <label key={r.value} className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-body">
                            <input type="radio" name="relationship" value={r.value} checked={relationship === r.value} onChange={() => setRelationship(r.value)} className="size-4 accent-vermilion focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion" />
                            {r.label}
                        </label>
                    ))}
                </div>
                {errors.relationship && <p id="relationship-error" role="alert" className="mt-2 text-sm text-vermilion">{errors.relationship}</p>}
            </fieldset>

            <fieldset aria-describedby={errors.domains ? "domains-error" : "domains-hint"}>
                <legend className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">Domains</legend>
                <div className="mt-4 flex flex-wrap gap-3">
                    {DOMAINS.map((d) => {
                        const on = domains.includes(d);
                        const locked = !on && domains.length >= 3;
                        return (
                            <button key={d} type="button" aria-pressed={on} aria-disabled={locked} onClick={() => toggle(d)}
                                className={`inline-flex min-h-11 items-center px-4 font-mono text-sm ring-1 transition-colors ${FOCUS} ${on ? "bg-(--text) text-(--surface) ring-(--text)" : "text-(--text) ring-(--text)/40 hover:bg-(--surface-raised)"} ${locked ? "cursor-not-allowed opacity-40" : ""}`}>
                                {d}
                            </button>
                        );
                    })}
                </div>
                {errors.domains ? <p id="domains-error" role="alert" className="mt-2 text-sm text-vermilion">{errors.domains}</p> : <p id="domains-hint" className="mt-2 font-mono text-xs text-(--text-muted)">Choose one to three.</p>}
            </fieldset>

            <Field id="pitch" label="The pitch" error={errors.pitch} hint="What is it, who built it, and what is new?">
                <textarea id="pitch" name="pitch" required rows={7} value={pitch} onChange={(e) => setPitch(e.target.value)} aria-invalid={!!errors.pitch} aria-describedby={`${describe("pitch", true) ?? ""} pitch-count`.trim()} className={`${TEXTAREA} resize-y`} />
                <p id="pitch-count" className={`mt-1 text-right font-mono text-xs tabular-nums ${over ? "text-vermilion" : "text-(--text-muted)"}`}>
                    {pitch.length} / {PITCH_MAX}{pitch.length < PITCH_MIN ? ` · ${PITCH_MIN - pitch.length} more to go` : ""}
                </p>
            </Field>

            {/* Honeypot: offscreen, skipped by keyboard and assistive tech. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>Company website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
            </div>

            <button type="submit" disabled={pending} className={`inline-flex items-center rounded-[2px] bg-(--text) px-8 py-4 font-mono text-sm text-(--surface) transition-opacity hover:opacity-85 disabled:opacity-60 ${FOCUS}`}>
                {pending ? "Sending…" : "Send nomination"}
            </button>
        </form>
    );
}
