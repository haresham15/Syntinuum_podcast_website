"use client";

/** Current year, computed in the browser so a static build does not freeze it. */
export default function FooterYear({ fallback }: { fallback: number }) {
    return <span suppressHydrationWarning>{new Date().getFullYear() || fallback}</span>;
}
