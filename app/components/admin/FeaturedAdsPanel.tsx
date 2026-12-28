"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Check,
  Clock,
  ExternalLink,
  Eye,
  Handshake,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { getAdPath } from "../../lib/adUrl";
import { getPriorityBadgeClasses } from "../FeaturedAdsStrip";

interface FeaturedRow {
  id: number;
  title: string;
  slug?: string;
  price: number;
  image?: string | null;
  status?: string;
  views_count?: number;
  shop_address?: string;
  category_name?: string;
  seller_name?: string;
  seller_shop_name?: string;
  seller_verified?: boolean;
  featured_priority_rank: number;
  featured_priority_label: string;
  featured_expires_at?: string | null;
}

interface CollabRequestRow {
  id: number;
  ad_id: number;
  user_id: number;
  collab_type: string;
  note?: string | null;
  status: "pending" | "approved" | "declined";
  created_at: string;
  ad_title: string;
  ad_slug?: string;
  ad_price: number;
  ad_image?: string | null;
  seller_name?: string;
  seller_shop_name?: string;
  seller_phone?: string;
  seller_verified?: boolean;
}

interface PoolAdRow {
  id: number;
  title: string;
  slug?: string;
  price: number;
  image?: string | null;
  status?: string;
  views_count?: number;
  shop_address?: string;
  category_name?: string;
  seller_name?: string;
  seller_shop_name?: string;
  seller_verified?: boolean;
}

interface FeaturedAdsPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  notify: (msg: string) => void;
  onCountChange?: (count: number) => void;
}

const PRESET_PRIORITY_LABELS = [
  "Top Pick",
  "Hot Deal",
  "Flash Sale",
  "Spotlight",
  "Best Value",
  "Editor's Pick",
  "Verified Deal",
  "Featured",
];

const API_BASE = "https://ji-africa-backend.onrender.com";

function resolveThumb(rawImg: string | null | undefined): string {
  const fallback = "https://placehold.co/120x90/f8fafc/94a3b8?text=Ad";
  if (!rawImg) return fallback;
  let first = "";
  try {
    const parsed = JSON.parse(rawImg) as unknown;
    first = Array.isArray(parsed) && typeof parsed[0] === "string" ? parsed[0] : rawImg;
  } catch {
    first = rawImg;
  }
  if (!first) return fallback;
  return first.startsWith("http") || first.startsWith("data:") ? first : `${API_BASE}${first}`;
}

