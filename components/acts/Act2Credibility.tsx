import Link from "next/link";
import Act from "./Act";
import BandSkew from "./BandSkew";
import CountUp from "./CountUp";
import { getAllEpisodes } from "@/lib/episodes";
import { metrics, rankings } from "@/lib/content/metrics";
import { guestOrganizations } from "@/lib/metrics";

const HEADLINE_IDS = ["reach", "rating", "episodes", "countries"];

function Band({ items, dir, label }: { items: string[]; dir: "left" | "right"; label: string }) {
    const list = (hidden: boolean) => (
        <ul
            aria-hidden={hidden || undefined}
            aria-label={hidden ? undefined : label}
            className={`flex shrink-0 items-center motion-reduce:flex-wrap motion-reduce:py-2 ${hidden ? "motion-reduce:hidden" : ""}`}
        >
            {items.map((t) => (
                <li
                    key={t}
                    className="whitespace-nowrap px-6 font-display text-display-2 text-(--text) after:ml-12 after:text-(--amber-text) after:content-['/'] motion-reduce:text-body-lg motion-reduce:after:content-none"
                >
                    {t}
                </li>
            ))}
        </ul>
    );
    return (
        <div data-band className="overflow-hidden border-t border-(--hairline) py-4 last:border-b">
            <div data-dir={dir} className="band-track flex w-max motion-reduce:w-auto">
                {list(false)}
                {list(true)}
            </div>
        </div>
    );
}

/** Act 2: credibility. Two counter-scrolling bands, then the four headline figures. */
export default async function Act2Credibility() {
    const episodes = await getAllEpisodes();
    const orgs = guestOrganizations(episodes);
    const recognition = rankings.map((r) => r.label);
    const figures = HEADLINE_IDS.map((id) => metrics.find((m) => m.id === id)).filter((m) => m !== undefined);

    return (
        <Act id="act-credibility" polarity="dark" label="Credibility" className="py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <h2 className="max-w-[18ch] font-display text-display-1 text-(--text)">Who we have talked to, and how it is going</h2>
            </div>

            <BandSkew className="mt-12 md:mt-16">
                <Band items={orgs} dir="left" label="Guest organizations" />
                <Band items={recognition} dir="right" label="Rankings and recognition" />
            </BandSkew>

            <div className="page-container mt-16 px-6 sm:px-10 md:mt-24">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
                    {figures.map((m) => (
                        <div key={m.id} className="border-t border-(--hairline) pt-4">
                            <dt className="text-body text-(--text-muted)">{m.label}</dt>
                            <dd className="mt-3 font-display text-[clamp(3rem,1.5rem+5vw,6rem)] leading-none tabular-nums text-(--text)">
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
                        See sources →
                    </Link>
                </p>
            </div>
        </Act>
    );
}
