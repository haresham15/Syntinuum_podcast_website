"use client";

import { useEffect, useRef, useState } from "react";

async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // Fall back to a hidden textarea and execCommand (insecure origins, older browsers).
        try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            ta.remove();
            return ok;
        } catch {
            return false;
        }
    }
}

export default function FeedCopyButton({ url, className }: { url: string; className?: string }) {
    const [msg, setMsg] = useState("");
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

    async function onClick() {
        const ok = await copyText(url);
        setMsg(ok ? "Feed URL copied" : "Copy failed. Feed URL: " + url);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setMsg(""), 3000);
    }

    return (
        <>
            <button type="button" onClick={onClick} className={className}>
                Copy feed URL
            </button>
            <span role="status" aria-live="polite" className="font-mono text-xs text-(--amber-text) sm:ml-3">{msg}</span>
        </>
    );
}
