import Link from "next/link";
import type { CSSProperties } from "react";
import { Star } from "lucide-react";
import Act from "./Act";
import BandSkew from "./BandSkew";
import CountUp from "./CountUp";
import { getAllEpisodes } from "@/lib/episodes";
import BroadcastSectionHeader from "@/components/v5/BroadcastSectionHeader";
import { rankings } from "@/lib/content/metrics";
import { catalogDomains, formatAsOf, guestOrganizations, latestAsOf, metricById } from "@/lib/metrics";

const HEADLINE_IDS = ["reach", "shortform", "youtube", "rating", "countries"];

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
                                className="whitespace-nowrap px-6 font-sans text-display-2 font-semibold uppercase tracking-[-0.03em] text-(--text) after:ml-12 after:font-mono after:text-(--structure) after:content-['·'] motion-reduce:whitespace-normal motion-reduce:text-body-lg motion-reduce:after:content-none"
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

/**
 * Act 2: the signal strip. Guest organizations band (velocity-skewed), an 8/4 telemetry rail of the
 * verified figures with the rankings beside it, then the domains band. Every figure and ranking comes
 * from lib/content/metrics.ts with its date; sources are on /metrics.
 */
export default async function Act2Credibility() {
    const episodes = await getAllEpisodes();
    const orgs = guestOrganizations(episodes).map((o) => o.toUpperCase());
    const domains = catalogDomains(episodes).map((d) => d.toUpperCase());
    const figures = HEADLINE_IDS.map((id) => metricById(id));

    return (
        <Act id="act-credibility" label="Guest authority and impact" className="py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <BroadcastSectionHeader
                    index="02"
                    title="Guest authority"
                    telemetry={<>IMPACT_TELEMETRY <span className="text-(--structure)">{"//"}</span> AS OF {formatAsOf(latestAsOf()).toUpperCase()}</>}
                />
            </div>

            <BandSkew className="mt-12 overflow-x-clip md:mt-16">
                <Band items={orgs} dir="left" label="Guest organizations" copies={3} />
            </BandSkew>

            <div className="page-container mt-14 grid gap-10 px-6 sm:px-10 md:mt-20 lg:grid-cols-12 lg:gap-8">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-8">
                    {figures.map((m) => (
                        <div key={m.id} className="flex flex-col border-t border-(--structure)/40 pt-3">
                            <dt className="telemetry min-h-[2lh] text-caption uppercase text-(--text-muted)">{m.label}</dt>
                            <dd className="pt-3">
                                <span className="telemetry flex items-baseline gap-1.5 text-[clamp(2.25rem,1.4rem+3vw,3.75rem)] leading-none font-bold tracking-[-0.04em] text-(--text)">
                                    <CountUp display={m.display.replace(/★$/, "")} />
                                    {m.display.endsWith("★") && (
                                        <>
                                            <Star
                                                aria-hidden
                                                className="size-[0.68em] shrink-0 self-center fill-(--life) text-(--life)"
                                                strokeWidth={1.5}
                                            />
                                            <span className="sr-only"> out of 5 stars</span>
                                        </>
                                    )}
                                </span>
                                {m.detail && <span className="mt-2 block text-caption text-(--text-muted)">{m.detail}</span>}
                            </dd>
                        </div>
                    ))}
                </dl>
                <div className="surface-chassis self-start p-6 lg:col-span-4">
                    <p className="telemetry text-caption text-(--text-muted)">
                        RANKINGS <span className="text-(--structure)">{"//"}</span> {rankings.length}
                    </p>
                    <ul className="mt-4 space-y-4">
                        {rankings.map((r) => (
                            <li key={r.label} className="border-t border-(--hairline) pt-3 first:border-t-0 first:pt-0">
                                <p className="font-sans text-body-lg font-semibold text-(--text)">{r.label}</p>
                                {r.detail && <p className="text-caption text-(--text-muted)">{r.detail}</p>}
                            </li>
                        ))}
                    </ul>
                    <Link
                        href="/metrics"
                        className="telemetry mt-6 inline-flex min-h-11 items-center gap-1.5 text-caption text-(--text) underline decoration-(--hairline) underline-offset-4 hover:decoration-(--life) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--focus-ring)"
                    >
                        SOURCES <span aria-hidden>→</span>
                    </Link>
                </div>
            </div>

            <BandSkew className="mt-16 overflow-x-clip md:mt-24">
                <Band items={domains} dir="right" label="Domains covered" copies={5} />
            </BandSkew>
        </Act>
    );
}
