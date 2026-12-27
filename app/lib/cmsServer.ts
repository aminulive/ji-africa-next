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
  cacheLife("hours");
  cacheTag("site-cms");

  try {
    const res = await fetch(`${API_URL}/cms/site`);
    if (!res.ok) return DEFAULT_SITE_CMS;
    const data = await res.json();
    return normalizeSiteCms(data);
  } catch {
    return DEFAULT_SITE_CMS;
  }
}

export async function getCachedCmsPage(slug: string): Promise<CmsPageRecord | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("site-cms");

  const cleanSlug = String(slug || "").trim().toLowerCase();
  if (!cleanSlug) return null;

  try {
    const res = await fetch(`${API_URL}/cms/pages/${encodeURIComponent(cleanSlug)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as CmsPageRecord;
    return data && data.slug ? data : null;
  } catch {
    return null;
  }
}

export async function getCachedPublishedCmsPages(): Promise<CmsPageRecord[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("site-cms");

  try {
    const res = await fetch(`${API_URL}/cms/pages`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as CmsPageRecord[]) : [];
  } catch {
    return [];
  }
}
