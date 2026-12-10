import { SITE_URL } from "@/lib/content/platforms";
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/design', '/api/'],
        },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
