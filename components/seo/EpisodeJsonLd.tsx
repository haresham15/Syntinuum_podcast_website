import { Episode } from "@/lib/episodes";
import { youtubeUrlFor } from "@/lib/content/platforms";

export default function EpisodeJsonLd({ episode }: { episode: Episode }) {
    const guestNames = episode.guests.map((g) => g.name).join(" & ");
    const episodeSchema = {
        '@context': 'https://schema.org',
        '@type': 'PodcastEpisode',
        name: episode.title,
        headline: `${episode.title} – Syntinuum Podcast`,
        description: `${episode.summary.substring(0, 200).trim()}... Listen to ${guestNames} discuss ${episode.product || episode.title} on the Syntinuum Podcast.`,
        datePublished: episode.releaseDate,
        timeRequired: 'PT45M',
        url: `https://syntinuumpodcast.com/episodes/${episode.slug}`,
        image: episode.media.coverImage ? `https://syntinuumpodcast.com${episode.media.coverImage}` : 'https://syntinuumpodcast.com/icon.png',
        partOfSeries: {
            '@type': 'PodcastSeries',
            name: 'Syntinuum: Endless Evolutions',
            url: 'https://syntinuumpodcast.com',
        },
        creator: {
            '@type': 'Person',
            name: 'Haresh Murugesan',
            url: 'https://syntinuumpodcast.com',
        },
        ...(episode.guests.length > 0 && {
            actor: episode.guests.map((g) => ({
                '@type': 'Person',
                name: g.name
            }))
        }),
        ...(episode.media.rssAudioUrl && {
            associatedMedia: {
                '@type': 'AudioObject',
                contentUrl: episode.media.rssAudioUrl,
                encodingFormat: 'audio/mpeg',
            }
        }),
        ...(episode.media.youtubeId && {
            video: {
                '@type': 'VideoObject',
                name: `${episode.title} – Syntinuum Podcast`,
                description: `Watch ${guestNames} discuss ${episode.product || episode.title}.`,
                contentUrl: youtubeUrlFor(episode.media.youtubeId),
                thumbnailUrl: episode.media.coverImage ? `https://syntinuumpodcast.com${episode.media.coverImage}` : 'https://syntinuumpodcast.com/icon.png',
                uploadDate: episode.releaseDate,
            }
        }),
        keywords: `${episode.title}, ${guestNames}, ${episode.product || ''}, Syntinuum, technology podcast, innovation podcast, Haresh Murugesan`.trim(),
    };

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Syntinuum Podcast',
                item: 'https://syntinuumpodcast.com',
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: 'Episodes',
                item: 'https://syntinuumpodcast.com/#episodes',
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: episode.title,
                item: `https://syntinuumpodcast.com/episodes/${episode.slug}`,
            },
        ],
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(episodeSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
        </>
    );
}
