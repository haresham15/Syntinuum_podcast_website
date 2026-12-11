import { SITE_URL } from "@/lib/content/platforms";
import { Metadata } from "next";
import Act5Discography from "@/components/acts/Act5Discography";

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

/** Every episode, all three seasons, through the same three archive views as the home page. */
export default function EpisodesIndexPage() {
    return (
        <main className="min-h-screen pt-16">
            <Act5Discography seasons={[3, 2, 1]} id="episodes" headingLevel="h1" title="All episodes" index={null} />
        </main>
    );
}
