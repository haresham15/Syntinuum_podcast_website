import Image from "next/image";
import Link from "next/link";
import Act from "./Act";
import HostParallax from "./HostParallax";
import MeImg from "@/components/media/me.jpg";
import { getAllEpisodes } from "@/lib/episodes";
import { catalogDomains } from "@/lib/metrics";

/*
 * Act 6: the host dossier. Portrait and bio are server markup (visible with no JS); HostParallax only
 * adds the transform drift on top at md and up.
 *
 * DRAFT FOR USER APPROVAL. The bio is built only from facts already in the repo:
 *  P1 "began as Adapt: Implementing Innovations" -> components/sections/HistorySwitch.tsx, app/layout.tsx description
 *  P1 "leaders ... taught more than adapting"   -> HistorySwitch.tsx ("Adapt isn't the only lesson the leaders I talked to had to offer")
 *  P2 guest areas                               -> derived: unique episode domains via catalogDomains (lib/metrics.ts)
 *  P2 "can't be taught like algebra ... ingested, like a film or an album" -> HistorySwitch.tsx
 *  Strip location "The Ohio State University"   -> About.tsx ("LOC: OHIO_STATE_UNIV"), JsonLd.tsx affiliation
 * Host-since month and the conversation count are derived from the episode data (earliest releaseDate).
 */
const BIO_1 =
    "Haresh began the show as Adapt: Implementing Innovations. The leaders he interviewed taught more than adapting, so it became Syntinuum.";

/** "A, B and C" */
function joinList(items: string[]): string {
    return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items.join("");
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text)";

export default async function Act6Host() {
    const episodes = await getAllEpisodes();
    if (!episodes.length) return null;
    const areas = joinList(catalogDomains(episodes));
    const earliest = episodes.map((e) => e.releaseDate).sort()[0];
    const since = new Date(earliest).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

    return (
        <Act id="act-host" polarity="dark" label="The host" className="py-24 md:py-40">
            <HostParallax className="page-container px-6 sm:px-10">
                <div className="grid items-start gap-12 md:grid-cols-[5fr_7fr] md:gap-16 lg:gap-24">
                    <figure data-par="img" className="mx-auto w-full max-w-sm md:will-change-transform md:mx-0 md:max-w-none">
                        <Image
                            src={MeImg}
                            alt="Haresh Murugesan, host of Syntinuum"
                            sizes="(min-width: 768px) 30vw, 90vw"
                            placeholder="blur"
                            className="h-auto w-full border border-(--hairline) object-cover"
                        />
                    </figure>

                    <div data-par="text" className="md:will-change-transform md:pt-12">
                        <p className="font-mono text-xs uppercase tracking-[0.14em] text-(--amber-text)">The host</p>
                        <h2 className="mt-4 font-display text-display-2 text-(--text)">Haresh Murugesan</h2>
                        {/* DRAFT FOR USER APPROVAL */}
                        <div className="mt-8 max-w-[52ch] space-y-5 text-body-lg text-(--text-muted)">
                            <p>{BIO_1}</p>
                            <p>
                                Guests come from {areas}. Haresh&apos;s view: change can&apos;t be taught like algebra. It has to be ingested, like a film or an album.
                            </p>
                        </div>

                        <dl className="mt-10 grid max-w-xl gap-x-8 gap-y-4 border-t border-(--hairline) pt-6 font-mono text-xs uppercase tracking-[0.08em] sm:grid-cols-3">
                            <div>
                                <dt className="text-(--text-muted)">Host since</dt>
                                <dd className="mt-1 text-(--text)">{since}</dd>
                            </div>
                            <div>
                                <dt className="text-(--text-muted)">Conversations</dt>
                                <dd className="mt-1 text-(--text)">{episodes.length}</dd>
                            </div>
                            <div>
                                <dt className="text-(--text-muted)">Student at</dt>
                                <dd className="mt-1 text-(--text)">Ohio State</dd>
                            </div>
                        </dl>

                        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                            <Link
                                href="/metrics"
                                className={`inline-flex min-h-11 items-center rounded-sm bg-amber px-6 font-medium text-obsidian transition-opacity hover:opacity-90 ${focusRing}`}
                            >
                                Press kit &amp; impact →
                            </Link>
                            <Link
                                href="/metrics/one-pager"
                                className={`inline-flex min-h-11 items-center text-(--text) underline decoration-(--hairline) underline-offset-4 hover:decoration-(--text) ${focusRing}`}
                            >
                                Download one-pager
                            </Link>
                        </div>
                    </div>
                </div>
            </HostParallax>
        </Act>
    );
}
