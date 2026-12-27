import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/manage',
        '/ordered',
        '/anorder',
        '/confidential',
        '/bandwalk',
        '/mypage',
        '/order',
        '/cart',
        '/payment',
      ],
    },
    sitemap: 'https://lfourteen.life/sitemap.xml',
  };
}
