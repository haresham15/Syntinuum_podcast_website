import { SITE_URL } from "@/lib/content/platforms";
import { MetadataRoute } from 'next';
import { getAllEpisodes } from '@/lib/episodes';

const SITE = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const episodes = await getAllEpisodes();
    
    const episodeRoutes: MetadataRoute.Sitemap = episodes.map((ep) => ({
        url: `${SITE}/episodes/${ep.slug}`,
        lastModified: new Date(ep.releaseDate),
        changeFrequency: 'monthly',
        priority: 0.9,
    }));

    const staticRoutes: MetadataRoute.Sitemap = [
        {
            url: SITE,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 1,
        },
        {
            url: `${SITE}/episodes`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${SITE}/metrics`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.6,
        },
        {
            url: `${SITE}/metrics/one-pager`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.3,
        },
        {
            url: `${SITE}/pitch`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.5,
        },
    ];

    return [...staticRoutes, ...episodeRoutes];
}
