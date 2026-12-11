import Act from "./Act";
import { PreviewStatus } from "./HearPreviewButton";
import BroadcastSectionHeader from "@/components/v5/BroadcastSectionHeader";
import KineticCarousel from "@/components/v5/KineticCarousel";
import EpisodeCard from "@/components/v5/EpisodeCard";
import PitchCard from "@/components/v5/PitchCard";
import { getEpisodesBySeason } from "@/lib/episodes";
import { seasonSpan } from "@/lib/episode-format";

/**
 * Act 3: Season 03, the flagship deck. Every live Season 3 episode, newest first, as tall poster
 * cards with the 60-second preview inline, then the nominate card. Facts come from the episode data.
 */
export default function Act4Spotlight() {
    const episodes = [...getEpisodesBySeason(3)].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    if (!episodes.length) return null;
    const span = seasonSpan(episodes.map((e) => e.releaseDate));
    const next = `EP_${String(Math.max(...episodes.map((e) => e.episodeNumber)) + 1).padStart(2, "0")}`;

    return (
        <Act id="act-season-3" label="Season 3" className="scroll-mt-20 py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <BroadcastSectionHeader
                    index="03"
                    title="Season 03"
                    telemetry={
                        <>
                            GROWING &amp; LEARNING <span className="text-(--structure)">{"//"}</span> {String(episodes.length).padStart(2, "0")} RELEASED
                            <br />
                            {span.toUpperCase()}
                        </>
                    }
                />
            </div>
            <KineticCarousel label="Season 3 episodes" variant="flagship" className="mt-10 md:mt-12">
                {episodes.map((ep, i) => (
                    <EpisodeCard key={ep.slug} episode={ep} priority={i === 0} preview />
                ))}
                <PitchCard next={next} />
            </KineticCarousel>
            <PreviewStatus />
        </Act>
    );
}
