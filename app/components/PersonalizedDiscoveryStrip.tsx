"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  MapPin,
  Clock,
  X,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import ProductCard from "./ProductCard";
import { getAdPath } from "../lib/adUrl";
import { saveAdPreview } from "../lib/adPreviewCache";
import {
  clearUserSearchBehavior,
  getSavedUserLocation,
  getUserSearchBehavior,
  hasUserSearchBehavior,
  resolveUserLocation,
} from "../utils/activity";
import { API_URL } from "../lib/api";

const NEARBY_HIDDEN_STORAGE_KEY = "ji_hide_nearby";
const REC_HIDDEN_STORAGE_KEY = "ji_hide_recommended";

type DiscoveryAd = Record<string, unknown> & { id: number | string };

type RecentItem = Record<string, unknown> & {
  id: number | string;
  title: string;
  price: number | string;
  image?: string;
  location?: string;
};

type DiscoveryTab = "recommended" | "nearby" | "recent";

interface PersonalizedDiscoveryStripProps {
  showRecommended?: boolean;
  showNearby?: boolean;
  showRecent?: boolean;
  onChangeLocation?: () => void;
}

function optimizeTinyThumb(src: string | undefined): string {
  if (!src) return "https://placehold.co/120x120?text=Ad";
  if (
    src.includes("res.cloudinary.com") &&
    src.includes("/upload/") &&
    !src.includes("/upload/w_")
  ) {
    return src.replace("/upload/", "/upload/w_160,h_160,c_fill,q_auto,f_auto/");
  }
  return src;
}

