import { cacheLife, cacheTag } from "next/cache";
import type { SellerEngagementMetrics } from "./sellerPresence";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://ji-africa-backend.onrender.com/api";

export interface PublicAdRecord {
  id: number;
  user_id?: number;
  title: string;
  slug?: string;
  price: number;
  image?: string | null;
  description?: string;
  condition?: string | null;
  brand?: string | null;
  type?: string | null;
  status?: string;
  category_id?: number | null;
  category_name?: string;
  subcategory?: string | null;
  sub_subcategory?: string | null;
  region_id?: number | null;
  sub_region_id?: number | null;
  shop_address?: string;
  seller_name?: string;
  seller_username?: string;
  seller_shop_name?: string;
  seller_phone?: string;
  whatsapp_link?: string;
  has_seller_contact?: boolean;
  seller_verified?: boolean;
  seller_last_active_at?: string | null;
  seller_created_at?: string | null;
  seller_metrics?: SellerEngagementMetrics | null;
  ji_trust_enabled?: boolean;
  fulfillment_type?: string | null;
  estimated_delivery_label?: string | null;
  external_affiliate_url?: string | null;
  affiliate_partner?: string | null;
  extra_delivery_fee_ngn?: number;
  is_vip?: boolean;
  vip_type?: string | null;
  is_negotiable?: boolean;
  views_count?: number;
  attributes?: Record<string, unknown>;
  is_featured?: boolean;
  featured_priority_rank?: number;
  featured_priority_label?: string;
  [key: string]: unknown;
}

export async function getCachedSingleAd(rawId: string): Promise<PublicAdRecord | null> {
  "use cache";

  const normalizedId = decodeURIComponent(String(rawId || "")).trim();
  if (!normalizedId) {
    cacheLife({ stale: 30, revalidate: 120, expire: 300 });
    return null;
  }

  const trailingId =
    normalizedId.match(/-(\d+)$/)?.[1] || (/^\d+$/.test(normalizedId) ? normalizedId : "");

  // Tag ONLY with this specific ad's tags + ad-details-all (NOT 'ads') so editing one ad
  // never busts the edge cache of every other /ad/[id] page on the site.
  cacheTag("ad-details-all", `ad:${normalizedId}`);
  if (trailingId && trailingId !== normalizedId) {
    cacheTag(`ad:${trailingId}`);
  }

  try {
    const singleRes = await fetch(
      `${API_URL}/ads/${encodeURIComponent(normalizedId)}`,
      { signal: AbortSignal.timeout(15000) }
    ).catch(() => null);

    if (singleRes && singleRes.ok) {
      const singleData = (await singleRes.json()) as { ad?: PublicAdRecord } & Partial<PublicAdRecord>;
      const ad = singleData?.ad || (singleData?.id ? (singleData as PublicAdRecord) : null);
      if (ad) {
        if (ad.slug && String(ad.slug) !== normalizedId) {
          cacheTag(`ad:${ad.slug}`);
        }
        cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
        return ad;
      }
    }

    // Fallback scan only when single lookup failed or returned 404
    const listRes = await fetch(`${API_URL}/ads?page=1&limit=60`, {
      signal: AbortSignal.timeout(12000),
    }).catch(() => null);
    if (listRes && listRes.ok) {
      const listData = (await listRes.json()) as { ads?: PublicAdRecord[] };
      const matchId = trailingId || normalizedId;
      const found =
        (listData.ads || []).find(
          (a) => String(a.slug) === String(normalizedId) || String(a.id) === String(matchId)
        ) || null;
      if (found) {
        cacheLife({ stale: 120, revalidate: 600, expire: 3600 });
        return found;
      }
    }
  } catch (err) {
    console.error("getCachedSingleAd error:", err);
  }

  // Never cache misses/errors for long, but avoid 15s churn under bot scans of dead URLs
  cacheLife({ stale: 30, revalidate: 120, expire: 300 });
  return null;
}

export async function getCachedFeaturedAds(
  limit = 24
): Promise<{ ads: PublicAdRecord[]; total: number }> {
  "use cache";
  cacheTag("featured-ads");

  try {
    const res = await fetch(`${API_URL}/ads/featured?limit=${Math.min(100, Math.max(1, limit))}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = (await res.json()) as { ads?: PublicAdRecord[]; total?: number };
      const ads = Array.isArray(data?.ads) ? data.ads : [];
      // On-demand revalidation via tag 'featured-ads' handles live updates; avoid 60s "minutes" profile churn
      cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
      return {
        ads,
        total: typeof data?.total === "number" ? data.total : ads.length,
      };
    }
  } catch {}

  cacheLife({ stale: 30, revalidate: 120, expire: 300 });
  return { ads: [], total: 0 };
}

export async function getStaticAdParamsList(): Promise<{ id: string }[]> {
  try {
    const [trendingRes, featuredRes] = await Promise.all([
      fetch(`${API_URL}/ads?page=1&limit=100&sort=trending`, {
        next: { revalidate: 3600, tags: ["ads"] },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null),
      fetch(`${API_URL}/ads/featured?limit=40`, {
        next: { revalidate: 3600, tags: ["featured-ads"] },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null),
    ]);

    const seen = new Set<string>();
    const params: { id: string }[] = [];

    const collect = (list: unknown) => {
      if (!Array.isArray(list)) return;
      for (const item of list as PublicAdRecord[]) {
        const key = String(item?.slug || item?.id || "").trim();
        if (key && !seen.has(key)) {
          seen.add(key);
          params.push({ id: key });
        }
      }
    };

    if (featuredRes && featuredRes.ok) {
      const fData = (await featuredRes.json()) as { ads?: PublicAdRecord[] };
      collect(fData?.ads);
    }
    if (trendingRes && trendingRes.ok) {
      const tData = (await trendingRes.json()) as { ads?: PublicAdRecord[] };
      collect(tData?.ads);
    }

    return params.length > 0 ? params : [{ id: "1" }];
  } catch {
    return [{ id: "1" }];
  }
}
