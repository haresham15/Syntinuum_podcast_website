import Link from "next/link";
import type { CSSProperties } from "react";
import Act from "./Act";
import BandSkew from "./BandSkew";
import CountUp from "./CountUp";
import { getAllEpisodes } from "@/lib/episodes";
import { rankings } from "@/lib/content/metrics";
import { guestOrganizations, metricById } from "@/lib/metrics";

const HEADLINE_IDS = ["reach", "rating", "episodes", "countries"];

/**
 * One marquee band. The track holds `copies` identical lists (enough to out-run a 2560px viewport);
 * only the first is exposed to assistive tech and, under reduced motion, only the first shows,
 * wrapped as a ruled list.
 */
function Band({ items, dir, label, copies }: { items: string[]; dir: "left" | "right"; label: string; copies: number }) {
    return (
        <div data-band className="overflow-hidden border-t border-(--hairline) py-4 last:border-b motion-reduce:overflow-visible">
            <div
                data-dir={dir}
                style={{ "--copies": copies } as CSSProperties}
                className="band-track flex w-max motion-reduce:w-full"
            >
                {Array.from({ length: copies }, (_, c) => (
                    <ul
                        key={c}
                        role="list"
                        aria-hidden={c > 0 || undefined}
                        aria-label={c === 0 ? label : undefined}
                        className={`flex shrink-0 items-center motion-reduce:min-w-0 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:py-2 ${c > 0 ? "motion-reduce:hidden" : ""}`}
                    >
                        {items.map((t) => (
                            <li
                                key={t}
                                className="whitespace-nowrap px-6 font-display text-display-2 text-(--text) after:ml-12 after:text-(--amber-text) after:content-['/'_/_''] motion-reduce:whitespace-normal motion-reduce:text-body-lg motion-reduce:after:content-none"
                            >
                                {t}
                            </li>
                        ))}
                    </ul>
                ))}
            </div>
        </div>
    );
}

/** Act 2: credibility. Two counter-scrolling bands, then the four headline figures. */
export default async function Act2Credibility() {
    const episodes = await getAllEpisodes();
    const orgs = guestOrganizations(episodes);
    const recognition = rankings.map((r) => r.label);
    const figures = HEADLINE_IDS.map((id) => metricById(id));

    return (
        <Act id="act-credibility" polarity="dark" label="Credibility" className="py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <h2 className="max-w-[18ch] font-display text-display-1 text-(--text)">Who we&rsquo;ve talked to, and the numbers so far</h2>
            </div>

            <BandSkew className="mt-12 overflow-x-clip md:mt-16">
                <Band items={orgs} dir="left" label="Guest organizations" copies={3} />
                <Band items={recognition} dir="right" label="Rankings and recognition" copies={5} />
            </BandSkew>

            <div className="page-container mt-16 px-6 sm:px-10 md:mt-24">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
                    {figures.map((m) => (
                        <div key={m.id} className="flex flex-col border-t border-(--hairline) pt-4">
                            <dt className="text-body text-(--text-muted)">{m.label}</dt>
                            <dd className="mt-auto pt-3 font-display text-[clamp(3rem,1.5rem+5vw,6rem)] leading-none tabular-nums text-(--text)">
                                <CountUp display={m.display} />
                            </dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-10 text-caption text-(--text-muted)">
                    <Link
                        href="/metrics"
                        className="underline underline-offset-4 hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--text)"
                    >
                        See sources &rarr;
                    </Link>
                </p>
            </div>
        </Act>
    );
}
