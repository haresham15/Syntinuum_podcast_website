import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/design', '/api/'],
        },
        sitemap: 'https://syntinuumpodcast.com/sitemap.xml',
    };
}
