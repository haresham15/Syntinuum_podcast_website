import snapshot from "./content/rss-snapshot.json" with { type: "json" };
import { episodeMeta } from "./content/episodes.ts";
import {
    AMAZON_URL,
    APPLE_URL,
    CASTBOX_URL,
    SPOTIFY_URL,
} from "./content/platforms.ts";
import type { Chapter, Episode, EpisodeCard, PlayerEpisode } from "./content/types.ts";
import { scoreRelated } from "./related.ts";
import { stripHonorifics } from "./episode-format.ts";

export type { Episode, EpisodeCard, PlayerEpisode } from "./content/types.ts";

function guestNamesOf(ep: Episode): string {
    return ep.guests.map((g) => g.name).join(" & ");
}

export function toCard(ep: Episode): EpisodeCard {
    return {
        slug: ep.slug,
        title: ep.title,
        guestNames: guestNamesOf(ep),
        product: ep.product,
        summary: ep.summary,
        coverImage: ep.media.coverImage,
    };
}

/** The slice of an episode the audio store and player UI use. */
export function toPlayerEpisode(ep: Episode): PlayerEpisode {
    return {
        slug: ep.slug,
        title: ep.title,
        guestNames: guestNamesOf(ep),
        coverImage: ep.media.coverImage,
        accentHex: ep.media.accentHex,
        audioUrl: ep.media.rssAudioUrl,
        durationSeconds: ep.durationSeconds,
        youtubeId: ep.media.youtubeId,
        spotifyUrl: ep.media.spotifyUrl,
        appleUrl: ep.media.appleUrl,
    };
}

interface SnapshotItem {
    slug: string;
    season: number;
    episode: number;
    pubDate: string;
    durationSeconds: number;
    audioUrl: string;
    descriptionText: string;
    chapters: Chapter[];
}

function buildEpisodes(): Episode[] {
    const items = snapshot.items as SnapshotItem[];
    const itemSlugs = new Set(items.map((i) => i.slug));
    const metaSlugs = Object.keys(episodeMeta);

    const missingMeta = items.filter((i) => !(i.slug in episodeMeta)).map((i) => i.slug);
    const missingItem = metaSlugs.filter((s) => !itemSlugs.has(s));
    if (missingMeta.length || missingItem.length) {
        throw new Error(
            `Episode content mismatch. In RSS snapshot but no editorial meta: [${missingMeta.join(", ")}]. ` +
            `In editorial meta but not in RSS snapshot: [${missingItem.join(", ")}].`
        );
    }

    return items.map((item) => {
        const meta = episodeMeta[item.slug];
        return {
            slug: item.slug,
            season: item.season as 1 | 2 | 3,
            episodeNumber: item.episode,
            title: meta.title,
            product: meta.product,
            guests: meta.guests,
            domains: meta.domains,
            tags: meta.tags,
            releaseDate: item.pubDate,
            durationSeconds: item.durationSeconds,
            hookStartSeconds: meta.hookStartSeconds,
            summary: meta.summary,
            showNotes: stripHonorifics(item.descriptionText),
            takeaways: meta.takeaways,
            chapters: item.chapters,
            media: {
                coverImage: meta.coverImage,
                accentHex: meta.accentHex,
                rssAudioUrl: item.audioUrl,
                youtubeId: meta.youtubeId,
                spotifyUrl: SPOTIFY_URL,
                appleUrl: APPLE_URL,
                amazonUrl: AMAZON_URL,
                castboxUrl: CASTBOX_URL,
            },
        };
    });
}

const episodes: Episode[] = buildEpisodes();

export async function getAllEpisodes(): Promise<Episode[]> {
    return episodes;
}

export function getEpisodesBySeason(n: 1 | 2 | 3): Episode[] {
    return episodes.filter((e) => e.season === n);
}

export function getLatestEpisode(): Episode {
    return episodes.reduce((a, b) => (b.releaseDate > a.releaseDate ? b : a));
}

export async function getEpisodeById(id: string): Promise<Episode | undefined> {
    return episodes.find((e) => e.slug === id);
}

export async function getRelatedEpisodes(id: string, count: number): Promise<Episode[]> {
    const target = episodes.find((e) => e.slug === id);
    if (!target) return [];
    return scoreRelated(target, episodes, count);
}
