import type { Metadata } from "next";
import { SITE_URL } from "@/lib/content/platforms";
import { Analytics } from "@vercel/analytics/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Instrument_Serif, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { clsx } from "clsx";
import Navbar from "@/components/layout/Navbar";
import Act7Curtain from "@/components/acts/Act7Curtain";
import Providers from "@/components/providers/Providers";

const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

// Each verification tag is included only when its env var is set.
const verification: NonNullable<Metadata["verification"]> = {};
if (process.env.GOOGLE_SITE_VERIFICATION) verification.google = process.env.GOOGLE_SITE_VERIFICATION;
if (process.env.YANDEX_VERIFICATION) verification.yandex = process.env.YANDEX_VERIFICATION;
// Bing uses a meta tag approach handled by the same field
if (process.env.BING_SITE_VERIFICATION) verification.other = { 'msvalidate.01': process.env.BING_SITE_VERIFICATION };

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: "Syntinuum Podcast | Technology & Innovation Podcast | Emerging Tech, AI, Sustainability",
        template: "%s | Syntinuum Podcast"
    },
    description: "Syntinuum (formerly Adapt: Implementing Innovations) is a technology and innovation podcast by Haresh Murugesan. Each episode explores emerging tech, AI, wearable technology, sustainable innovation, hydrogen fuel cells, smart devices, neural interfaces, and the visionary founders building the future. Listen free on Spotify, Apple Podcasts, YouTube, Amazon Music, and Castbox. New episodes weekly at syntinuumpodcast.com.",
    keywords: [
        // Brand terms - exact match
        "Syntinuum", "Syntinuum Podcast", "Syntinuum Endless Evolutions",
        "syntinuumpodcast", "syntinuumpodcast.com", "www.syntinuumpodcast.com",
        "Syntinuum host", "Syntinuum episodes", "Syntinuum meaning",
        "Syntinuum podcast episodes", "Syntinuum technology", "Syntinuum AI",
        "what is Syntinuum", "Syntinuum interview", "Syntinuum youtube",
        "Syntinuum spotify", "Syntinuum apple podcasts", "Syntinuum amazon music",
        "Syntinuum season 1", "Syntinuum season 2", "Syntinuum season 3",
        // Legacy brand
        "Adapt Podcast", "Adapt Implementing Innovations", "Adapt podcast Ohio State",
        // Host
        "Haresh Murugesan", "Haresh Murugesan podcast", "Haresh Murugesan Syntinuum",
        "Haresh Murugesan Ohio State", "Haresh Murugesan technology",
        // Tech & Innovation - broad match
        "technology podcast", "innovation podcast", "tech podcast", "tech podcast 2024",
        "best tech podcasts", "new technology podcast", "technology podcast episodes",
        "emerging technology podcast", "product innovation podcast", "startup podcast",
        "AI podcast", "artificial intelligence podcast", "machine learning podcast",
        "sustainability podcast", "clean technology podcast", "green innovation",
        "wearable technology podcast", "smart technology podcast", "IoT podcast",
        "smart rings", "neural earbuds", "smart pen", "hydrogen fuel cell",
        "augmented reality surgery", "AR headset", "sustainable packaging",
        "AI art protection", "speech technology", "mental health tech",
        "smart mirror", "posture technology", "color scanning pen",
        "future technology podcast", "tech interviews", "tech founder interviews",
        // Topic-specific long-tails
        "podcast about innovation", "podcast about technology", "podcast about AI",
        "podcast about wearables", "podcast about sustainability",
        "podcast about emerging tech", "podcast about startup founders",
        "technology trends podcast", "innovation leadership podcast",
        "tech product reviews podcast", "hardware innovation podcast",
        // University & Location
        "Ohio State podcast", "OSU podcast", "college tech podcast",
        "Ohio State University podcast", "Columbus Ohio podcast"
    ],
    authors: [{ name: "Haresh Murugesan", url: "https://syntinuumpodcast.com" }],
    creator: "Haresh Murugesan",
    publisher: "Syntinuum",
    category: "Technology",
    alternates: {
        canonical: "/",
    },
    openGraph: {
        type: "website",
        locale: "en_US",
        url: "https://syntinuumpodcast.com",
        title: "Syntinuum Podcast | Technology & Innovation | Emerging Tech, AI, Sustainability",
        description: "Syntinuum is a technology and innovation podcast exploring emerging tech, AI, wearable technology, sustainable innovation, and the visionary founders building the future. Listen free on Spotify, Apple Podcasts, YouTube, and more.",
        siteName: "Syntinuum Podcast",
        images: [
            {
                url: "/icon.png",
                width: 1200,
                height: 630,
                alt: "Syntinuum Podcast – Technology and Innovation Podcast by Haresh Murugesan",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Syntinuum Podcast – Technology & Innovation | Endless Evolutions",
        description: "Explore emerging tech, AI, wearable technology, sustainable innovation, and the founders building the future. Listen free on Spotify, Apple Podcasts, YouTube, and more.",
        images: ["/icon.png"],
        creator: "@AdaptPodcastCo",
    },
    icons: {
        icon: "/icon.png",
        shortcut: "/icon.png",
        apple: "/icon.png",
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    verification,
};

export const viewport = {
    themeColor: '#07080A',
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            data-polarity="dark"
            className={clsx(instrumentSerif.variable, geist.variable, geistMono.variable, "dark")}
            suppressHydrationWarning
        >
            <body
                suppressHydrationWarning
                className={clsx(
                    "antialiased bg-(--surface) text-(--text) grain min-h-screen"
                )}
            >
                <Navbar />
                <Providers>
                    {/* Opaque and above the footer: the page lifts away to reveal the curtain footer. */}
                    <div className="relative z-10 bg-(--surface)">{children}<div aria-hidden data-curtain-sentinel /></div>
                    <Act7Curtain />
                </Providers>
                {process.env.VERCEL && <Analytics />}
                {process.env.NEXT_PUBLIC_GA_ID && <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />}
            </body>
        </html>
    );
}
