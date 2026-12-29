import { getAdUrl } from './lib/adUrl';
import { extractCategoryTree, getCategoryPath } from './lib/categoryUrl';
import type { MetadataRoute } from 'next';

const SITE_URL = 'https://www.ji.africa';
const API_URL = 'https://ji-africa-backend.onrender.com/api';

function toValidDate(value: unknown): Date {
  const d = new Date(
    typeof value === 'string' || typeof value === 'number' || value instanceof Date
      ? value
      : Date.now()
  );
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

async function safeFetchJson(url: string, tags?: string[]) {
  try {
    const res = await fetch(url, {
      // Sitemap fetches up to 1,500 ads; cache for 6 hours to avoid rewriting huge payloads on every edit
      next: tags ? { revalidate: 21600, tags } : { revalidate: 21600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/featured`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/request`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/flyer`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
  ];

  const [postsData, catsData, cmsPagesData, adsPage1, adsPage2, adsPage3] =
    await Promise.all([
      safeFetchJson(`${API_URL}/blog`, ['blog']),
      safeFetchJson(`${API_URL}/categories`, ['categories']),
      safeFetchJson(`${API_URL}/cms/pages`, ['site-cms']),
      safeFetchJson(`${API_URL}/ads?page=1&limit=500`),
      safeFetchJson(`${API_URL}/ads?page=2&limit=500`),
      safeFetchJson(`${API_URL}/ads?page=3&limit=500`),
    ]);

  const blogRoutes: MetadataRoute.Sitemap = Array.isArray(postsData)
    ? [...postsData]
        .filter((post: Record<string, unknown>) => post && String(post.slug || '').trim())
        .sort(
          (a: Record<string, unknown>, b: Record<string, unknown>) =>
            toValidDate(b.updated_at || b.created_at).getTime() -
            toValidDate(a.updated_at || a.created_at).getTime()
        )
        .map((post: Record<string, unknown>) => ({
          url: `${SITE_URL}/blog/${String(post.slug).trim()}`,
          lastModified: toValidDate(post.updated_at || post.created_at),
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        }))
    : [];

  const allAdsRaw: Array<Record<string, unknown>> = [];
  const seenAdIds = new Set<string>();
  for (const pagePayload of [adsPage1, adsPage2, adsPage3]) {
    const list = Array.isArray(pagePayload)
      ? pagePayload
      : Array.isArray(pagePayload?.ads)
      ? pagePayload.ads
      : [];
    for (const ad of list) {
      const idStr = String(ad?.id || '');
      if (!idStr || seenAdIds.has(idStr) || ad.status !== 'Available') continue;
      seenAdIds.add(idStr);
      allAdsRaw.push(ad);
    }
  }

  const adRoutes: MetadataRoute.Sitemap = allAdsRaw.map((ad) => ({
    url: getAdUrl(ad as Parameters<typeof getAdUrl>[0]),
    lastModified: toValidDate(ad.created_at),
    changeFrequency: 'daily' as const,
    priority: 0.85,
  }));

  // Emit active public seller storefronts derived from live ads
  const seenShopHandles = new Set<string>();
  const shopRoutes: MetadataRoute.Sitemap = [];
  for (const ad of allAdsRaw) {
    const handle = String(ad.seller_username || ad.user_id || '').trim();
    if (!handle || seenShopHandles.has(handle)) continue;
    seenShopHandles.add(handle);
    shopRoutes.push({
      url: `${SITE_URL}/shop/${encodeURIComponent(handle)}`,
      lastModified: toValidDate(ad.created_at),
      changeFrequency: 'weekly',
      priority: 0.72,
    });
  }

  const categoryRoutes: MetadataRoute.Sitemap = [];
  if (Array.isArray(catsData)) {
    for (const cat of catsData) {
      categoryRoutes.push({
        url: `${SITE_URL}${getCategoryPath(cat)}`,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.88,
      });
      for (const sub of extractCategoryTree(cat)) {
        categoryRoutes.push({
          url: `${SITE_URL}${getCategoryPath(cat, sub.name)}`,
          lastModified: now,
          changeFrequency: 'daily',
          priority: 0.82,
        });
      }
    }
  }

  const cmsCustomRoutes: MetadataRoute.Sitemap = Array.isArray(cmsPagesData)
    ? cmsPagesData
        .filter((p: Record<string, unknown>) => p && !p.is_system && String(p.slug || '').trim())
        .map((p: Record<string, unknown>) => ({
          url: `${SITE_URL}/p/${String(p.slug).trim()}`,
          lastModified: toValidDate(p.updated_at),
          changeFrequency: 'monthly' as const,
          priority: 0.72,
        }))
    : [];

  return [
    ...staticRoutes,
    ...cmsCustomRoutes,
    ...categoryRoutes,
    ...blogRoutes,
    ...shopRoutes,
    ...adRoutes,
  ];
}
