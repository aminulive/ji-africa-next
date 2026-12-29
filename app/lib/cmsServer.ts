import { cacheLife, cacheTag } from "next/cache";
import {
  CmsPageRecord,
  DEFAULT_SITE_CMS,
  SiteCmsConfig,
  normalizeSiteCms,
} from "./cms";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://ji-africa-backend.onrender.com/api";

export async function getCachedSiteCms(): Promise<SiteCmsConfig> {
  "use cache";
  cacheTag("site-cms");

  try {
    const res = await fetch(`${API_URL}/cms/site`, {
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const data = await res.json();
      cacheLife("hours");
      return normalizeSiteCms(data);
    }
  } catch {}

  cacheLife({ stale: 30, revalidate: 120, expire: 300 });
  return DEFAULT_SITE_CMS;
}

export async function getCachedCmsPage(slug: string): Promise<CmsPageRecord | null> {
  "use cache";
  cacheTag("site-cms");

  const cleanSlug = String(slug || "").trim().toLowerCase();
  if (!cleanSlug) {
    cacheLife({ stale: 30, revalidate: 120, expire: 300 });
    return null;
  }

  try {
    const res = await fetch(`${API_URL}/cms/pages/${encodeURIComponent(cleanSlug)}`, {
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const data = (await res.json()) as CmsPageRecord;
      if (data && data.slug) {
        cacheLife("hours");
        return data;
      }
    }
  } catch {}

  cacheLife({ stale: 30, revalidate: 120, expire: 300 });
  return null;
}

export async function getCachedPublishedCmsPages(): Promise<CmsPageRecord[]> {
  "use cache";
  cacheTag("site-cms");

  try {
    const res = await fetch(`${API_URL}/cms/pages`, {
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const data = await res.json();
      cacheLife("hours");
      return Array.isArray(data) ? (data as CmsPageRecord[]) : [];
    }
  } catch {}

  cacheLife({ stale: 30, revalidate: 120, expire: 300 });
  return [];
}
