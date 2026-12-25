import Link from "next/link";
import Act from "./Act";
import HeroStage from "./HeroStage";
import PlayEpisodeButton from "@/components/player/PlayEpisodeButton";
import HeroSculpture, { type FeaturedTransmission } from "@/components/hero/HeroSculpture";
import { getAllEpisodes, getEpisodesBySeason, getLatestEpisode, toPlayerEpisode } from "@/lib/episodes";
import { episodeCode } from "@/lib/episode-format";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--focus-ring)";

/**
 * Act 1: poster hero. The SYNTINUUM wordmark (LCP, server-rendered, readable without JS) runs the
 * full width; under it a 7/5 split puts the pronunciation, copy and CTAs left and the sculpture with
 * the Featured Transmission card right, the sculpture rising into the wordmark's line.
 * HeroStage adds the cold open and the pinned dolly; HeroSculpture adds the WebGL sculpture.
 */
export default async function Act1Hero() {
    const episodes = await getAllEpisodes();
    const latest = getLatestEpisode();
    const featured: FeaturedTransmission[] = [...getEpisodesBySeason(3)]
        .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
        .map((ep) => ({ episode: toPlayerEpisode(ep), code: episodeCode(ep.season, ep.episodeNumber), hookStartSeconds: ep.hookStartSeconds ?? 0 }));

    return (
        <Act id="act-hero" label="Syntinuum podcast">
            <HeroStage className="relative isolate flex min-h-[100svh] flex-col overflow-x-clip pt-22 pb-8 md:pt-24 md:pb-10">
                <div aria-hidden className="hero-glow pointer-events-none absolute inset-0 -z-10" />

                <div className="page-container px-6 sm:px-10">
                    <p className="telemetry flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--hairline) pb-3 text-caption text-(--text-muted)">
                        <span>
                            v5.0 :: <span className="text-(--life)">SIGNAL ONLINE</span>
                        </span>
                        <span>
                            SEASON {String(latest.season).padStart(2, "0")} · {episodes.length} TRANSMISSIONS · HOST: HARESH MURUGESAN
                        </span>
                    </p>
                    <div data-hero="dissolve" className="pointer-events-none relative z-10 mt-6 [container-type:inline-size] md:mt-8">
                        <div className="hero-rise">
                            <h1 data-hero="wordmark" className="hero-wordmark font-display uppercase whitespace-nowrap text-(--text)">
                                Syntinuum
                            </h1>
                        </div>
                        <p data-hero="tagline" className="hero-fade mt-1 font-serif-accent text-display-2 text-(--life) italic">
                            endless evolutions
                        </p>
                    </div>
                </div>

                <div className="page-container mt-10 grid flex-1 gap-10 px-6 sm:px-10 lg:mt-0 lg:grid-cols-12 lg:gap-8">
                    <div data-hero="rise" className="flex flex-col justify-start gap-7 lg:col-span-6 lg:pt-12">
                        <p className="max-w-[46ch] border-l-2 border-(--structure-fill) pl-4 telemetry text-caption text-(--text-muted)">
                            <dfn className="text-(--text) not-italic">/sin-te-num/</dfn> • noun
                            <span className="mt-1 block text-(--text)">A continuous synthesis of innovation.</span>
                        </p>
                        <p className="max-w-[38ch] text-body-lg text-(--text)">
                            Conversations with the people building new technology, recorded while the work is still in progress.
                        </p>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <PlayEpisodeButton
                                episode={toPlayerEpisode(latest)}
                                label="START LISTENING"
                                ariaLabel={`START LISTENING: ${latest.title}`}
                                className={`inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[2px] bg-(--cta-bg) px-6 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 ${focusRing}`}
                            />
                            <Link
                                href="#act-season-3"
                                className={`inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[2px] border border-(--structure) px-6 font-semibold tracking-wide text-(--text) transition-colors hover:bg-(--structure-fill)/15 ${focusRing}`}
                            >
                                EXPLORE SEASONS <span aria-hidden>↓</span>
                            </Link>
                        </div>
                        <div aria-hidden className="hidden max-w-md pt-4 lg:block">
                            <div className="ticks w-full" />
                            <p className="telemetry mt-2 flex justify-between text-[11px] uppercase tracking-[0.12em] text-(--text-muted)">
                                <span>FREQ // INNOVATION</span>
                                <span>AUDIO + VIDEO DOSSIERS</span>
                            </p>
                        </div>
                    </div>
                    <div className="lg:col-span-6">
                        <HeroSculpture featured={featured} />
                    </div>
                </div>
            </HeroStage>
        </Act>
    );
}
