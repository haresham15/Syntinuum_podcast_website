import KineticCarousel from "@/components/v5/KineticCarousel";
import EpisodeCard from "@/components/v5/EpisodeCard";
import type { Episode } from "@/lib/episodes";

/** Tag-matched related episodes as a deck carousel (scores from lib/related.ts via getRelatedEpisodes). */
export default function RelatedTransmissions({ episodes }: { episodes: Episode[] }) {
    if (!episodes.length) return null;
    return (
        <section aria-labelledby="related-title" className="py-20">
            <KineticCarousel
                label="Related transmissions"
                heading={
                    <h2 id="related-title" className="font-display text-display-2 uppercase text-(--text)">
                        Related transmissions
                    </h2>
                }
            >
                {episodes.map((ep) => (
                    <EpisodeCard key={ep.slug} episode={ep} sizes="(min-width: 1024px) 340px, (min-width: 640px) 300px, 64vw" />
                ))}
            </KineticCarousel>
        </section>
    );
}
