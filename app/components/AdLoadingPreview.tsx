"use client";

import { useSyncExternalStore } from "react";
import { BadgeCheck, Loader2, MapPin, ShieldCheck } from "lucide-react";
import { readAdPreview, type AdPreviewSnapshot } from "../lib/adPreviewCache";
import { getPriorityBadgeClasses } from "./FeaturedAdsStrip";

let cachedPathname: string | null = null;
let cachedRawStorage: string | null = null;
let cachedSnapshot: AdPreviewSnapshot | null = null;

function subscribeNoop(): () => void {
  return () => {};
}

function getServerSnapshot(): AdPreviewSnapshot | null {
  return null;
}

function getClientSnapshot(): AdPreviewSnapshot | null {
  if (typeof window === "undefined") return null;
  const pathname = window.location.pathname || null;
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem("ji_ad_preview_v1");
  } catch {
    raw = null;
  }
  if (pathname === cachedPathname && raw === cachedRawStorage) {
    return cachedSnapshot;
  }
  cachedPathname = pathname;
  cachedRawStorage = raw;
  cachedSnapshot = readAdPreview(pathname);
  return cachedSnapshot;
}

function optimizePreviewHero(url: string): string {
  if (!url) return "";
  if (url.includes("res.cloudinary.com") && url.includes("/upload/") && !url.includes("/upload/w_")) {
    return url.replace("/upload/", "/upload/w_1000,c_limit,q_auto:good,f_auto/");
  }
  return url;
}

export default function AdLoadingPreview() {
  const preview = useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    getServerSnapshot
  );

  if (preview) {
    return (
      <div className="max-w-5xl mx-auto pb-16">
        <div className="flex items-center justify-between gap-2 text-xs text-gray-500 mb-3">
          <div className="flex items-center gap-1.5 truncate">
            <span>Home</span>
            {preview.category_name && (
              <>
                <span>/</span>
                <span>{preview.category_name}</span>
              </>
            )}
            <span>/</span>
            <span className="font-bold text-gray-900 dark:text-neutral-100 truncate">
              {preview.title}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-orange shrink-0">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading details...
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left: Real hero photo + title + description preview */}
          <div className="flex-1 space-y-4 min-w-0 w-full">
            <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 overflow-hidden shadow-xs">
              <div className="relative bg-gray-950 aspect-[4/3] flex items-center justify-center">
                {preview.image ? (
                  <img
                    src={optimizePreviewHero(preview.image)}
                    alt={preview.title}
                    fetchPriority="high"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-200 dark:bg-neutral-800 animate-pulse" />
                )}
                {preview.featured_priority_label && (
                  <span
                    className={`absolute top-3 left-3 font-black text-[10px] uppercase px-2.5 py-1 rounded shadow ${getPriorityBadgeClasses(
                      preview.featured_priority_label
                    )}`}
                  >
                    {preview.featured_priority_label}
                  </span>
                )}
                {!preview.featured_priority_label && preview.is_vip && (
                  <span className="absolute top-3 left-3 bg-amber-400 text-gray-950 font-black text-[10px] uppercase px-2.5 py-1 rounded shadow">
                    {preview.vip_type || "TOP"}
                  </span>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 p-5 space-y-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-neutral-100 leading-tight">
                {preview.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                  {preview.shop_address || "Nigeria"}
                </span>
                {preview.condition && (
                  <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-neutral-800 font-semibold">
                    {preview.condition}
                  </span>
                )}
                {preview.ji_trust_enabled && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                    <ShieldCheck className="w-3 h-3" /> JI Trust Protected
                  </span>
                )}
              </div>
              {preview.description && (
                <p className="text-sm text-gray-600 dark:text-neutral-300 leading-relaxed pt-2 border-t border-gray-100 dark:border-neutral-800">
                  {preview.description}
                </p>
              )}
            </div>
          </div>

          {/* Right: Real price & seller header + shimmering CTA slots */}
          <div className="w-full lg:w-80 xl:w-96 shrink-0 space-y-4">
            <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <p className="text-2xl sm:text-3xl font-black text-brand-orange">
                ₦{Number(preview.price || 0).toLocaleString("en-NG")}
              </p>
              {preview.is_negotiable && (
                <span className="inline-block text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Negotiable
                </span>
              )}
              <div className="space-y-2 pt-2 animate-pulse">
                <div className="h-11 w-full bg-orange-100 dark:bg-neutral-800 rounded-xl" />
                <div className="h-11 w-full bg-emerald-100 dark:bg-neutral-800 rounded-xl" />
              </div>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-orange-100 text-brand-orange font-black text-sm flex items-center justify-center shrink-0">
                  {(preview.seller_shop_name || preview.seller_name || "S").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-gray-900 dark:text-neutral-100 truncate flex items-center gap-1">
                    <span>{preview.seller_shop_name || preview.seller_name || "Verified Seller"}</span>
                    {preview.seller_verified && <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />}
                  </p>
                  <p className="text-[11px] text-gray-400">Loading seller contact &amp; reviews...</p>
                </div>
              </div>
              <div className="h-9 w-full bg-gray-100 dark:bg-neutral-800 rounded-xl animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <div className="flex items-center justify-center gap-2 py-3 mb-2 text-brand-orange">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-xs font-extrabold text-gray-600 dark:text-neutral-300">
          Loading listing...
        </span>
      </div>

      <div className="animate-pulse">
        <div className="h-4 w-56 bg-gray-200 dark:bg-neutral-800 rounded mb-4" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="aspect-[4/3] w-full bg-gray-200 dark:bg-neutral-800 rounded-2xl" />
            <div className="flex gap-2">
              <div className="w-16 h-16 bg-gray-200 dark:bg-neutral-800 rounded-lg" />
              <div className="w-16 h-16 bg-gray-200 dark:bg-neutral-800 rounded-lg" />
              <div className="w-16 h-16 bg-gray-200 dark:bg-neutral-800 rounded-lg" />
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="h-6 w-3/4 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="h-4 w-1/2 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="space-y-2 pt-2">
                <div className="h-3 w-full bg-gray-200 dark:bg-neutral-800 rounded" />
                <div className="h-3 w-5/6 bg-gray-200 dark:bg-neutral-800 rounded" />
                <div className="h-3 w-2/3 bg-gray-200 dark:bg-neutral-800 rounded" />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="h-8 w-40 bg-orange-100 dark:bg-neutral-800 rounded" />
              <div className="h-4 w-24 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="h-10 w-full bg-gray-200 dark:bg-neutral-800 rounded-xl" />
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-neutral-800 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-32 bg-gray-200 dark:bg-neutral-800 rounded" />
                  <div className="h-3 w-24 bg-gray-200 dark:bg-neutral-800 rounded" />
                </div>
              </div>
              <div className="h-11 w-full bg-orange-100 dark:bg-neutral-800 rounded-xl" />
              <div className="h-11 w-full bg-emerald-100 dark:bg-neutral-800 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