export default function FeaturedAdsPanel({
  apiUrl,
  getAuthHeaders,
  notify,
  onCountChange,
}: FeaturedAdsPanelProps) {
  const [featured, setFeatured] = useState<FeaturedRow[]>([]);
  const [pool, setPool] = useState<PoolAdRow[]>([]);
  const [collabRequests, setCollabRequests] = useState<CollabRequestRow[]>([]);
  const [collabDrafts, setCollabDrafts] = useState<
    Record<number, { label: string; days: string }>
  >({});
  const [reviewingCollabId, setReviewingCollabId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchingPool, setSearchingPool] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);

  const hasLoadedOnceRef = useRef(false);
  const lastReportedCountRef = useRef<number | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const getAuthHeadersRef = useRef(getAuthHeaders);
  const notifyRef = useRef(notify);
  const onCountChangeRef = useRef(onCountChange);

  useEffect(() => {
    getAuthHeadersRef.current = getAuthHeaders;
    notifyRef.current = notify;
    onCountChangeRef.current = onCountChange;
  }, [getAuthHeaders, notify, onCountChange]);

  // Per-row local draft edits for featured priority rank & label
  const [drafts, setDrafts] = useState<
    Record<number, { priority_rank: string; priority_label: string }>
  >({});

  // Default priority label & rank when adding from the pool
  const [defaultLabel, setDefaultLabel] = useState("Top Pick");
  const [poolLabels, setPoolLabels] = useState<Record<number, string>>({});

  const syncDraftsFromList = (list: FeaturedRow[]) => {
    const next: Record<number, { priority_rank: string; priority_label: string }> = {};
    for (const item of list) {
      next[item.id] = {
        priority_rank: String(item.featured_priority_rank ?? 1),
        priority_label: item.featured_priority_label || "Featured",
      };
    }
    setDrafts(next);
  };

  const fetchData = useCallback(
    async (queryText: string, silent = false) => {
      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      const showInitialSpinner = !silent && !hasLoadedOnceRef.current;
      if (showInitialSpinner) setLoading(true);
      else setSearchingPool(true);

      try {
        const url = new URL(`${apiUrl}/admin/featured-ads`);
        if (queryText.trim()) url.searchParams.set("search", queryText.trim());
        url.searchParams.set("limit", "60");
        const [res, collabRes] = await Promise.all([
          fetch(url.toString(), {
            headers: getAuthHeadersRef.current(),
            signal: controller.signal,
          }),
          fetch(`${apiUrl}/admin/featured-collab`, {
            headers: getAuthHeadersRef.current(),
            signal: controller.signal,
          }).catch(() => null),
        ]);
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          notifyRef.current(errData.error || "Could not load featured ads");
          return;
        }
        const data = (await res.json()) as {
          featured?: FeaturedRow[];
          pool?: PoolAdRow[];
          totalFeatured?: number;
        };
        if (controller.signal.aborted) return;

        const featList = Array.isArray(data.featured) ? data.featured : [];
        const poolList = Array.isArray(data.pool) ? data.pool : [];
        hasLoadedOnceRef.current = true;
        setFeatured(featList);
        setPool(poolList);
        syncDraftsFromList(featList);

        if (collabRes?.ok) {
          const cData = (await collabRes.json()) as { requests?: CollabRequestRow[] };
          if (!controller.signal.aborted && Array.isArray(cData.requests)) {
            setCollabRequests(cData.requests);
          }
        }

        if (lastReportedCountRef.current !== featList.length) {
          lastReportedCountRef.current = featList.length;
          onCountChangeRef.current?.(featList.length);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          notifyRef.current("Network error loading featured ads");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setSearchingPool(false);
        }
      }
    },
    [apiUrl]
  );

  useEffect(() => {
    const delayMs = hasLoadedOnceRef.current ? 280 : 0;
    const t = setTimeout(() => {
      void fetchData(search, hasLoadedOnceRef.current);
    }, delayMs);
    return () => clearTimeout(t);
  }, [search, fetchData]);

  useEffect(() => {
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, []);

  const handleAddFeatured = async (ad: PoolAdRow) => {
    setBusyId(ad.id);
    const chosenLabel = (poolLabels[ad.id] || defaultLabel || "Featured").trim();
    const nextRank =
      featured.length > 0
        ? Math.max(...featured.map((f) => Number(f.featured_priority_rank || 0))) + 1
        : 1;

    try {
      const res = await fetch(`${apiUrl}/admin/featured-ads`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          ad_id: ad.id,
          priority_rank: nextRank,
          priority_label: chosenLabel,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        notify(data.message || `Featured "${ad.title}"`);
        await fetchData(search, true);
      } else {
        notify(data.error || "Could not add featured ad");
      }
    } catch {
      notify("Network error adding featured ad");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRow = async (adId: number) => {
    const draft = drafts[adId];
    if (!draft) return;
    setBusyId(adId);
    try {
      const res = await fetch(`${apiUrl}/admin/featured-ads/${adId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          priority_rank: Number(draft.priority_rank) || 1,
          priority_label: draft.priority_label.trim() || "Featured",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        notify(data.message || "Priority saved");
        await fetchData(search, true);
      } else {
        notify(data.error || "Could not update priority");
      }
    } catch {
      notify("Network error saving priority");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFeatured = async (ad: FeaturedRow) => {
    setBusyId(ad.id);
    try {
      const res = await fetch(`${apiUrl}/admin/featured-ads/${ad.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        notify(data.message || `Removed "${ad.title}" from Featured Ads`);
        await fetchData(search, true);
      } else {
        notify(data.error || "Could not remove featured ad");
      }
    } catch {
      notify("Network error removing featured ad");
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= featured.length || reordering) return;
    const reordered = [...featured];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const payload = reordered.map((item, idx) => ({
      ad_id: item.id,
      priority_rank: idx + 1,
    }));

    setReordering(true);
    setFeatured(
      reordered.map((item, idx) => ({
        ...item,
        featured_priority_rank: idx + 1,
      }))
    );

    try {
      const res = await fetch(`${apiUrl}/admin/featured-ads/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ items: payload }),
      });
      if (res.ok) {
        notify("Featured ads priority order updated");
        await fetchData(search, true);
      } else {
        notify("Could not save new order");
        await fetchData(search, true);
      }
    } catch {
      notify("Network error saving order");
      await fetchData(search, true);
    } finally {
      setReordering(false);
    }
  };

  const handleReviewCollab = async (reqRow: CollabRequestRow, action: "approve" | "decline") => {
    setReviewingCollabId(reqRow.id);
    const draft = collabDrafts[reqRow.id] || { label: "Partner Deal", days: "14" };
    try {
      const res = await fetch(`${apiUrl}/admin/featured-collab/${reqRow.id}/review`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          action,
          priority_label: draft.label || "Partner Deal",
          duration_days: Number(draft.days || 0),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        notify(data.message || (action === "approve" ? "Approved & featured!" : "Declined"));
        await fetchData(search, true);
      } else {
        notify(data.error || "Could not review collaboration request");
      }
    } catch {
      notify("Network error reviewing collaboration request");
    } finally {
      setReviewingCollabId(null);
    }
  };

  const pendingCollabs = collabRequests.filter((r) => r.status === "pending");

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-50 via-white to-orange-50/70 p-5 rounded-2xl border border-amber-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            Featured Ads &amp; Priority Labels (Super Admin)
          </h2>
          <p className="text-xs text-gray-600 mt-0.5">
            Curate the compact homepage Featured Ads carousel (7–8 ads visible per row) and assign each item a priority rank &amp; custom priority badge label.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchData(search, true)}
            className="px-3 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${searchingPool ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/featured"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition"
          >
            <span>View /featured</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Incoming Seller Collaboration Requests (Zero-Payment Editorial Queue) */}
      {pendingCollabs.length > 0 && (
        <div className="bg-white rounded-2xl border border-orange-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-orange-100 bg-orange-50/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-black text-gray-900 text-sm flex items-center gap-1.5">
                <Handshake className="w-4 h-4 text-brand-orange" />
                Incoming Seller Collaboration Requests ({pendingCollabs.length})
              </h3>
              <p className="text-[11px] text-gray-600">
                Free merchant partnerships requesting Homepage Featured placement. Approve with one click or coordinate directly via WhatsApp.
              </p>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {pendingCollabs.map((reqRow) => {
              const draft = collabDrafts[reqRow.id] || { label: "Partner Deal", days: "14" };
              const cleanPhone = String(reqRow.seller_phone || "").replace(/[^0-9]/g, "");
              const waPhone = cleanPhone.startsWith("0")
                ? `234${cleanPhone.slice(1)}`
                : cleanPhone;

              return (
                <div
                  key={`collab-${reqRow.id}`}
                  className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-orange-50/20 transition"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <img
                      src={resolveThumb(reqRow.ad_image)}
                      alt={reqRow.ad_title}
                      className="w-16 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={getAdPath({ id: reqRow.ad_id, slug: reqRow.ad_slug, title: reqRow.ad_title })}
                          target="_blank"
                          className="text-xs sm:text-sm font-black text-gray-900 hover:text-brand-orange truncate"
                        >
                          {reqRow.ad_title}
                        </Link>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-orange-100 text-brand-orange">
                          {reqRow.collab_type}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500 mt-0.5">
                        <span className="font-black text-brand-orange">
                          ₦{Number(reqRow.ad_price || 0).toLocaleString("en-NG")}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {reqRow.seller_shop_name || reqRow.seller_name}
                          {reqRow.seller_verified && <BadgeCheck className="w-3 h-3 text-blue-500" />}
                        </span>
                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                              `Hi ${reqRow.seller_shop_name || reqRow.seller_name}, regarding your Featured Collaboration request on ji.africa for "${reqRow.ad_title}".`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-0.5"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </a>
                        )}
                      </div>
                      {reqRow.note && (
                        <p className="text-[11px] text-gray-700 mt-1 bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-100">
                          &ldquo;{reqRow.note}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      type="text"
                      maxLength={40}
                      list="ji-featured-label-presets"
                      value={draft.label}
                      onChange={(e) =>
                        setCollabDrafts((prev) => ({
                          ...prev,
                          [reqRow.id]: { ...draft, label: e.target.value },
                        }))
                      }
                      aria-label="Badge label"
                      className="w-28 px-2 py-1.5 text-[11px] font-bold border border-gray-200 rounded-lg outline-none focus:border-brand-orange"
                    />
                    <select
                      value={draft.days}
                      onChange={(e) =>
                        setCollabDrafts((prev) => ({
                          ...prev,
                          [reqRow.id]: { ...draft, days: e.target.value },
                        }))
                      }
                      aria-label="Feature duration"
                      className="px-2 py-1.5 text-[11px] font-bold border border-gray-200 rounded-lg outline-none focus:border-brand-orange bg-white"
                    >
                      <option value="7">7 Days</option>
                      <option value="14">14 Days</option>
                      <option value="30">30 Days</option>
                      <option value="0">Indefinite</option>
                    </select>
                    <button
                      type="button"
                      disabled={reviewingCollabId === reqRow.id}
                      onClick={() => void handleReviewCollab(reqRow, "approve")}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1 transition disabled:opacity-50 cursor-pointer"
                    >
                      {reviewingCollabId === reqRow.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={reviewingCollabId === reqRow.id}
                      onClick={() => void handleReviewCollab(reqRow, "decline")}
                      className="p-1.5 rounded-lg bg-gray-100 hover:bg-red-100 text-gray-600 hover:text-red-700 transition disabled:opacity-50 cursor-pointer"
                      title="Decline request"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Featured Ads Queue */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-gray-900 text-sm">
              Active Featured Ads ({featured.length})
            </h3>
            <p className="text-[11px] text-gray-500">
              Displayed left-to-right on the homepage &amp; on /featured sorted by Priority # (lowest number shows first).
            </p>
          </div>
          {reordering && (
            <span className="text-xs font-bold text-brand-orange inline-flex items-center gap-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving order...
            </span>
          )}
        </div>

        {loading ? (
          <div className="p-10 flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
          </div>
        ) : featured.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <Star className="w-8 h-8 text-amber-300 mx-auto" />
            <p className="text-sm font-bold text-gray-700">No featured ads selected yet</p>
            <p className="text-xs text-gray-500">
              Pick listings from the Marketplace Ad Pool below to display them in the homepage Featured Ads strip.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {featured.map((ad, idx) => {
              const draft = drafts[ad.id] || {
                priority_rank: String(ad.featured_priority_rank),
                priority_label: ad.featured_priority_label,
              };
              const badgeClass = getPriorityBadgeClasses(
                draft.priority_label,
                Number(draft.priority_rank) || idx + 1
              );
              const isInactive =
                ad.status &&
                ["sold", "unavailable", "out of stock", "flagged", "rejected", "pending"].includes(
                  ad.status.toLowerCase()
                );

              return (
                <div
                  key={`feat-row-${ad.id}`}
                  className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3 hover:bg-orange-50/20 transition"
                >
                  {/* Rank arrows + Thumbnail + Title */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0 || reordering}
                        onClick={() => void handleMove(idx, -1)}
                        title="Move higher priority"
                        className="p-1 rounded bg-gray-100 hover:bg-orange-100 text-gray-700 hover:text-brand-orange disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === featured.length - 1 || reordering}
                        onClick={() => void handleMove(idx, 1)}
                        title="Move lower priority"
                        className="p-1 rounded bg-gray-100 hover:bg-orange-100 text-gray-700 hover:text-brand-orange disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                      <img
                        src={resolveThumb(ad.image)}
                        alt={ad.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-0.5 left-0.5 max-w-[60px] truncate text-[8px] font-black uppercase px-1 py-0.5 rounded ${badgeClass}`}
                      >
                        {draft.priority_label || "Featured"}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded">
                          #{idx + 1}
                        </span>
                        <Link
                          href={getAdPath(ad)}
                          target="_blank"
                          className="text-xs sm:text-sm font-black text-gray-900 hover:text-brand-orange truncate"
                        >
                          {ad.title}
                        </Link>
                        {isInactive && (
                          <span className="text-[10px] font-black bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                            Hidden ({ad.status})
                          </span>
                        )}
                        {ad.featured_expires_at && (
                          <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            Until {new Date(ad.featured_expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500 mt-0.5">
                        <span className="font-black text-brand-orange">
                          ₦{Number(ad.price || 0).toLocaleString("en-NG")}
                        </span>
                        {ad.category_name && <span>{ad.category_name}</span>}
                        <span className="inline-flex items-center gap-1">
                          {ad.seller_shop_name || ad.seller_name}
                          {ad.seller_verified && <BadgeCheck className="w-3 h-3 text-blue-500" />}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Eye className="w-3 h-3" /> {Number(ad.views_count || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Priority Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="w-20">
                      <label className="block text-[9px] font-bold uppercase text-gray-400 mb-0.5">
                        Priority #
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        value={draft.priority_rank}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [ad.id]: { ...draft, priority_rank: e.target.value },
                          }))
                        }
                        className="w-full px-2 py-1.5 text-xs font-bold border border-gray-200 rounded-lg outline-none focus:border-brand-orange"
                      />
                    </div>

                    <div className="w-44">
                      <label className="block text-[9px] font-bold uppercase text-gray-400 mb-0.5">
                        Priority Label
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        list="ji-featured-label-presets"
                        value={draft.priority_label}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [ad.id]: { ...draft, priority_label: e.target.value },
                          }))
                        }
                        placeholder="e.g. Top Pick, Hot Deal"
                        className="w-full px-2.5 py-1.5 text-xs font-bold border border-gray-200 rounded-lg outline-none focus:border-brand-orange"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 pt-3.5">
                      <button
                        type="button"
                        disabled={busyId === ad.id}
                        onClick={() => void handleSaveRow(ad.id)}
                        className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-brand-orange text-white text-xs font-bold inline-flex items-center gap-1 transition disabled:opacity-50 cursor-pointer"
                      >
                        {busyId === ad.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        Save
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ad.id}
                        onClick={() => void handleRemoveFeatured(ad)}
                        title="Remove from Featured Ads"
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 transition disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Shared HTML datalist of preset priority labels */}
      <datalist id="ji-featured-label-presets">
        {PRESET_PRIORITY_LABELS.map((lbl) => (
          <option key={lbl} value={lbl} />
        ))}
      </datalist>

      {/* Marketplace Ad Pool Picker */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h3 className="font-black text-gray-900 text-sm">
              Add Listings From Site Pool
            </h3>
            <p className="text-[11px] text-gray-500">
              Search active approved ads by title, seller, category, brand, or ID, pick a priority label, and add them to Featured Ads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, seller, category, #ID..."
                className="pl-8 pr-3 py-2 w-64 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-orange"
              />
            </div>
          </div>
        </div>

        {/* Quick Default Priority Label Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-100">
          <span className="text-[10px] font-black uppercase text-gray-400 mr-1">
            Default Label:
          </span>
          {PRESET_PRIORITY_LABELS.map((lbl) => {
            const active = defaultLabel === lbl;
            return (
              <button
                key={`preset-${lbl}`}
                type="button"
                onClick={() => setDefaultLabel(lbl)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition cursor-pointer ${
                  active
                    ? "bg-brand-orange text-white border-brand-orange shadow-2xs"
                    : "bg-gray-50 hover:bg-orange-50 text-gray-700 border-gray-200"
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>

        {pool.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-6">
            {searchingPool
              ? "Searching ads..."
              : search.trim()
              ? `No unfeatured active ads matched "${search}".`
              : "All active listings are currently featured!"}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
            {pool.map((ad) => {
              const rowLabel = poolLabels[ad.id] ?? defaultLabel;
              return (
                <div
                  key={`pool-${ad.id}`}
                  className="p-2.5 rounded-xl border border-gray-200 hover:border-brand-orange/70 bg-gray-50/40 flex items-center gap-2.5 transition"
                >
                  <img
                    src={resolveThumb(ad.image)}
                    alt={ad.title}
                    className="w-14 h-11 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-gray-900 truncate" title={ad.title}>
                      {ad.title}
                    </p>
                    <p className="text-[11px] font-black text-brand-orange">
                      ₦{Number(ad.price || 0).toLocaleString("en-NG")}
                    </p>
                    <p className="text-[10px] text-gray-500 truncate">
                      #{ad.id} • {ad.category_name || "Listing"} • {ad.seller_shop_name || ad.seller_name}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <input
                      type="text"
                      maxLength={40}
                      list="ji-featured-label-presets"
                      value={rowLabel}
                      onChange={(e) =>
                        setPoolLabels((prev) => ({ ...prev, [ad.id]: e.target.value }))
                      }
                      aria-label={`Priority label for ${ad.title}`}
                      className="w-24 px-2 py-1 text-[10px] font-bold bg-white border border-gray-200 rounded-md outline-none focus:border-brand-orange"
                    />
                    <button
                      type="button"
                      disabled={busyId === ad.id}
                      onClick={() => void handleAddFeatured(ad)}
                      className="px-2.5 py-1 rounded-lg bg-brand-orange hover:bg-orange-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition disabled:opacity-50 cursor-pointer"
                    >
                      {busyId === ad.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Plus className="w-3 h-3" />
                      )}
                      Feature
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
