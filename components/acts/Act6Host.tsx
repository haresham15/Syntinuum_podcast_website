import Image from "next/image";
import Link from "next/link";
import Act from "./Act";
import HostParallax from "./HostParallax";
import MeImg from "@/components/media/me.jpg";
import { getAllEpisodes } from "@/lib/episodes";

/*
 * Act 6: the host dossier. Portrait and bio are server markup (visible with no JS); HostParallax only
 * adds the transform drift on top at md and up.
 *
 * DRAFT FOR USER APPROVAL. The bio is built only from facts already in the repo:
 *  P1 "began as Adapt: Implementing Innovations" -> components/sections/HistorySwitch.tsx, app/layout.tsx description
 *  P1 "leaders ... had more to offer than Adapt" -> HistorySwitch.tsx ("Adapt isn't the only lesson the leaders I talked to had to offer")
 *  P1 "continuum of synthesis"                  -> HistorySwitch.tsx ("It is the continuum of synthesis")
 *  P2 topic list                                -> app/layout.tsx description, components/seo/JsonLd.tsx description
 *  P2 "ingested like a film or album"           -> HistorySwitch.tsx ("It needs to be ingested like a film or album")
 *  Strip location "The Ohio State University"   -> About.tsx ("LOC: OHIO_STATE_UNIV"), JsonLd.tsx affiliation
 * Host-since month and the conversation count are derived from the episode data (earliest releaseDate).
 */
const BIO = [
    "Haresh started the show as Adapt: Implementing Innovations. The leaders he talked to had more to offer than one lesson about adapting, so the show became Syntinuum, the continuum of synthesis.",
    "The conversations cover AI, wearable technology, sustainable innovation, hydrogen fuel cells, smart devices and neural interfaces. He says change cannot be taught like algebra. It needs to be ingested like a film or an album.",
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text)";

export default async function Act6Host() {
    const episodes = await getAllEpisodes();
    if (!episodes.length) return null;
    const earliest = episodes.map((e) => e.releaseDate).sort()[0];
    const since = new Date(earliest).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

    return (
        <Act id="act-host" polarity="dark" label="The host" className="py-24 md:py-40">
            <HostParallax className="page-container px-6 sm:px-10">
                <div className="grid items-start gap-12 md:grid-cols-[5fr_7fr] md:gap-16 lg:gap-24">
                    <figure data-par="img" className="mx-auto w-full max-w-sm will-change-transform md:mx-0 md:max-w-none">
                        <Image
                            src={MeImg}
                            alt="Haresh Murugesan, host of Syntinuum"
                            sizes="(min-width: 768px) 40vw, 90vw"
                            placeholder="blur"
                            className="h-auto w-full border border-(--hairline) object-cover"
                        />
                    </figure>

                    <div data-par="text" className="will-change-transform md:pt-12">
                        <p className="font-mono text-xs uppercase tracking-[0.14em] text-(--amber-text)">The host</p>
                        <h2 className="mt-4 font-display text-display-2 text-(--text)">Haresh Murugesan</h2>
                        {/* DRAFT FOR USER APPROVAL */}
                        <div className="mt-8 max-w-[52ch] space-y-5 text-body-lg text-(--text-muted)">
                            {BIO.map((p) => (
                                <p key={p}>{p}</p>
                            ))}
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
                                <dd className="mt-1 text-(--text)">The Ohio State University</dd>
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
