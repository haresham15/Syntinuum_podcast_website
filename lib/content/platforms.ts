export const SITE_URL = "https://syntinuumpodcast.com";

// Show-level platform URLs shared by every episode.
export const SPOTIFY_URL = "https://open.spotify.com/show/5LPGObcWQdkoERNzZsdL98";
export const APPLE_URL = "https://podcasts.apple.com/us/podcast/syntinuum-endless-evolutions/id1729494958";
export const AMAZON_URL = "https://music.amazon.com/podcasts/a9b7e115-185a-4324-ae2d-33488a4fd26c/syntinuum-endless-evolutions";
export const CASTBOX_URL = "https://castbox.fm/channel/Syntinuum%3A-Endless-Evolutions-id6033032?country=us";
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/channel/UCg2BeZarXY7YLdnFYwRS_HQ";

/** Episode video link when a YouTube id is known, otherwise the channel. */
export function youtubeUrlFor(youtubeId?: string): string {
    return youtubeId ? `https://youtu.be/${youtubeId}` : YOUTUBE_CHANNEL_URL;
}

export const INSTAGRAM_URL = "https://www.instagram.com/syntinuum_podcast/";
export const INSTAGRAM_HANDLE = "@syntinuum_podcast";

export const X_URL = "https://x.com/AdaptPodcastCo";
export const X_HANDLE = "@AdaptPodcastCo";

/** Public RSS feed (Spotify for Creators / Anchor). */
export const RSS_URL = "https://anchor.fm/s/e7741084/podcast/rss";
