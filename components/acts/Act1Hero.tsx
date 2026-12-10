import Link from "next/link";
import Act from "./Act";
import HeroStage from "./HeroStage";
import PlayEpisodeButton from "@/components/player/PlayEpisodeButton";
import { getAllEpisodes, getLatestEpisode, toPlayerEpisode } from "@/lib/episodes";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--text)";

/**
 * Act 0/1: cold open and hero. All text is server-rendered and readable without JS;
 * HeroStage adds the cold open and the pinned dolly on top.
 */
export default async function Act1Hero() {
    const episodes = await getAllEpisodes();
    const latest = getLatestEpisode();
    const count = episodes.length;

    return (
        <Act id="act-hero" polarity="dark" label="Syntinuum podcast">
            <HeroStage className="relative isolate flex min-h-[100svh] flex-col overflow-x-clip px-6 pt-24 pb-10 sm:px-10 md:pt-32 md:pb-14">
                <div aria-hidden className="hero-glow pointer-events-none absolute inset-0 -z-10" />
                <div data-canvas-slot="helix" aria-hidden className="pointer-events-none absolute inset-0 -z-10" />

                <div className="page-container flex flex-1 flex-col">
                    <p className="max-w-[44ch] border-l border-(--hairline) pl-4 font-mono text-caption text-(--text-muted)">
                        <dfn className="not-italic text-(--text)">syn·tin·u·um</dfn> /sɪnˈtɪn.ju.əm/ — n.
                        <span className="mt-1 block">The continuous synthesis of ideas into working technology.</span>
                    </p>

                    <div className="my-auto py-10 md:py-14">
                        <div data-hero="dissolve">
                            <div className="hero-rise">
                                <h1
                                    data-hero="wordmark"
                                    className="font-display text-[clamp(4.25rem,1rem+15vw,11rem)] leading-[0.9] tracking-[-0.03em] whitespace-nowrap text-(--text)"
                                >
                                    Syntinuum
                                </h1>
                            </div>
                            <p data-hero="tagline" className="hero-fade mt-5 font-display text-display-2 italic text-(--text-muted) md:mt-10">
                                Endless Evolutions
                            </p>
                        </div>
                        <p data-hero="rise" className="mt-8 max-w-[36ch] text-body-lg text-(--text)">
                            Conversations with the people building new technology, recorded while the work is still in progress.
                        </p>
                    </div>

                    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        <p className="font-mono text-caption text-(--text-muted)">
                            Season {latest.season} · {count} {count === 1 ? "episode" : "episodes"} · Hosted by Haresh Murugesan
                        </p>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <PlayEpisodeButton
                                episode={toPlayerEpisode(latest)}
                                label="Play latest"
                                ariaLabel={`Play latest episode: ${latest.title}`}
                                className={`inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-amber px-6 font-semibold text-obsidian transition-[filter] hover:brightness-110 ${focusRing}`}
                            />
                            <Link
                                href="#act-discography"
                                className={`inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-full border border-(--hairline) px-6 font-medium text-(--text) transition-colors hover:border-(--text-muted) ${focusRing}`}
                            >
                                Explore the archive
                            </Link>
                        </div>
                    </div>
                </div>
            </HeroStage>
        </Act>
    );
}
