"use client";

import { useState } from "react";

/** Show notes collapsed to ~6 lines behind a toggle. */
export default function ShowNotes({ paragraphs }: { paragraphs: string[] }) {
    const [open, setOpen] = useState(false);
    const long = paragraphs.join("").length > 500;
    return (
        <div>
            <div id="show-notes" className={`space-y-4 text-body leading-relaxed text-(--text) ${long && !open ? "line-clamp-6" : ""}`}>
                {paragraphs.map((p, i) => (
                    <p key={i} className="whitespace-pre-line break-words">
                        {p}
                    </p>
                ))}
            </div>
            {long && (
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls="show-notes"
                    onClick={() => setOpen((o) => !o)}
                    className="mt-4 inline-flex min-h-11 items-center font-mono text-sm uppercase tracking-widest text-amber-ink underline underline-offset-4 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-ink"
                >
                    {open ? "Show less" : "Read full show notes"}
                </button>
            )}
        </div>
    );
}
