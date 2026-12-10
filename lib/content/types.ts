export const DOMAINS = [
    "AI & Data",
    "Hardware & Wearables",
    "Bio & FoodTech",
    "MedTech & Neuro",
    "CleanTech",
    "Architecture & Design",
] as const;

export type Domain = (typeof DOMAINS)[number];

export interface Guest {
    name: string;
    role?: string;
    organization?: string;
}

/** Fields the home page carousels render. Keeps showNotes out of client props. */
export interface EpisodeCard {
    slug: string;
    title: string;
    guestNames: string;
    product: string;
    summary: string;
    coverImage: string;
}

/** What the persistent audio player needs. Plain data, safe to pass to client components. */
export interface PlayerEpisode {
    slug: string;
    title: string;
    guestNames: string;
    coverImage: string;
    accentHex: string;
    audioUrl: string;
    durationSeconds: number;
    youtubeId?: string;
    spotifyUrl: string;
    appleUrl: string;
}

export interface Chapter {
    timeSeconds: number;
    label: string;
}

export interface Episode {
    slug: string;
    season: 1 | 2 | 3;
    episodeNumber: number;
    title: string;
    product: string;
    guests: Guest[];
    domains: Domain[];
    tags: string[];
    releaseDate: string; // ISO 8601, from snapshot pubDate
    durationSeconds: number; // from snapshot
    hookStartSeconds?: number; // editorial, optional: where the 60-second preview starts
    summary: string; // existing site desc, copy-scrubbed
    showNotes: string; // snapshot descriptionText
    takeaways: string[];
    chapters: Chapter[]; // from snapshot (already range-checked)
    media: {
        coverImage: string;
        accentHex: string;
        rssAudioUrl: string;
        youtubeId?: string;
        spotifyUrl: string;
        appleUrl: string;
        amazonUrl?: string;
        castboxUrl?: string;
        shortClips?: Array<{ title: string; videoUrl: string }>;
    };
}
