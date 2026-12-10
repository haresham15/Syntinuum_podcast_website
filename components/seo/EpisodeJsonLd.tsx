import { SITE_URL } from "@/lib/content/platforms";
import type { Episode } from "@/lib/episodes";
import { youtubeUrlFor } from "@/lib/content/platforms";
import { isoDuration } from "@/lib/episode-format";
import { jsonLdString } from "@/lib/jsonld";

const SITE = SITE_URL;

export default function EpisodeJsonLd({ episode }: { episode: Episode }) {
    const url = `${SITE}/episodes/${episode.slug}`;
    const image = episode.media.coverImage ? `${SITE}${episode.media.coverImage}` : `${SITE}/icon.png`;
    const duration = isoDuration(episode.durationSeconds);
    const guestNames = episode.guests.map((g) => g.name).join(" & ");

    const episodeSchema = {
        "@context": "https://schema.org",
        "@type": "PodcastEpisode",
        name: episode.title,
        description: episode.summary,
        datePublished: episode.releaseDate,
        url,
        episodeNumber: episode.episodeNumber,
        partOfSeason: {
            "@type": "PodcastSeason",
            seasonNumber: episode.season,
        },
        partOfSeries: {
            "@type": "PodcastSeries",
            name: "Syntinuum: Endless Evolutions",
            url: SITE,
        },
        associatedMedia: {
            "@type": "AudioObject",
            contentUrl: episode.media.rssAudioUrl,
            encodingFormat: "audio/mpeg",
            duration,
        },
        timeRequired: duration,
        image,
        actor: [
            ...episode.guests.map((g) => ({
                "@type": "Person",
                name: g.name,
                ...(g.role && { jobTitle: g.role }),
                ...(g.organization && { worksFor: { "@type": "Organization", name: g.organization } }),
            })),
            { "@type": "Person", name: "Haresh Murugesan", url: SITE },
        ],
        ...(episode.media.youtubeId && {
            video: {
                "@type": "VideoObject",
                name: `${episode.title} – Syntinuum Podcast`,
                description: `Watch ${guestNames} discuss ${episode.product || episode.title}.`,
                contentUrl: youtubeUrlFor(episode.media.youtubeId),
                thumbnailUrl: `https://i.ytimg.com/vi/${episode.media.youtubeId}/hqdefault.jpg`,
                uploadDate: episode.releaseDate,
            },
        }),
    };

    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Syntinuum Podcast", item: SITE },
            { "@type": "ListItem", position: 2, name: "Episodes", item: `${SITE}/#episodes` },
            { "@type": "ListItem", position: 3, name: episode.title, item: url },
        ],
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(episodeSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbSchema) }} />
        </>
    );
}
