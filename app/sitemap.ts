import { getAdUrl } from './lib/adUrl';
import { extractCategoryTree, getCategoryPath } from './lib/categoryUrl';
import type { MetadataRoute } from 'next';

const SITE_URL = 'https://www.ji.africa';
const API_URL = 'https://ji-africa-backend.onrender.com/api';

function toValidDate(value: any): Date {
  const d = new Date(value || Date.now());
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/blog`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/contact`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/terms`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.5 },
  ];

  let blogRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/blog`, {
      next: { revalidate: 3600, tags: ['blog'] },
    });
    if (res.ok) {
      const posts = await res.json();
      if (Array.isArray(posts)) {
        blogRoutes = [...posts]
          .filter((post: any) => post && String(post.slug || '').trim())
          .sort(
            (a: any, b: any) =>
              new Date(b.updated_at || b.created_at || 0).getTime() -
              new Date(a.updated_at || a.created_at || 0).getTime()
          )
          .map((post: any) => ({
            url: `${SITE_URL}/blog/${String(post.slug).trim()}`,
            lastModified: toValidDate(post.updated_at || post.created_at),
            changeFrequency: 'weekly' as const,
            priority: 0.8,
          }));
      }
    }
  } catch {}

  let adRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/ads?limit=500`, {
      next: { revalidate: 3600, tags: ['ads'] },
    });
    if (res.ok) {
      const data = await res.json();
      const ads = Array.isArray(data) ? data : Array.isArray(data?.ads) ? data.ads : [];
      adRoutes = ads
        .filter((ad: any) => ad.status === 'Available')
        .map((ad: any) => ({
          url: getAdUrl(ad),
          lastModified: toValidDate(ad.created_at),
          changeFrequency: 'daily' as const,
          priority: 0.85,
        }));
    }
  } catch {}

  let categoryRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/categories`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const cats = await res.json();
      if (Array.isArray(cats)) {
        for (const cat of cats) {
          categoryRoutes.push({
            url: `${SITE_URL}${getCategoryPath(cat)}`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.88,
          });
          for (const sub of extractCategoryTree(cat)) {
            categoryRoutes.push({
              url: `${SITE_URL}${getCategoryPath(cat, sub.name)}`,
              lastModified: new Date(),
              changeFrequency: 'daily',
              priority: 0.82,
            });
          }
        }
      }
    }
  } catch {}

  let cmsCustomRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/cms/pages`, {
      next: { revalidate: 3600, tags: ['site-cms'] },
    });
    if (res.ok) {
      const pages = await res.json();
      if (Array.isArray(pages)) {
        cmsCustomRoutes = pages
          .filter((p: any) => p && !p.is_system && String(p.slug || '').trim())
          .map((p: any) => ({
            url: `${SITE_URL}/p/${String(p.slug).trim()}`,
            lastModified: toValidDate(p.updated_at),
            changeFrequency: 'monthly' as const,
            priority: 0.72,
          }));
      }
    }
  } catch {}

  return [...staticRoutes, ...cmsCustomRoutes, ...categoryRoutes, ...blogRoutes, ...adRoutes];
}