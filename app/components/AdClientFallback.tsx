"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw } from "lucide-react";
import AdDetailsClient from "./AdDetailsClient";

const API_URL = "https://ji-africa-backend.onrender.com/api";

type AdRecord = Record<string, unknown> & { id: number | string; category_id?: number };

export default function AdClientFallback({ id }: { id: string }) {
  const [ad, setAd] = useState<AdRecord | null>(null);
  const [similarAds, setSimilarAds] = useState<AdRecord[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "not_found" | "error">("loading");

  const loadLiveAd = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch(`${API_URL}/ads/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      if (res.status === 404 || res.status === 400) {
        setStatus("not_found");
        return;
      }
      if (!res.ok) {
        setStatus("error");
        return;
      }
      const data = (await res.json()) as { ad?: AdRecord } & Partial<AdRecord>;
      const resolved = data?.ad || (data?.id ? (data as AdRecord) : null);
      if (!resolved) {
        setStatus("not_found");
        return;
      }
      setAd(resolved);
      setStatus("ready");

      // Load similar ads non-blockingly in the background
      if (resolved.category_id) {
        fetch(`${API_URL}/ads?page=1&limit=12&category=${resolved.category_id}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((simData: { ads?: AdRecord[] } | null) => {
            if (Array.isArray(simData?.ads)) {
              setSimilarAds(
                simData.ads
                  .filter((item) => String(item.id) !== String(resolved.id))
                  .slice(0, 4)
              );
            }
          })
          .catch(() => {});
      }
    } catch {
      setStatus("error");
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadLiveAd();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadLiveAd]);

  if (status === "ready" && ad) {
    return <AdDetailsClient ad={ad} similarAds={similarAds} />;
  }

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
        <p className="text-xs font-semibold">Loading listing details...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 px-4 text-center">
      <p className="text-gray-700 dark:text-neutral-200 font-bold text-sm">
        {status === "not_found"
          ? "This listing is no longer available or has been removed."
          : "Could not reach the listing server right now."}
      </p>
      <div className="flex items-center gap-2.5">
        {status === "error" && (
          <button
            type="button"
            onClick={() => void loadLiveAd()}
            className="px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
        )}
        <Link
          href="/"
          className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold"
        >
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}
