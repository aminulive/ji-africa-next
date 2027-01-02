"use client";
import { getAdPath } from '../lib/adUrl';
import { saveAdPreview } from '../lib/adPreviewCache';
import { recordRecentlyViewedAd } from "./RecentlyViewedStrip";
import { getPriorityBadgeClasses } from "./FeaturedAdsStrip";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Heart, MapPin, BadgeCheck, ShieldCheck, Loader2, Truck, Globe, ExternalLink } from "lucide-react";
import Link from "next/link";

import { API_URL, API_BASE } from "../lib/api";
import { cleanAdDescription } from "../lib/textSanitize";

function optimizeCardImg(url: string, width = 500): string {
  if (!url) return url;
  if (url.includes("res.cloudinary.com") && url.includes("/upload/") && !url.includes("/upload/w_")) {
    return url.replace("/upload/", `/upload/w_${width},c_fill,q_auto,f_auto/`);
  }
  return url;
}

function buildCardImgSrcSet(url: string): string | undefined {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/") || url.includes("/upload/w_")) {
    return undefined;
  }
  return `${optimizeCardImg(url, 320)} 320w, ${optimizeCardImg(url, 500)} 500w`;
}

export default function ProductCard({ ad, priority = false }: { ad: any; priority?: boolean }) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [isOpening, setIsOpening] = useState(false);

  useEffect(() => {
    if (!isOpening) return;
    const timer = setTimeout(() => setIsOpening(false), 6000);
    return () => clearTimeout(timer);
  }, [isOpening]);

  useEffect(() => {
    const syncWishlist = () => {
      try {
        const list = JSON.parse(localStorage.getItem("ji_wishlist") || "[]").map(String);
        setIsSaved(list.includes(String(ad.id)));
      } catch {
        setIsSaved(false);
      }
    };

    syncWishlist();
    window.addEventListener("ji_wishlist_updated", syncWishlist);
    return () => window.removeEventListener("ji_wishlist_updated", syncWishlist);
  }, [ad.id]);

  let imageUrl = "https://placehold.co/400x300/f8fafc/94a3b8?text=Ad";
  try {
    const images = JSON.parse(ad.image);
    const first = Array.isArray(images) ? images[0] : ad.image;
    if (first) {
      imageUrl =
        first.startsWith("http") || first.startsWith("data:")
          ? first
          : `${API_BASE}${first}`;
    }
  } catch {
    if (typeof ad.image === "string" && ad.image.length > 0) {
      imageUrl =
        ad.image.startsWith("http") || ad.image.startsWith("data:")
          ? ad.image
          : `${API_BASE}${ad.image}`;
    }
  }

  if (ad.status === "Unavailable" || ad.status === "unavailable") return null;

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const user = localStorage.getItem("ji_user");
    const token = localStorage.getItem("ji_token");
    if (!user) {
      const current =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/";
      router.push(`/login?redirect=${encodeURIComponent(current)}`);
      return;
    }

    try {
      const current: string[] = JSON.parse(localStorage.getItem("ji_wishlist") || "[]").map(String);
      const strId = String(ad.id);
      const idx = current.indexOf(strId);

      if (idx > -1) {
        current.splice(idx, 1);
      } else {
        current.push(strId);
      }

      localStorage.setItem("ji_wishlist", JSON.stringify(current));
      setIsSaved(idx === -1);
      window.dispatchEvent(new Event("ji_wishlist_updated"));

      if (token) {
        fetch(`${API_URL}/users/wishlist/toggle`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ ad_id: Number(ad.id) }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (Array.isArray(data?.wishlistIds)) {
              localStorage.setItem("ji_wishlist", JSON.stringify(data.wishlistIds));
              window.dispatchEvent(new Event("ji_wishlist_updated"));
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      console.error("Wishlist update failed", err);
    }
  };

  const adHref = getAdPath(ad);

  const extraLocations: Array<{ label?: string }> = Array.isArray(ad.extra_locations)
    ? ad.extra_locations
    : Array.isArray(ad.attributes?.extra_locations)
    ? ad.attributes.extra_locations
    : [];
  const hasNationwideDelivery = Boolean(
    ad.nationwide_delivery ||
      ad.attributes?.nationwide_delivery ||
      /nationwide/i.test(String(ad.delivery_option || ""))
  );
  const fulfillmentType = String(ad.fulfillment_type || ad.attributes?.fulfillment_type || "local");
  const isDropshipIntl = fulfillmentType === "dropship_international";
  const isAffiliateDeal = fulfillmentType === "affiliate_external";
  const affiliatePartner = String(ad.affiliate_partner || ad.attributes?.affiliate_partner || "Partner");

  const handleIntentPrefetch = () => {
    if (adHref && adHref !== "/") {
      router.prefetch(adHref);
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    saveAdPreview(ad);
    recordRecentlyViewedAd(ad);
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      setIsOpening(true);
    }
  };

  return (
    <div
      className={`bg-white rounded-lg overflow-hidden border transition-all duration-200 flex flex-col group relative ${
        isOpening
          ? "border-brand-orange ring-2 ring-brand-orange/30 opacity-90"
          : "border-gray-200 hover:shadow-lg hover:border-brand-orange"
      }`}
    >
      <button
        type="button"
        onClick={handleToggleWishlist}
        aria-label={isSaved ? "Remove from Saved Ads" : "Save Ad"}
        className="absolute top-2 right-2 p-2 bg-white/85 backdrop-blur rounded-full shadow-sm hover:text-brand-orange transition z-10 cursor-pointer"
        title={isSaved ? "Remove from Saved Ads" : "Save Ad"}
      >
        <Heart
          className={`w-4 h-4 transition ${
            isSaved ? "fill-brand-orange text-brand-orange" : "text-gray-600"
          }`}
        />
      </button>

      <Link
        href={adHref}
        prefetch={false}
        onMouseEnter={handleIntentPrefetch}
        onPointerDown={handleIntentPrefetch}
        onFocus={handleIntentPrefetch}
        onClick={handleCardClick}
        className="flex flex-col h-full cursor-pointer"
      >
        <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
          <img
            src={optimizeCardImg(imageUrl)}
            srcSet={buildCardImgSrcSet(imageUrl)}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            alt={ad.title}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
          {isOpening && (
            <span className="absolute inset-0 bg-white/35 backdrop-blur-[1px] flex items-center justify-center z-20">
              <Loader2 className="w-5 h-5 animate-spin text-brand-orange" />
            </span>
          )}
          {ad.featured_priority_label ? (
            <span
              className={`absolute top-1.5 left-1.5 font-black text-[9px] uppercase px-1.5 py-0.5 rounded shadow-sm z-10 ${getPriorityBadgeClasses(
                ad.featured_priority_label,
                ad.featured_priority_rank
              )}`}
            >
              {ad.featured_priority_label}
            </span>
          ) : (
            ad.is_vip && (
              <span className="absolute top-1.5 left-1.5 bg-amber-400 text-gray-950 font-black text-[9px] uppercase px-1.5 py-0.5 rounded shadow-sm z-10">
                {ad.vip_type}
              </span>
            )
          )}
          {ad.ji_trust_enabled && !isAffiliateDeal && (
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 bg-emerald-950/85 backdrop-blur-xs text-emerald-200 border border-emerald-400/40 text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-sm z-10">
              <ShieldCheck className="w-2.5 h-2.5 text-emerald-300" /> JI Trust
            </span>
          )}
          {isDropshipIntl && (
            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 bg-indigo-950/85 backdrop-blur-xs text-indigo-100 border border-indigo-400/40 text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-sm z-10">
              <Globe className="w-2.5 h-2.5 text-indigo-300" /> JI Global
            </span>
          )}
          {isAffiliateDeal && (
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 bg-sky-950/85 backdrop-blur-xs text-sky-100 border border-sky-400/40 text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-sm z-10">
              <ExternalLink className="w-2.5 h-2.5 text-sky-300" /> {affiliatePartner}
            </span>
          )}
        </div>
        <div className="p-2 flex flex-col flex-1">
          <h3 className="font-semibold text-gray-800 text-[11.5px] line-clamp-2 leading-snug mb-0.5">
            {ad.title}
            {ad.seller_verified && (
              <BadgeCheck className="inline-block w-3 h-3 text-blue-500 ml-1 align-text-bottom" />
            )}
          </h3>
          <p className="font-black text-brand-orange text-[13px] mt-auto">
            ₦{Number(ad.price).toLocaleString("en-NG")}
          </p>
          <p className="text-[10px] text-gray-500 line-clamp-1 mt-0.5 leading-tight">
            {cleanAdDescription(ad.description)}
          </p>
          <div className="mt-1.5 pt-1.5 border-t border-gray-100 flex items-center justify-between gap-1 text-[10px] text-gray-500 font-medium">
            <span
              className="flex items-center gap-0.5 truncate min-w-0"
              title={
                extraLocations.length > 0
                  ? [
                      ad.shop_address || "Nigeria",
                      ...extraLocations.map((l) => l.label).filter(Boolean),
                    ].join(" • ")
                  : ad.shop_address || "Nigeria"
              }
            >
              <MapPin className="w-2.5 h-2.5 shrink-0 text-gray-400" />
              <span className="truncate">{ad.shop_address || "Nigeria"}</span>
              {extraLocations.length > 0 && (
                <span className="shrink-0 ml-0.5 text-[8.5px] font-black text-brand-orange bg-orange-50 border border-orange-200/80 px-1 py-0.5 rounded leading-none">
                  +{extraLocations.length}
                </span>
              )}
            </span>
            {isDropshipIntl ? (
              <span
                className="shrink-0 inline-flex items-center gap-0.5 text-[8.5px] font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-full leading-none"
                title="Ships from Abroad • Est. 7–14 Days"
              >
                <Globe className="w-2.5 h-2.5 shrink-0" />
                7–14d
              </span>
            ) : isAffiliateDeal ? (
              <span
                className="shrink-0 inline-flex items-center gap-0.5 text-[8.5px] font-extrabold text-sky-700 bg-sky-50 border border-sky-200/80 px-1.5 py-0.5 rounded-full leading-none"
              >
                Partner
              </span>
            ) : ad.is_near_you ? (
              <span className="shrink-0 text-[9px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded-full leading-none">
                Near you
              </span>
            ) : (
              hasNationwideDelivery && (
                <span
                  className="shrink-0 inline-flex items-center gap-0.5 text-[8.5px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 rounded-full leading-none"
                  title="Nationwide Delivery Available"
                >
                  <Truck className="w-2.5 h-2.5 shrink-0" />
                  Nationwide
                </span>
              )
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
