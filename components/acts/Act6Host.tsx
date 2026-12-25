import Image from "next/image";
import Link from "next/link";
import Act from "./Act";
import HostParallax from "./HostParallax";
import MeImg from "@/components/media/me.jpg";
import { getAllEpisodes } from "@/lib/episodes";
import { catalogDomains } from "@/lib/metrics";
import BroadcastSectionHeader from "@/components/v5/BroadcastSectionHeader";
import PointerSpotlight from "@/components/v5/PointerSpotlight";
import { HOST_MANIFESTO, HOST_PILLARS, HOST_TELEMETRY } from "@/lib/content/origin";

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

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

/**
 * Act 6: The Architect (SOURCE_CODE.md). A 5/7 split dossier: the portrait in a chassis viewfinder
 * with a procedural bio-teal rim treatment (deep teal key from the left, bright seafoam rim from the right) and the
 * protocol telemetry; the manifesto, the two pillar modules and the facts on the right.
 * HostParallax drifts the columns at 0.88x / 1.10x; the viewfinder carries a pointer spotlight.
 */
export default async function Act6Host() {
    const episodes = await getAllEpisodes();
    if (!episodes.length) return null;
    const areas = joinList(catalogDomains(episodes));
    const earliest = episodes.map((e) => e.releaseDate).sort()[0];
    const since = new Date(earliest).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    const telemetry = [...HOST_TELEMETRY, { key: "EPISODES", value: String(episodes.length) }];

    return (
        <Act id="act-host" label="The host" className="py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <BroadcastSectionHeader index="06" title="The architect" telemetry={<>SOURCE_CODE.md</>} />
            </div>
            <HostParallax className="page-container mt-12 px-6 sm:px-10 md:mt-16">
                <div className="grid items-start gap-12 md:grid-cols-12 md:gap-10 lg:gap-16">
                    <figure data-par="img" className="mx-auto w-full max-w-sm md:col-span-5 md:mx-0 md:max-w-none md:will-change-transform">
                        <PointerSpotlight className="surface-chassis group/vf relative p-3">
                            <div className="relative isolate overflow-hidden">
                                <Image
                                    src={MeImg}
                                    alt="Haresh Murugesan, host of Syntinuum"
                                    sizes="(min-width: 768px) 36vw, 90vw"
                                    placeholder="blur"
                                    className="h-auto w-full object-cover grayscale contrast-125 brightness-90"
                                />
                                {/* Editorial bio-teal rim key: deep teal fill left, bright seafoam edge right */}
                                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_oklch,var(--color-signal-deep)_58%,transparent),transparent_55%)] mix-blend-screen" />
                                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(270deg,color-mix(in_oklch,var(--color-signal-bright)_38%,transparent),transparent_40%)] mix-blend-screen" />
                                <div aria-hidden className="absolute inset-0 bg-(--color-abyss)/25 mix-blend-multiply" />
                                {/* Pointer spotlight (fine pointers, motion allowed). */}
                                <div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 [background:radial-gradient(180px_circle_at_var(--mx,50%)_var(--my,50%),color-mix(in_oklch,var(--color-ink)_16%,transparent),transparent_70%)] motion-safe:[@media(hover:hover)]:group-hover/vf:opacity-100" />
                                {/* Optical focus frame marks kept off the subject's face */}
                                <span aria-hidden className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t border-l border-(--color-ink)/55" />
                                <span aria-hidden className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t border-r border-(--color-ink)/55" />
                                <span aria-hidden className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b border-l border-(--color-ink)/55" />
                                <span aria-hidden className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 border-r border-b border-(--color-ink)/55" />
                                <span aria-hidden className="telemetry pointer-events-none absolute top-3.5 left-9 text-[10px] tracking-[0.14em] text-(--color-ink)/75">
                                    HOST_01 // REF
                                </span>
                            </div>
                            <figcaption className="telemetry mt-3 space-y-1 text-caption text-(--text-muted)">
                                {telemetry.map((t) => (
                                    <p key={t.key}>
                                        <span className="text-(--structure)">&gt;</span> {t.key}: <span className="text-(--text)">{t.value}</span>
                                    </p>
                                ))}
                            </figcaption>
                        </PointerSpotlight>
                    </figure>

                    <div data-par="text" className="min-w-0 md:col-span-7 md:pt-8 md:will-change-transform [container-type:inline-size]">
                        <h3 className="font-display text-display-2 uppercase text-(--text)" style={{ fontSize: "min(var(--text-display-2), 9cqi)" }}>
                            Haresh Murugesan
                        </h3>
                        <p className="telemetry mt-3 text-caption text-(--text-muted)">
                            CSE @ OHIO STATE <span className="text-(--structure)">{"//"}</span> HOST SINCE {since.toUpperCase()}
                        </p>
                        {/* DRAFT FOR USER APPROVAL */}
                        <div className="mt-8 max-w-[56ch] space-y-5 text-body-lg text-(--text-muted)">
                            {HOST_MANIFESTO.map((p) => (
                                <p key={p}>{p}</p>
                            ))}
                            <p>
                                {BIO_1} Guests come from {areas}.
                            </p>
                        </div>

                        <div className="mt-10 grid gap-4 sm:grid-cols-2">
                            {HOST_PILLARS.map((p) => (
                                <div key={p.code} className="surface-chassis p-5">
                                    <p className="telemetry text-caption text-(--life)">{p.code}</p>
                                    <p className="mt-2 font-sans text-body-lg font-semibold text-(--text)">{p.title}</p>
                                    <p className="mt-1 text-caption text-(--text-muted)">{p.line}</p>
                                </div>
                            ))}
                        </div>

                        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                            <Link
                                href="/metrics"
                                className={`inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-(--cta-bg) px-6 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 ${focusRing}`}
                            >
                                PRESS KIT &amp; IMPACT <span aria-hidden>→</span>
                            </Link>
                            <Link
                                href="/metrics/one-pager"
                                className={`telemetry inline-flex min-h-11 items-center text-caption text-(--text) underline decoration-(--hairline) underline-offset-4 hover:decoration-(--life) ${focusRing}`}
                            >
                                DOWNLOAD ONE-PAGER
                            </Link>
                        </div>
                    </div>
                </div>
            </HostParallax>
        </Act>
    );
}
