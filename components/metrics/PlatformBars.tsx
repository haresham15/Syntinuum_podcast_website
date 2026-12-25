import type { PlatformShare } from "@/lib/content/metrics";

const fmt = (n: number) => n.toLocaleString("en-US");

/** Horizontal bars, unified bio-teal signal with solid vermilion on the largest. Labels are direct; the table is the accessible twin. */
export default function PlatformBars({ data }: { data: PlatformShare[] }) {
    const max = Math.max(...data.map((d) => d.value));
    const total = data.reduce((s, d) => s + d.value, 0);
    return (
        <figure>
            <figcaption className="font-mono text-sm uppercase tracking-widest text-(--text-muted)">
                Views and streams by platform
            </figcaption>
            <ul aria-hidden className="mt-8 space-y-5">
                {data.map((d, i) => (
                    <li key={d.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-2 sm:grid-cols-[9rem_1fr_5rem] sm:gap-x-6">
                        <span className="text-body">{d.label}</span>
                        <span className="font-mono text-sm tabular-nums text-(--text) sm:order-3 sm:text-right">{fmt(d.value)}</span>
                        <span className="col-span-2 block h-2.5 sm:order-2 sm:col-span-1">
                            <span
                                className={`block h-full rounded-r-[2px] ${i === 0 ? "bg-vermilion" : "bg-(--structure)"}`}
                                style={{ width: `max(3px, ${(d.value / max) * 100}%)` }}
                            />
                        </span>
                    </li>
                ))}
            </ul>
            <p aria-hidden className="mt-6 font-mono text-xs tabular-nums text-(--text-muted)">Total {fmt(total)}</p>
            <table className="sr-only">
                <caption>Views and streams by platform</caption>
                <thead>
                    <tr><th scope="col">Platform</th><th scope="col">Views or streams</th></tr>
                </thead>
                <tbody>
                    {data.map((d) => (
                        <tr key={d.label}><th scope="row">{d.label}</th><td>{fmt(d.value)}</td></tr>
                    ))}
                    <tr><th scope="row">Total</th><td>{fmt(total)}</td></tr>
                </tbody>
            </table>
        </figure>
    );
}
