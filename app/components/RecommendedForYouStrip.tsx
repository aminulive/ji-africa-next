"use client";

import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import ProductCard from "./ProductCard";
import {
  clearUserSearchBehavior,
  getUserSearchBehavior,
  hasUserSearchBehavior,
  resolveUserLocation,
} from "../utils/activity";

const API_URL = "https://ji-africa-backend.onrender.com/api";

type RecommendedAd = Record<string, unknown> & { id: number | string };

export default function RecommendedForYouStrip() {
  const [ads, setAds] = useState<RecommendedAd[]>([]);
  const [matchedSignals, setMatchedSignals] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadRecommendations = async () => {
      const behavior = getUserSearchBehavior();
      const token =
        typeof window !== "undefined" ? localStorage.getItem("ji_token") : null;

      if (!hasUserSearchBehavior(behavior) && !token) {
        if (!cancelled) {
          setAds([]);
          setMatchedSignals([]);
          setVisible(false);
        }
        return;
      }

      const url = new URL(`${API_URL}/ads/recommended`);
      url.searchParams.set("limit", "8");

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
          const parsed = JSON.parse(viewedRaw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const ids = parsed
              .map((it: { id?: string | number }) => String(it?.id || ""))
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
        const data = await res.json();
        if (cancelled) return;
        const recAds = Array.isArray(data?.ads) ? data.ads : [];
        if (recAds.length > 0) {
          setAds(recAds);
          setMatchedSignals(
            Array.isArray(data?.matchedSignals) ? data.matchedSignals : []
          );
          setVisible(true);
        } else {
          setAds([]);
          setVisible(false);
        }
      } catch {}
    };

    void loadRecommendations();
    window.addEventListener("ji_behavior_updated", loadRecommendations);
    window.addEventListener("ji_location_updated", loadRecommendations);
    return () => {
      cancelled = true;
      window.removeEventListener("ji_behavior_updated", loadRecommendations);
      window.removeEventListener("ji_location_updated", loadRecommendations);
    };
  }, []);

  if (!visible || ads.length === 0) return null;

  const handleReset = () => {
    clearUserSearchBehavior();
    setAds([]);
    setMatchedSignals([]);
    setVisible(false);
  };

  return (
    <section className="mb-4 bg-gradient-to-br from-orange-50/70 via-white to-amber-50/40 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900 rounded-xl border border-orange-200/80 dark:border-orange-500/25 p-3 sm:p-3.5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-black text-gray-900 dark:text-neutral-100 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-brand-orange shrink-0" />
            <span>Recommended for You</span>
          </h2>
          {matchedSignals.length > 0 && (
            <p className="text-[10.5px] text-gray-500 dark:text-neutral-400 truncate mt-0.5">
              Based on your searches:{" "}
              <span className="font-bold text-gray-700 dark:text-neutral-200">
                {matchedSignals.join(" • ")}
              </span>
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="text-[11px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-orange-100/60 dark:hover:bg-neutral-800 transition shrink-0"
          title="Clear personalized recommendations"
        >
          <X className="w-3 h-3" /> Clear
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {ads.slice(0, 8).map((ad) => (
          <ProductCard key={`rec-${ad.id}`} ad={ad} />
        ))}
      </div>
    </section>
  );
}
