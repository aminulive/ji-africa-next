"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ArrowRight, Star, Loader2 } from "lucide-react";
import { getAdPath } from "../lib/adUrl";
import { saveAdPreview } from "../lib/adPreviewCache";
import { recordRecentlyViewedAd } from "./RecentlyViewedStrip";

export interface FeaturedAdItem {
  id: number | string;
  slug?: string;
  title: string;
  price: number;
  image?: string | null;
  description?: string;
  shop_address?: string;
  category_id?: number | null;
  category_name?: string;
  subcategory?: string | null;
  brand?: string | null;
  condition?: string | null;
  seller_name?: string;
  seller_shop_name?: string;
  seller_verified?: boolean;
  ji_trust_enabled?: boolean;
  is_vip?: boolean;
  vip_type?: string | null;
  is_negotiable?: boolean;
  status?: string;
  featured_priority_rank?: number;
  featured_priority_label?: string;
}

interface FeaturedAdsStripProps {
  ads: FeaturedAdItem[];
  heading?: string;
  subtitle?: string;
}

const API_BASE = "https://ji-africa-backend.onrender.com";

function resolveFeaturedThumb(rawImg: string | null | undefined): string {
  const fallback = "https://placehold.co/300x240/f8fafc/94a3b8?text=Ad";
  if (!rawImg) return fallback;
  let first = "";
  try {
    const parsed = JSON.parse(rawImg) as unknown;
    first = Array.isArray(parsed) && typeof parsed[0] === "string" ? parsed[0] : rawImg;
  } catch {
    first = rawImg;
  }
  if (!first) return fallback;
  const full =
    first.startsWith("http") || first.startsWith("data:") ? first : `${API_BASE}${first}`;
  if (full.includes("res.cloudinary.com") && full.includes("/upload/") && !full.includes("/upload/w_")) {
    return full.replace("/upload/", "/upload/w_300,c_fill,q_auto,f_auto/");
  }
  return full;
}

export function getPriorityBadgeClasses(label: string, rank?: number): string {
  const low = String(label || "").toLowerCase();
  if (low.includes("flash") || low.includes("hot") || low.includes("urgent") || low.includes("promo")) {
    return "bg-rose-600 text-white";
  }
  if (low.includes("top") || low.includes("gold") || low.includes("best") || rank === 1) {
    return "bg-amber-400 text-gray-950";
  }
  if (low.includes("verified") || low.includes("trust") || low.includes("escrow")) {
    return "bg-emerald-600 text-white";
  }
  if (low.includes("spotlight") || low.includes("editor") || low.includes("vip")) {
    return "bg-violet-600 text-white";
  }
  return "bg-brand-orange text-white";
}

export default function FeaturedAdsStrip({
  ads,
  heading = "Featured Ads",
  subtitle = "Ji.Africa Featured Ads",
}: FeaturedAdsStripProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const visibleAds = (Array.isArray(ads) ? ads : []).filter(
    (ad) => ad && ad.status !== "Unavailable" && ad.status !== "unavailable"
  );

  if (visibleAds.length === 0) return null;

  const scrollStrip = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir === "right" ? step : -step, behavior: "smooth" });
  };

  return (
    <section className="mb-4 bg-gradient-to-br from-amber-50/55 via-white to-orange-50/35 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900 rounded-xl border border-amber-200/80 dark:border-amber-500/25 p-2.5 sm:p-3 shadow-2xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-gray-800 dark:text-neutral-100">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
            <span>{heading}</span>
          </span>
          {subtitle && (
            <span className="text-[10px] font-medium text-gray-400 dark:text-neutral-500 hidden sm:inline">
              {subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/featured"
            className="text-[11px] font-extrabold text-brand-orange hover:text-orange-700 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-50 dark:bg-brand-orange/15 border border-orange-200/80 dark:border-brand-orange/30 transition"
          >
            <span>View all</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={() => scrollStrip("left")}
            aria-label="Scroll featured ads left"
            className="w-6 h-6 rounded-full bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 hover:border-brand-orange hover:text-brand-orange text-gray-600 dark:text-neutral-300 flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollStrip("right")}
            aria-label="Scroll featured ads right"
            className="w-6 h-6 rounded-full bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 hover:border-brand-orange hover:text-brand-orange text-gray-600 dark:text-neutral-300 flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact strip calibrated so 7–8 ads fit across a single desktop line */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-1.5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {visibleAds.map((ad) => {
          const adHref = getAdPath(ad);
          const label = ad.featured_priority_label || "Featured";
          const badgeClass = getPriorityBadgeClasses(label, ad.featured_priority_rank);
          const isOpening = openingId === String(ad.id);

          const prefetchAd = () => {
            if (adHref && adHref !== "/") {
              router.prefetch(adHref);
            }
          };

          return (
            <Link
              key={`featured-${ad.id}`}
              href={adHref}
              prefetch={false}
              onMouseEnter={prefetchAd}
              onPointerDown={prefetchAd}
              onTouchStart={prefetchAd}
              onClick={(e) => {
                saveAdPreview(ad as unknown as Record<string, unknown>);
                recordRecentlyViewedAd(ad);
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  setOpeningId(String(ad.id));
                  setTimeout(() => setOpeningId(null), 5000);
                }
              }}
              className={`snap-start shrink-0 w-[96px] sm:w-[99px] group bg-white dark:bg-neutral-950 rounded-lg border overflow-hidden flex flex-col shadow-2xs transition-all duration-150 ${
                isOpening
                  ? "border-brand-orange ring-2 ring-brand-orange/30 opacity-90"
                  : "border-gray-200/90 dark:border-neutral-800 hover:border-brand-orange hover:shadow-md"
              }`}
            >
              <div className="relative w-full aspect-[5/4] overflow-hidden bg-gray-100 dark:bg-neutral-800">
                <img
                  src={resolveFeaturedThumb(ad.image)}
                  alt={ad.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span
                  className={`absolute top-1 left-1 max-w-[86px] truncate text-[8px] font-black uppercase tracking-tight px-1.5 py-0.5 rounded shadow-xs leading-none z-10 ${badgeClass}`}
                  title={label}
                >
                  {label}
                </span>
                {isOpening && (
                  <span className="absolute inset-0 bg-white/40 backdrop-blur-[1px] flex items-center justify-center z-20">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-orange" />
                  </span>
                )}
              </div>

              <div className="px-1.5 py-1.5 flex flex-col flex-1 min-w-0">
                <h3 className="text-[10px] font-bold text-gray-800 dark:text-neutral-200 group-hover:text-brand-orange line-clamp-1 leading-tight">
                  {ad.title}
                </h3>
                <p className="text-[11px] font-black text-brand-orange leading-tight mt-0.5 truncate">
                  ₦{Number(ad.price || 0).toLocaleString("en-NG")}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
