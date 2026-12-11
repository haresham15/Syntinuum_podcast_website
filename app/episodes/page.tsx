import { SITE_URL } from "@/lib/content/platforms";
import { getAllEpisodes, toCard } from "@/lib/episodes";
import { Metadata } from "next";
import EpisodeSearch from "@/components/features/EpisodeSearch";
import DiscographyList from "@/components/acts/DiscographyList";

export const metadata: Metadata = {
    title: "All Episodes",
    description: "Browse every episode of the Syntinuum Podcast. Explore interviews with tech founders, innovators, and visionaries covering AI, wearable technology, sustainable innovation, smart devices, neural interfaces, and more. Listen on Spotify, Apple Podcasts, YouTube, and Amazon Music.",
    keywords: [
        "Syntinuum episodes", "Syntinuum Podcast episodes", "all Syntinuum episodes",
        "technology podcast episodes", "innovation podcast episodes", "tech interview episodes",
        "AI podcast episodes", "wearable tech podcast", "Haresh Murugesan episodes",
    ],
    alternates: {
        canonical: "/episodes",
    },
    openGraph: {
        title: "All Episodes – Syntinuum Podcast",
        description: "Browse every episode of the Syntinuum Podcast featuring tech founders and innovators.",
        url: `${SITE_URL}/episodes`,
        siteName: "Syntinuum Podcast",
        type: "website",
    },
};

export default async function EpisodesIndexPage() {
    const episodes = [...(await getAllEpisodes())].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    const items = episodes.map((ep) => {
        const c = toCard(ep);
        return { slug: ep.slug, text: `${c.title} ${c.guestNames} ${c.product || ""} ${c.summary || ""}`.toLowerCase() };
    });

    return (
        <main className="min-h-screen bg-(--surface) px-6 pt-28 pb-24 text-(--text) sm:px-10">
            <div className="page-container">
                <header className="mb-14">
                    <h1 className="font-display text-display-1">All episodes</h1>
                    <p className="mt-4 max-w-[48ch] text-body-lg text-(--text-muted)">
                        Every Syntinuum conversation, newest first, grouped by season.
                    </p>
                </header>
                <EpisodeSearch items={items}>
                    <DiscographyList episodes={episodes} headingLevel={2} />
                </EpisodeSearch>
            </div>
        </main>
    );
}
