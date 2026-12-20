import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  // Keep admin dashboards and non-public API endpoints out of crawlers.
  // Public utility/transactional routes (/cart, /checkout, /forum/auth/, /unsubscribe, /offline)
  // are intentionally NOT blocked here so Googlebot can read their `X-Robots-Tag: noindex` header
  // instead of flagging them as "Blocked by robots.txt" in Google Search Console.
  const blockedPaths = [
    '/admin',
    '/admin-panel',
    '/admin-panel.html',
    '/ads-admin',
    '/banner-admin',
    '/blog/admin',
    '/forum/admin',
    '/madinaface3bridgeproject/admin',
    '/offer-admin',
    '/partners-admin',
    '/shirleys/admin',
    '/website-questionnaire/admin',
    '/api/',
  ];

  // Explicit Allow rules override `Disallow: /api/` (longest-match rule) so Next.js assets
  // and dynamic OpenGraph / product images render properly in Google Search & Discover.
  const publicAssetAllows = [
    '/',
    '/_next/static/',
    '/_next/image/',
    '/ads.txt',
    '/api/og-blog-image/',
    '/api/og-product/',
    '/api/og-image',
    '/api/og-custom',
    '/api/social-share-image',
    '/api/surprise-reveal-image/',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: publicAssetAllows,
        disallow: blockedPaths,
      },
      {
        userAgent: 'Googlebot',
        allow: [
          ...publicAssetAllows,
          '/rss.xml',
          '/feed.xml',
          '/sitemap.xml',
          '/news-sitemap.xml',
        ],
        disallow: blockedPaths,
      },
      {
        userAgent: 'Googlebot-News',
        allow: [
          ...publicAssetAllows,
          '/blog/',
          '/news-sitemap.xml',
          '/rss.xml',
          '/feed.xml',
        ],
        disallow: blockedPaths,
      },
      {
        userAgent: 'Googlebot-Image',
        allow: publicAssetAllows,
        disallow: blockedPaths,
      },
      {
        userAgent: 'Bingbot',
        allow: publicAssetAllows,
        disallow: blockedPaths,
      },
      {
        userAgent: 'DuckDuckBot',
        allow: publicAssetAllows,
        disallow: blockedPaths,
      },
      {
        userAgent: 'Google-adstxt',
        allow: ['/ads.txt'],
      },
      {
        userAgent: 'Mediapartners-Google',
        allow: ['/'],
      },
    ],
    sitemap: [
      'https://www.itservicesfreetown.com/sitemap.xml',
      'https://www.itservicesfreetown.com/news-sitemap.xml',
    ],
  };
}
