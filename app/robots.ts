import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard/',
          '/profile',
          '/wishlist',
          '/messages',
          '/sell',
          '/login',
          '/api/',
          '/*?*q=',
          '/*?*sort=',
          '/*?*page=',
          '/*?*min=',
          '/*?*max=',
          '/*?*utm_',
          '/*?*fbclid=',
          '/*?*gclid=',
        ],
      },
    ],
    sitemap: 'https://www.ji.africa/sitemap.xml',
  };
}
