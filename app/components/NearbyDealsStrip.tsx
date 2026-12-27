"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, ArrowRight, SlidersHorizontal } from "lucide-react";
import ProductCard from "./ProductCard";
import { resolveUserLocation } from "../utils/activity";

const API_URL = "https://ji-africa-backend.onrender.com/api";

type NearbyAd = Record<string, unknown> & { id: number | string };

interface NearbyDealsStripProps {
  onChangeLocation?: () => void;
}

export default function NearbyDealsStrip({
  onChangeLocation,
}: NearbyDealsStripProps) {
  const [ads, setAds] = useState<NearbyAd[]>([]);
  const [displayLocation, setDisplayLocation] = useState("");
  const [includesNeighbors, setIncludesNeighbors] = useState(false);
  const [exactCount, setExactCount] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadNearbyDeals = async () => {
      const resolved = await resolveUserLocation();
      if (cancelled) return;

      if (!resolved.label) {
        setAds([]);
        setDisplayLocation("");
        setIncludesNeighbors(false);
        setExactCount(0);
        setVisible(false);
        return;
      }

      try {
        const url = new URL(`${API_URL}/ads/nearby`);
        url.searchParams.set("location", resolved.label);
        url.searchParams.set("limit", "4");

        const res = await fetch(url.toString());
        if (!res.ok || cancelled) return;

        const data = (await res.json()) as {
          ads?: NearbyAd[];
          location?: string;
          exactCount?: number;
          includesNeighbors?: boolean;
        };

        if (cancelled) return;

        const nearbyAds = Array.isArray(data?.ads) ? data.ads : [];
        if (nearbyAds.length > 0) {
          setAds(nearbyAds);
          setDisplayLocation(data.location || resolved.label);
          setExactCount(Number(data.exactCount) || 0);
          setIncludesNeighbors(Boolean(data.includesNeighbors));
          setVisible(true);
        } else {
          setAds([]);
          setVisible(false);
        }
      } catch {}
    };

    void loadNearbyDeals();
    window.addEventListener("ji_location_updated", loadNearbyDeals);
    window.addEventListener("ji_user_updated", loadNearbyDeals);
    return () => {
      cancelled = true;
      window.removeEventListener("ji_location_updated", loadNearbyDeals);
      window.removeEventListener("ji_user_updated", loadNearbyDeals);
    };
  }, []);

  if (!visible || ads.length === 0 || !displayLocation) return null;

  return (
    <section className="mb-4 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900 rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 p-3 sm:p-3.5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-black text-gray-900 dark:text-neutral-100 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">Deals Near You in {displayLocation}</span>
          </h2>
          {includesNeighbors && exactCount < 4 && (
            <p className="text-[10px] text-gray-500 dark:text-neutral-400 mt-0.5">
              Showing local listings &amp; nearby states
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onChangeLocation && (
            <button
              type="button"
              onClick={onChangeLocation}
              className="text-[11px] font-bold text-gray-600 dark:text-neutral-300 hover:text-brand-orange inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/80 dark:bg-neutral-800 border border-gray-200/80 dark:border-neutral-700 hover:border-brand-orange transition cursor-pointer"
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
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {ads.slice(0, 4).map((ad) => (
          <ProductCard key={`nearby-${ad.id}`} ad={ad} />
        ))}
      </div>
    </section>
  );
}
