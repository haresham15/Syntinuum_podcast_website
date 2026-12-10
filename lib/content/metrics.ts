// Single source of truth for every figure on /metrics and /metrics/one-pager.
// Do not round or restate these numbers anywhere else.

export type Metric = {
    id: string;
    value: number;
    display: string;
    label: string;
    detail?: string;
    source: string;
    asOf: string; // ISO date
};

export type Ranking = {
    label: string;
    detail: string;
    source: string;
    asOf: string; // ISO date, or a bare year when the list gives no finer date
};

export const metrics: Metric[] = [
    {
        id: "reach",
        value: 137514,
        display: "137K+",
        label: "Multi-platform views & streams",
        detail: "Short-form, YouTube and audio combined",
        source: "Verified private analytics audit + public YouTube/audio data",
        asOf: "2026-12-09",
    },
    {
        id: "shortform",
        value: 126399,
        display: "126K+",
        label: "Short-form video views",
        detail: "Instagram Reels 81,360 · TikTok 45,039",
        source: "Verified analytics audit (IG Insights, TikTok Studio)",
        asOf: "2026-09-05",
    },
    {
        id: "youtube",
        value: 10500,
        display: "10.5K+",
        label: "YouTube views",
        detail: "75+ watch hours",
        source: "Verified analytics audit + public YouTube data",
        asOf: "2026-12-09",
    },
    {
        id: "rating",
        value: 5.0,
        display: "5.0★",
        label: "Listener rating",
        detail: "12 ratings (Spotify 8, Apple 4)",
        source: "Spotify & Apple Podcasts public listings",
        asOf: "2026-12-09",
    },
    {
        id: "followers",
        value: 760,
        display: "760",
        label: "Followers across platforms",
        source: "Verified analytics audit",
        asOf: "2026-09-05",
    },
    {
        id: "episodes",
        value: 20,
        display: "20",
        label: "Episodes across 3 seasons",
        detail: "Since Aug 2023",
        source: "Podcast RSS feed",
        asOf: "2026-11-30",
    },
    {
        id: "countries",
        value: 15,
        display: "15+",
        label: "Countries listening",
        source: "Show analytics",
        asOf: "2026-09-05",
    },
];

export const rankings: Ranking[] = [
    {
        label: "#4 Best Dublin, Ohio Podcast",
        detail: "#1 among tech & innovation shows on the list",
        source: "FeedSpot",
        asOf: "2026-11-17",
    },
    {
        label: "Top 10 Dublin Podcasts",
        detail: "",
        source: "MillionPodcasts",
        asOf: "2026",
    },
    {
        label: "Top 50 Tech",
        detail: "",
        source: "Show-reported ranking",
        asOf: "2026-12-09",
    },
];

export type PlatformShare = { label: string; value: number };

export const platformSplit: PlatformShare[] = [
    { label: "Instagram Reels", value: 81360 },
    { label: "TikTok", value: 45039 },
    { label: "YouTube", value: 10500 },
    { label: "Audio streams", value: 615 },
];

export const showIntro = "Syntinuum is a technology and innovation interview podcast hosted by Haresh Murugesan.";
export const showFormat = "Each episode is a long-form conversation with a founder, executive or researcher about how their product was built, across";

export const hostLine = "Hosted by Haresh Murugesan";

export const pitchPath = "/pitch";
export const pitchDisplay = "syntinuumpodcast.com/pitch";