export default function PersonalizedDiscoveryStrip({
  showRecommended = true,
  showNearby = true,
  showRecent = true,
  onChangeLocation,
}: PersonalizedDiscoveryStripProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DiscoveryTab>("recommended");

  const [recAds, setRecAds] = useState<DiscoveryAd[]>([]);
  const [matchedSignals, setMatchedSignals] = useState<string[]>([]);
  const [recHidden, setRecHidden] = useState(false);

  const [nearbyAds, setNearbyAds] = useState<DiscoveryAd[]>([]);
  const [displayLocation, setDisplayLocation] = useState("");
  const [includesNeighbors, setIncludesNeighbors] = useState(false);
  const [exactCount, setExactCount] = useState(0);
  const [nearbyHidden, setNearbyHidden] = useState(false);

  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);

  // Load Recently Viewed from localStorage
  useEffect(() => {
    if (!showRecent) return;
    const loadRecent = () => {
      try {
        const saved = JSON.parse(localStorage.getItem("ji_recently_viewed") || "[]");
        if (Array.isArray(saved)) {
          setRecentItems(saved.slice(0, 6));
        }
      } catch {
        setRecentItems([]);
      }
    };
    const timer = setTimeout(loadRecent, 0);
    return () => clearTimeout(timer);
  }, [showRecent]);

  // Load Nearby Deals
  useEffect(() => {
    if (!showNearby) return;
    let cancelled = false;

    const loadNearby = async (isLocationChangeEvent = false) => {
      try {
        if (isLocationChangeEvent && getSavedUserLocation()) {
          localStorage.removeItem(NEARBY_HIDDEN_STORAGE_KEY);
          if (!cancelled) setNearbyHidden(false);
        } else if (localStorage.getItem(NEARBY_HIDDEN_STORAGE_KEY) === "1") {
          if (!cancelled) {
            setNearbyHidden(true);
            setNearbyAds([]);
          }
          return;
        }
      } catch {}

      const resolved = await resolveUserLocation();
      if (cancelled) return;
      if (!resolved.label) {
        setNearbyAds([]);
        setDisplayLocation("");
        return;
      }
      try {
        const url = new URL(`${API_URL}/ads/nearby`);
        url.searchParams.set("location", resolved.label);
        url.searchParams.set("limit", "4");

        const res = await fetch(url.toString());
        if (!res.ok || cancelled) return;

        const data = (await res.json()) as {
          ads?: DiscoveryAd[];
          location?: string;
          exactCount?: number;
          includesNeighbors?: boolean;
        };
        if (cancelled) return;

        const list = (Array.isArray(data?.ads) ? data.ads : []).filter(
          (item) => Number(item?.price || 0) >= 500
        );
        setNearbyHidden(false);
        setNearbyAds(list);
        setDisplayLocation(data.location || resolved.label);
        setExactCount(Number(data.exactCount) || 0);
        setIncludesNeighbors(Boolean(data.includesNeighbors));
      } catch {}
    };

    const handleLocationUpdated = () => {
      void loadNearby(true);
    };
    const handleUserUpdated = () => {
      void loadNearby(false);
    };

    void loadNearby(false);
    window.addEventListener("ji_location_updated", handleLocationUpdated);
    window.addEventListener("ji_user_updated", handleUserUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener("ji_location_updated", handleLocationUpdated);
      window.removeEventListener("ji_user_updated", handleUserUpdated);
    };
  }, [showNearby]);

  // Load Personalized Recommendations
  useEffect(() => {
    if (!showRecommended) return;
    let cancelled = false;

    const loadRecommended = async (isBehaviorEvent = false) => {
      const behavior = getUserSearchBehavior();
      const hasBehavior = hasUserSearchBehavior(behavior);

      try {
        if (isBehaviorEvent && hasBehavior) {
          localStorage.removeItem(REC_HIDDEN_STORAGE_KEY);
          if (!cancelled) setRecHidden(false);
        } else if (localStorage.getItem(REC_HIDDEN_STORAGE_KEY) === "1") {
          if (!cancelled) {
            setRecHidden(true);
            setRecAds([]);
            setMatchedSignals([]);
          }
          return;
        }
      } catch {}

      const token =
        typeof window !== "undefined" ? localStorage.getItem("ji_token") : null;

      if (!hasBehavior && !token) {
        if (!cancelled) {
          setRecAds([]);
          setMatchedSignals([]);
        }
        return;
      }

      const url = new URL(`${API_URL}/ads/recommended`);
      url.searchParams.set("limit", "4");

      if (behavior.queries.length > 0) {
        url.searchParams.set(
          "queries",
          behavior.queries
            .slice(0, 6)
            .map((q) => q.term)
            .join(",")
        );
      }
      if (behavior.categories.length > 0) {
        url.searchParams.set(
          "categories",
          behavior.categories
            .slice(0, 5)
            .map((c) => String(c.id))
            .join(",")
        );
      }
      if (behavior.subcategories.length > 0) {
        url.searchParams.set(
          "subcategories",
          behavior.subcategories
            .slice(0, 5)
            .map((s) => s.term)
            .join(",")
        );
      }
      if (behavior.brands.length > 0) {
        url.searchParams.set(
          "brands",
          behavior.brands
            .slice(0, 5)
            .map((b) => b.term)
            .join(",")
        );
      }

      const resolvedLocation = behavior.location
        ? behavior.location
        : (await resolveUserLocation()).label;

      if (cancelled) return;
      if (resolvedLocation) {
        url.searchParams.set("location", resolvedLocation);
      }

      try {
        const viewedRaw = localStorage.getItem("ji_recently_viewed");
        if (viewedRaw) {
          const parsed = JSON.parse(viewedRaw) as Array<{ id?: string | number }>;
          if (Array.isArray(parsed) && parsed.length > 0) {
            const ids = parsed
              .map((it) => String(it?.id || ""))
              .filter(Boolean)
              .slice(0, 10);
            if (ids.length > 0) url.searchParams.set("exclude", ids.join(","));
          }
        }
      } catch {}

      try {
        const res = await fetch(url.toString(), {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          ads?: DiscoveryAd[];
          matchedSignals?: string[];
        };
        if (cancelled) return;
        setRecHidden(false);
        setRecAds(Array.isArray(data?.ads) ? data.ads : []);
        setMatchedSignals(
          Array.isArray(data?.matchedSignals) ? data.matchedSignals : []
        );
      } catch {}
    };

    const handleBehaviorUpdated = () => {
      void loadRecommended(true);
    };
    const handleLocationUpdated = () => {
      void loadRecommended(false);
    };

    void loadRecommended(false);
    window.addEventListener("ji_behavior_updated", handleBehaviorUpdated);
    window.addEventListener("ji_location_updated", handleLocationUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener("ji_behavior_updated", handleBehaviorUpdated);
      window.removeEventListener("ji_location_updated", handleLocationUpdated);
    };
  }, [showRecommended]);

  const hasRec = showRecommended && !recHidden && recAds.length > 0;
  const hasNearby =
    showNearby && !nearbyHidden && nearbyAds.length > 0 && Boolean(displayLocation);
  const hasRecent = showRecent && recentItems.length > 0;

  const availableTabs: Array<{ id: DiscoveryTab; label: string }> = [];
  if (hasRec) availableTabs.push({ id: "recommended", label: "For You" });
  if (hasNearby)
    availableTabs.push({
      id: "nearby",
      label: displayLocation ? `Near ${displayLocation}` : "Near You",
    });
  if (hasRecent) availableTabs.push({ id: "recent", label: "Recently Viewed" });

  if (availableTabs.length === 0) return null;

  const currentTab: DiscoveryTab = availableTabs.some((t) => t.id === activeTab)
    ? activeTab
    : availableTabs[0].id;

  const handleClearRecommended = () => {
    try {
      localStorage.setItem(REC_HIDDEN_STORAGE_KEY, "1");
    } catch {}
    clearUserSearchBehavior();
    setRecHidden(true);
    setRecAds([]);
    setMatchedSignals([]);
  };

  const handleHideNearby = () => {
    try {
      localStorage.setItem(NEARBY_HIDDEN_STORAGE_KEY, "1");
    } catch {}
    setNearbyHidden(true);
    setNearbyAds([]);
  };

  const handleClearRecent = () => {
    localStorage.removeItem("ji_recently_viewed");
    setRecentItems([]);
  };

  return (
    <section className="mb-4 bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 p-3 sm:p-3.5 shadow-2xs">
      {/* Compact Tab Bar + Context Action */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-gray-100 dark:border-neutral-800">
        <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {availableTabs.map((tab) => {
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                  active
                    ? tab.id === "nearby"
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60"
                      : "bg-orange-50 dark:bg-orange-950/50 text-brand-orange border border-orange-200 dark:border-orange-700/60"
                    : "text-gray-600 dark:text-neutral-300 hover:bg-gray-100 dark:hover:bg-neutral-800 border border-transparent"
                }`}
              >
                {tab.id === "recommended" && (
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                )}
                {tab.id === "nearby" && (
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                )}
                {tab.id === "recent" && (
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="max-w-[140px] truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Context Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {currentTab === "recommended" && (
            <button
              type="button"
              onClick={handleClearRecommended}
              className="text-[11px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              title="Clear personalized recommendations"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}

          {currentTab === "nearby" && (
            <>
              {onChangeLocation && (
                <button
                  type="button"
                  onClick={onChangeLocation}
                  className="text-[11px] font-bold text-gray-600 dark:text-neutral-300 hover:text-brand-orange inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 transition cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" /> Change
                </button>
              )}
              <Link
                href={`/?location=${encodeURIComponent(displayLocation)}`}
                className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 hover:text-brand-orange inline-flex items-center gap-0.5 transition"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <button
                type="button"
                onClick={handleHideNearby}
                className="text-[11px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                title="Hide Near You section"
                aria-label="Hide Near You section"
              >
                <X className="w-3 h-3" /> Hide
              </button>
            </>
          )}

          {currentTab === "recent" && (
            <button
              type="button"
              onClick={handleClearRecent}
              className="text-[11px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 transition cursor-pointer"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {currentTab === "recommended" && (
        <div>
          {matchedSignals.length > 0 && hasUserSearchBehavior(getUserSearchBehavior()) && (
            <p className="text-[10.5px] text-gray-500 dark:text-neutral-400 truncate mb-2">
              Based on your activity:{" "}
              <span className="font-bold text-gray-700 dark:text-neutral-200">
                {matchedSignals.join(" • ")}
              </span>
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {recAds
              .filter((ad) => Number(ad?.price || 0) >= 500)
              .slice(0, 4)
              .map((ad) => (
                <ProductCard key={`rec-${ad.id}`} ad={ad} />
              ))}
          </div>
        </div>
      )}

      {currentTab === "nearby" && (
        <div>
          {includesNeighbors && exactCount < 4 && (
            <p className="text-[10.5px] text-gray-500 dark:text-neutral-400 mb-2">
              Showing listings in {displayLocation} &amp; nearby states
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {nearbyAds.slice(0, 4).map((ad) => (
              <ProductCard key={`nearby-${ad.id}`} ad={ad} />
            ))}
          </div>
        </div>
      )}

      {currentTab === "recent" && (
        <div className="flex gap-2 sm:gap-2.5 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {recentItems.map((item) => {
            const href = getAdPath(item);
            const prefetch = () => {
              if (href && href !== "/") router.prefetch(href);
            };
            return (
              <Link
                key={item.id}
                href={href}
                prefetch={false}
                onMouseEnter={prefetch}
                onPointerDown={prefetch}
                onClick={() => saveAdPreview(item)}
                className="w-[158px] sm:w-48 shrink-0 rounded-lg border border-gray-200 dark:border-neutral-700 hover:border-brand-orange p-2 flex items-center gap-2 transition bg-gray-50/70 dark:bg-neutral-800/70 hover:bg-orange-50/30"
              >
                <img
                  src={optimizeTinyThumb(item.image)}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="w-11 h-11 rounded-md object-cover shrink-0 bg-gray-100"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-gray-900 dark:text-neutral-100 truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] font-black text-brand-orange">
                    ₦{Number(item.price || 0).toLocaleString("en-NG")}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
