"use client";

import { getAdPath } from "./adUrl";

export interface AdPreviewSnapshot {
  path: string;
  id: number | string;
  slug?: string;
  title: string;
  price: number;
  image: string;
  description?: string;
  shop_address?: string;
  condition?: string;
  brand?: string;
  category_name?: string;
  seller_name?: string;
  seller_shop_name?: string;
  seller_verified?: boolean;
  ji_trust_enabled?: boolean;
  is_vip?: boolean;
  vip_type?: string | null;
  is_negotiable?: boolean;
  featured_priority_label?: string | null;
  ts: number;
}

const STORAGE_KEY = "ji_ad_preview_v1";
const PREVIEW_TTL_MS = 25_000;
const API_BASE = "https://ji-africa-backend.onrender.com";

function extractPrimaryImage(rawImage: unknown): string {
  if (!rawImage) return "";
  let first = "";
  if (Array.isArray(rawImage) && typeof rawImage[0] === "string") {
    first = rawImage[0];
  } else if (typeof rawImage === "string") {
    try {
      const parsed = JSON.parse(rawImage) as unknown;
      if (Array.isArray(parsed) && typeof parsed[0] === "string") {
        first = parsed[0];
      } else {
        first = rawImage;
      }
    } catch {
      first = rawImage;
    }
  }
  if (!first) return "";
  if (first.startsWith("http") || first.startsWith("data:")) return first;
  return `${API_BASE}${first}`;
}

export function saveAdPreview(ad: Record<string, unknown> | null | undefined): void {
  if (typeof window === "undefined" || !ad || !ad.id) return;
  try {
    const path = getAdPath({
      id: ad.id as string | number,
      slug: typeof ad.slug === "string" ? ad.slug : undefined,
      title: typeof ad.title === "string" ? ad.title : undefined,
    });
    const snapshot: AdPreviewSnapshot = {
      path,
      id: ad.id as string | number,
      slug: typeof ad.slug === "string" ? ad.slug : undefined,
      title: String(ad.title || ""),
      price: Number(ad.price || 0),
      image: extractPrimaryImage(ad.image),
      description: typeof ad.description === "string" ? ad.description.slice(0, 400) : "",
      shop_address:
        typeof ad.shop_address === "string"
          ? ad.shop_address
          : typeof ad.location === "string"
          ? ad.location
          : "Nigeria",
      condition: typeof ad.condition === "string" ? ad.condition : undefined,
      brand: typeof ad.brand === "string" ? ad.brand : undefined,
      category_name: typeof ad.category_name === "string" ? ad.category_name : undefined,
      seller_name: typeof ad.seller_name === "string" ? ad.seller_name : undefined,
      seller_shop_name: typeof ad.seller_shop_name === "string" ? ad.seller_shop_name : undefined,
      seller_verified: Boolean(ad.seller_verified),
      ji_trust_enabled: Boolean(ad.ji_trust_enabled),
      is_vip: Boolean(ad.is_vip),
      vip_type: typeof ad.vip_type === "string" ? ad.vip_type : null,
      is_negotiable: Boolean(ad.is_negotiable),
      featured_priority_label:
        typeof ad.featured_priority_label === "string" ? ad.featured_priority_label : null,
      ts: Date.now(),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {}
}

export function readAdPreview(pathname?: string | null): AdPreviewSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdPreviewSnapshot;
    if (!parsed || !parsed.title || Date.now() - Number(parsed.ts || 0) > PREVIEW_TTL_MS) {
      return null;
    }
    if (!pathname) return parsed;
    const cleanPath = decodeURIComponent(pathname).toLowerCase();
    const snapPath = decodeURIComponent(parsed.path || "").toLowerCase();
    if (cleanPath === snapPath) return parsed;

    const pathMatch = cleanPath.match(/\/ad\/(?:.*-)?(\d+)$/);
    if (pathMatch && String(pathMatch[1]) === String(parsed.id)) {
      return parsed;
    }
    // During an active soft-navigation transition into /ad/[id] before pushState updates pathname
    if (!cleanPath.startsWith("/ad/") && Date.now() - Number(parsed.ts || 0) <= 3000) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
