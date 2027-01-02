"use client";
import { API_BASE, API_URL } from "@/app/lib/api";
import { cleanAdDescription } from "@/app/lib/textSanitize";

import { getAdPath } from "../../lib/adUrl";
import { saveAdPreview } from "../../lib/adPreviewCache";
import {
  formatSellerPresence,
  formatAvgResponseTime,
  type SellerEngagementMetrics,
} from "../../lib/sellerPresence";
import { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  BadgeCheck,
  MapPin,
  Star,
  Share2,
  MessageCircle,
  Phone,
  Package,
  LayoutGrid,
  List,
  Heart,
  Loader2,
  CheckCircle2,
  Calendar,
  Search,
  Globe,
  ShieldCheck,
  Camera,
  Pencil,
  Check,
  X,
  ZoomIn,
  ZoomOut,
  Move,
  SlidersHorizontal,
  Settings,
  Clock,
  Eye,
} from "lucide-react";


interface ShopProfileUser {
  id: number | string;
  full_name?: string;
  username?: string | null;
  shop_name?: string | null;
  phone?: string | null;
  has_contact?: boolean;
  shop_address?: string | null;
  shop_description?: string | null;
  is_verified?: boolean;
  ji_trust_enrolled?: boolean;
  profile_image?: string | null;
  shop_image?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
  whatsapp_link?: string | null;
  created_at?: string | null;
  last_active_at?: string | null;
}

interface ShopAdRecord {
  id: number | string;
  slug?: string;
  user_id?: number | string;
  seller_id?: number | string;
  title: string;
  price?: number | string;
  description?: string | null;
  brand?: string | null;
  condition?: string | null;
  image?: string | null;
  status?: string | null;
  shop_address?: string | null;
  seller_name?: string;
  seller_shop_name?: string;
  seller_phone?: string;
  seller_shop_description?: string;
  seller_verified?: boolean;
  seller_image?: string | null;
  seller_shop_image?: string | null;
  ji_trust_enabled?: boolean;
}

interface ShopReviewRecord {
  id?: number | string;
  reviewer_id?: number | string;
  reviewer_name?: string;
  reviewer_avatar?: string | null;
  rating?: number;
  comment?: string;
  seller_reply?: string | null;
  created_at?: string;
}

interface CurrentSessionUser {
  id?: number | string;
  userId?: number | string;
  full_name?: string;
  profile_image?: string | null;
  [key: string]: unknown;
}

function formatPhoneNG(phone: string) {
  if (!phone) return "";
  const cleaned = phone.toString().trim();
  if (cleaned.startsWith("0")) return "+234" + cleaned.substring(1);
  if (!cleaned.startsWith("+")) return "+" + cleaned;
  return cleaned;
}

function resolveImage(path: string | null | undefined, width?: number) {
  if (!path) return "";
  const full =
    path.startsWith("http") || path.startsWith("data:") || path.startsWith("blob:")
      ? path
      : `${API_BASE}${path}`;
  if (
    width &&
    full.includes("res.cloudinary.com") &&
    full.includes("/upload/") &&
    !full.includes("/upload/w_")
  ) {
    return full.replace("/upload/", `/upload/w_${width},c_limit,q_auto:good,f_auto/`);
  }
  return full;
}

function getAdPrimaryImage(ad: ShopAdRecord) {
  if (!ad?.image) {
    return `https://placehold.co/400x300/f8fafc/94a3b8?text=${encodeURIComponent(
      (ad?.title || "Ad").substring(0, 15)
    )}`;
  }
  try {
    const parsed = JSON.parse(ad.image);
    const first = Array.isArray(parsed) ? parsed[0] : ad.image;
    if (first) return resolveImage(first, 500);
  } catch {
    if (typeof ad.image === "string") return resolveImage(ad.image, 500);
  }
  return "https://placehold.co/400x300/f8fafc/94a3b8?text=Ad";
}

function ensureUrl(url: string) {
  if (!url) return "";
  return url.startsWith("http://") || url.startsWith("https://") ? url : `https://${url}`;
}

export interface InitialShopPayload {
  user?: ShopProfileUser | null;
  ads?: ShopAdRecord[];
  reviews?: ShopReviewRecord[];
  sellerMetrics?: SellerEngagementMetrics | null;
}

interface ShopClientProps {
  initialShopData?: InitialShopPayload | null;
  initialIdentifier?: string;
}

function ShopContent({ initialShopData, initialIdentifier }: ShopClientProps) {
  const params = useParams();
  const router = useRouter();
  const sellerIdentifier = decodeURIComponent(String(params?.id || initialIdentifier || ""));
  const hasMatchingInitial = Boolean(
    initialShopData?.user &&
      (!initialIdentifier || initialIdentifier === sellerIdentifier)
  );

  const [loading, setLoading] = useState(!hasMatchingInitial);
  const [shopUser, setShopUser] = useState<ShopProfileUser | null>(
    hasMatchingInitial ? initialShopData?.user || null : null
  );
  const [ads, setAds] = useState<ShopAdRecord[]>(
    hasMatchingInitial && Array.isArray(initialShopData?.ads) ? initialShopData.ads : []
  );
  const [reviews, setReviews] = useState<ShopReviewRecord[]>(
    hasMatchingInitial && Array.isArray(initialShopData?.reviews) ? initialShopData.reviews : []
  );
  const [sellerMetrics, setSellerMetrics] = useState<SellerEngagementMetrics | null>(
    hasMatchingInitial ? initialShopData?.sellerMetrics || null : null
  );
  const hydratedIdRef = useRef<string | null>(hasMatchingInitial ? sellerIdentifier : null);
  const [currentUser, setCurrentUser] = useState<CurrentSessionUser | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  // Storefront browsing state
  const [activeTab, setActiveTab] = useState<"products" | "reviews">("products");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [shopSearch, setShopSearch] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");

  // Reviews state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [replyingReviewId, setReplyingReviewId] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [savingReply, setSavingReply] = useState(false);

  // Owner inline editing: Shop description
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState("");
  const [savingDesc, setSavingDesc] = useState(false);

  // Owner inline editing: Banner & Profile Logo cropper modal
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const cropImgRef = useRef<HTMLImageElement | null>(null);
  const cropFrameRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropTarget, setCropTarget] = useState<"profile" | "banner">("banner");
  const [rawCropUrl, setRawCropUrl] = useState("");
  const [imgNatural, setImgNatural] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const notify = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const storedUser = localStorage.getItem("ji_user");
        if (storedUser) setCurrentUser(JSON.parse(storedUser));
      } catch {}
      try {
        const saved = JSON.parse(localStorage.getItem("ji_wishlist") || "[]").map(String);
        setWishlistIds(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!sellerIdentifier) return;
    if (hydratedIdRef.current === sellerIdentifier) {
      hydratedIdRef.current = null;
      // Silently refresh live online presence & chat response speed after SSR hydration
      let cancelledLive = false;
      fetch(`${API_URL}/users/${encodeURIComponent(sellerIdentifier)}/metrics`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelledLive && data?.sellerMetrics) {
            setSellerMetrics(data.sellerMetrics);
          }
        })
        .catch(() => {});
      return () => {
        cancelledLive = true;
      };
    }
    let cancelled = false;
    setLoading(true);

    async function fetchShop() {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("ji_token") : null;
        const res = await fetch(`${API_URL}/users/${encodeURIComponent(sellerIdentifier)}/shop`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setShopUser(data.user);
            setAds(data.ads || []);
            setReviews(data.reviews || []);
            setSellerMetrics(data.sellerMetrics || null);
            setLoading(false);
          }
          return;
        }

        const allRes = await fetch(`${API_URL}/ads?page=1&limit=100`);
        if (allRes.ok) {
          const allData = await allRes.json();
          const shopAds = ((allData.ads || []) as ShopAdRecord[]).filter(
            (a) =>
              String(a.user_id) === sellerIdentifier ||
              String(a.seller_id) === sellerIdentifier
          );
          const sampleAd = shopAds[0];
          if (!cancelled && shopAds.length > 0 && sampleAd) {
            setShopUser({
              id: sellerIdentifier,
              full_name: sampleAd.seller_name || "Seller Shop",
              shop_name: sampleAd.seller_shop_name || "",
              phone: sampleAd.seller_phone || "",
              shop_address: sampleAd.shop_address || "Nigeria",
              shop_description: sampleAd.seller_shop_description || "",
              is_verified: sampleAd.seller_verified || false,
              ji_trust_enrolled: Boolean(sampleAd.ji_trust_enabled),
              profile_image: sampleAd.seller_image || null,
              shop_image: sampleAd.seller_shop_image || null,
            });
            setAds(shopAds);
          }
        }
      } catch (err) {
        console.error("Error loading shop data", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchShop();
    return () => {
      cancelled = true;
    };
  }, [sellerIdentifier]);

  useEffect(() => {
    const canonicalHandle = String(shopUser?.username || "").trim();
    if (
      typeof window === "undefined" ||
      !canonicalHandle ||
      !/^[a-zA-Z0-9._-]+$/.test(canonicalHandle)
    ) {
      return;
    }
    const targetPath = `/shop/${encodeURIComponent(canonicalHandle)}`;
    if (decodeURIComponent(window.location.pathname) !== `/shop/${canonicalHandle}`) {
      const suffix = `${window.location.search || ""}${window.location.hash || ""}`;
      window.history.replaceState(window.history.state, "", `${targetPath}${suffix}`);
    }
  }, [shopUser?.username]);

  // Hydrate seller contact details for authenticated viewers when SSR returned redacted guest payload
  useEffect(() => {
    if (!currentUser || !shopUser || !sellerIdentifier) return;
    if (shopUser.phone || shopUser.whatsapp_link || shopUser.has_contact === false) return;
    const token = typeof window !== "undefined" ? localStorage.getItem("ji_token") : null;
    if (!token) return;
    let cancelled = false;
    fetch(`${API_URL}/users/${encodeURIComponent(sellerIdentifier)}/shop`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) {
          setShopUser((prev) =>
            prev
              ? {
                  ...prev,
                  phone: data.user.phone ?? prev.phone,
                  whatsapp_link: data.user.whatsapp_link ?? prev.whatsapp_link,
                }
              : prev
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser, shopUser?.id, shopUser?.phone, shopUser?.whatsapp_link, shopUser?.has_contact, sellerIdentifier]);

  const isOwner = Boolean(
    currentUser &&
      shopUser?.id &&
      Number(currentUser.id || currentUser.userId || 0) > 0 &&
      Number(currentUser.id || currentUser.userId) === Number(shopUser.id)
  );

  const syncUpdatedUserLocally = (updatedUser: Partial<ShopProfileUser> | null | undefined) => {
    if (!updatedUser) return;
    setShopUser((prev) => (prev ? { ...prev, ...updatedUser } : (updatedUser as ShopProfileUser)));
    try {
      const storedRaw = localStorage.getItem("ji_user");
      const stored: CurrentSessionUser = storedRaw ? JSON.parse(storedRaw) : {};
      const merged: CurrentSessionUser = { ...stored, ...updatedUser };
      localStorage.setItem("ji_user", JSON.stringify(merged));
      setCurrentUser(merged);
      window.dispatchEvent(new Event("ji_user_updated"));
    } catch {}
  };

  // --- Owner inline image crop & direct upload ---
  const closeCropModal = () => {
    setCropModalOpen(false);
    if (rawCropUrl) {
      URL.revokeObjectURL(rawCropUrl);
      setRawCropUrl("");
    }
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setImgNatural({ w: 0, h: 0 });
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleSelectShopImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "profile" | "banner"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      notify("Image is too large (max 10 MB).", "error");
      e.target.value = "";
      return;
    }
    if (rawCropUrl) URL.revokeObjectURL(rawCropUrl);
    setCropTarget(target);
    setRawCropUrl(URL.createObjectURL(file));
    setImgNatural({ w: 0, h: 0 });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setCropModalOpen(true);
    e.target.value = "";
  };

  const clampOffset = (nextX: number, nextY: number, currentZoom: number) => {
    const el = cropFrameRef.current;
    if (!el || !imgNatural.w || !imgNatural.h) return { x: nextX, y: nextY };
    const fw = el.clientWidth || (cropTarget === "profile" ? 260 : 520);
    const fh = el.clientHeight || (cropTarget === "profile" ? 260 : 140);
    // Cover-fit scale so image always fills crop frame cleanly
    const coverScale = Math.max(fw / imgNatural.w, fh / imgNatural.h);
    const drawnW = imgNatural.w * coverScale * currentZoom;
    const drawnH = imgNatural.h * coverScale * currentZoom;
    const maxX = Math.max(0, (drawnW - fw) / 2);
    const maxY = Math.max(0, (drawnH - fh) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY)),
    };
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, zoom));
  };

  const handleCropPointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleSaveCroppedMedia = async () => {
    const img = cropImgRef.current;
    const el = cropFrameRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight || !el) return;

    const token = localStorage.getItem("ji_token");
    if (!token) {
      notify("Please log in again to update your shop.", "error");
      return;
    }

    const fw = el.clientWidth || (cropTarget === "profile" ? 260 : 520);
    const fh = el.clientHeight || (cropTarget === "profile" ? 260 : 148);
    const outW = cropTarget === "profile" ? 500 : 1400;
    const outH = cropTarget === "profile" ? 500 : 400;

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const coverScale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight);
    const totalScale = coverScale * zoom;
    const drawnW = img.naturalWidth * totalScale;
    const drawnH = img.naturalHeight * totalScale;
    const clamped = clampOffset(offset.x, offset.y, zoom);

    const imgLeft = (fw - drawnW) / 2 + clamped.x;
    const imgTop = (fh - drawnH) / 2 + clamped.y;

    const ratioX = outW / fw;
    const ratioY = outH / fh;

    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, imgLeft * ratioX, imgTop * ratioY, drawnW * ratioX, drawnH * ratioY);

    setUploadingMedia(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
      );
      if (!blob) throw new Error("Could not process image.");

      const fd = new FormData();
      if (cropTarget === "profile") {
        fd.append("profile_image", blob, "shop-logo.jpg");
      } else {
        fd.append("shop_image", blob, "shop-banner.jpg");
      }

      const res = await fetch(`${API_URL}/users/profile`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Upload failed");
      }

      syncUpdatedUserLocally(data.user);
      closeCropModal();
      notify(
        cropTarget === "profile" ? "Shop logo updated!" : "Shop banner updated!",
        "success"
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not update image";
      notify(message, "error");
    } finally {
      setUploadingMedia(false);
    }
  };

  // --- Owner inline shop description save ---
  const handleStartEditDesc = () => {
    setDescDraft(String(shopUser?.shop_description || ""));
    setEditingDesc(true);
  };

  const handleSaveDescription = async () => {
    const token = localStorage.getItem("ji_token");
    if (!token) {
      notify("Please log in again to save changes.", "error");
      return;
    }
    setSavingDesc(true);
    try {
      const fd = new FormData();
      fd.append("shop_description", descDraft.trim().slice(0, 400));
      const res = await fetch(`${API_URL}/users/profile`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not save description");
      }
      syncUpdatedUserLocally(data.user || { shop_description: descDraft.trim().slice(0, 400) });
      setEditingDesc(false);
      notify("Shop description updated!", "success");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Server error saving description";
      notify(message, "error");
    } finally {
      setSavingDesc(false);
    }
  };

  // --- Wishlist, Share, Reviews ---
  const handleToggleWishlist = async (adId: number | string) => {
    const idStr = String(adId);
    const token = localStorage.getItem("ji_token");

    const exists = wishlistIds.includes(idStr);
    const nextIds = exists
      ? wishlistIds.filter((id) => id !== idStr)
      : [...wishlistIds, idStr];

    setWishlistIds(nextIds);
    localStorage.setItem("ji_wishlist", JSON.stringify(nextIds));
    window.dispatchEvent(new Event("ji_wishlist_updated"));
    notify(exists ? "Removed from saved ads" : "Saved to wishlist!");

    if (token) {
      fetch(`${API_URL}/users/wishlist/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ad_id: Number(adId) }),
      }).catch(() => {});
    }
  };

  const handleShareShop = async (displayName: string) => {
    const canonicalSlug = String(shopUser?.username || shopUser?.id || sellerIdentifier || "").trim();
    const shareUrl =
      typeof window !== "undefined"
        ? canonicalSlug
          ? `${window.location.origin}/shop/${encodeURIComponent(canonicalSlug)}`
          : window.location.href
        : `https://www.ji.africa/shop/${encodeURIComponent(canonicalSlug)}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${displayName} on ji.africa`,
          text: `Check out ${displayName} on ji.africa!`,
          url: shareUrl,
        });
        return;
      } catch {}
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      notify("Shop link copied to clipboard!");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !comment.trim() || !shopUser?.id) return;

    const token = localStorage.getItem("ji_token");
    setSubmittingReview(true);

    try {
      const res = await fetch(`${API_URL}/users/${shopUser.id}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });

      const data = await res.json();
      if (res.ok) {
        if (data.flagged) {
          setComment("");
          setRating(5);
          notify(data.message || "Review submitted for moderator approval.");
        } else if (data.review) {
          const enriched = {
            ...data.review,
            reviewer_name: currentUser.full_name,
            reviewer_avatar: currentUser.profile_image,
          };
          setReviews((prev) => {
            const filtered = prev.filter(
              (item) => Number(item.reviewer_id) !== Number(currentUser.id)
            );
            return [enriched, ...filtered];
          });
          setComment("");
          setRating(5);
          notify(data.message || "Shop review submitted!");
        }
      } else {
        notify(data.error || "Could not submit review", "error");
      }
    } catch {
      notify("Server error submitting review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePostSellerReply = async (reviewId: number) => {
    if (!replyDraft.trim()) return;
    setSavingReply(true);
    try {
      const token = localStorage.getItem("ji_token");
      const res = await fetch(`${API_URL}/users/reviews/${reviewId}/reply`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reply: replyDraft.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setReviews((prev) =>
          prev.map((r) =>
            Number(r.id) === Number(reviewId) ? { ...r, seller_reply: replyDraft.trim() } : r
          )
        );
        setReplyingReviewId(null);
        setReplyDraft("");
        notify("Reply published!");
      } else {
        notify(data.error || "Could not post reply", "error");
      }
    } catch {
      notify("Server error posting reply", "error");
    } finally {
      setSavingReply(false);
    }
  };

  const visibleAds = useMemo(() => {
    const filtered = ads.filter((a) => {
      const normalizedStatus = String(a.status || "").trim().toLowerCase();
      if (["unavailable", "out of stock", "sold", "paused", "deleted", "rejected"].includes(normalizedStatus)) {
        return false;
      }
      if (!shopSearch.trim()) return true;
      const q = shopSearch.toLowerCase();
      return (
        String(a.title || "").toLowerCase().includes(q) ||
        String(a.description || "").toLowerCase().includes(q) ||
        String(a.brand || "").toLowerCase().includes(q)
      );
    });

    if (sortBy === "price_asc") {
      return [...filtered].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === "price_desc") {
      return [...filtered].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return filtered;
  }, [ads, shopSearch, sortBy]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-8 space-y-5">
        <div className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden animate-pulse">
          <div className="h-36 sm:h-44 bg-gray-200 dark:bg-neutral-800" />
          <div className="p-5 flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-neutral-800 -mt-14 border-4 border-white dark:border-neutral-900" />
            <div className="space-y-2 flex-1">
              <div className="h-5 w-48 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="h-3 w-72 bg-gray-100 dark:bg-neutral-800/70 rounded" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-56 rounded-xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!shopUser) {
    return (
      <div className="max-w-md mx-auto text-center py-20 space-y-3">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 text-brand-orange flex items-center justify-center">
          <Package className="w-7 h-7" />
        </div>
        <h1 className="text-lg font-black text-gray-900 dark:text-neutral-100">Shop not found</h1>
        <p className="text-xs text-gray-500">
          This storefront may have changed its username or is no longer active.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-orange text-white rounded-xl text-xs font-bold hover:bg-orange-700 transition"
        >
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const profileImg = resolveImage(shopUser.profile_image, 320);
  const shopImg = resolveImage(shopUser.shop_image, 1200);
  const displayName = shopUser.shop_name || shopUser.full_name || "Seller Shop";
  const hasJiTrust = Boolean(shopUser.ji_trust_enrolled || ads.some((a) => a.ji_trust_enabled));

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
      : null;

  const memberYear = shopUser.created_at
    ? new Date(shopUser.created_at).getFullYear()
    : 2026;

  const formattedPhone = currentUser ? formatPhoneNG(shopUser.phone || "") : "";
  const whatsappHref = currentUser
    ? shopUser.whatsapp_link
      ? ensureUrl(shopUser.whatsapp_link)
      : formattedPhone
      ? `https://wa.me/${formattedPhone.replace("+", "")}`
      : ""
    : "";
  const hasShopContact = Boolean(
    shopUser.has_contact || shopUser.phone || shopUser.whatsapp_link
  );

  const redirectShopGuestToLogin = () => {
    const canonicalSlug = String(shopUser.username || shopUser.id || sellerIdentifier || "").trim();
    const targetPath = `/shop/${encodeURIComponent(canonicalSlug)}`;
    try {
      localStorage.setItem("ji_redirect_after_login", targetPath);
    } catch {}
    router.push(`/login?redirect=${encodeURIComponent(targetPath)}`);
  };

  const socialLinks = [
    shopUser.instagram ? { label: "Instagram", href: ensureUrl(shopUser.instagram) } : null,
    shopUser.facebook ? { label: "Facebook", href: ensureUrl(shopUser.facebook) } : null,
    shopUser.twitter ? { label: "X / Twitter", href: ensureUrl(shopUser.twitter) } : null,
    shopUser.tiktok ? { label: "TikTok", href: ensureUrl(shopUser.tiktok) } : null,
    shopUser.youtube ? { label: "YouTube", href: ensureUrl(shopUser.youtube) } : null,
  ].filter(Boolean) as { label: string; href: string }[];

  const presence = formatSellerPresence(
    sellerMetrics?.lastActiveAt || shopUser.last_active_at
  );
  const isSellerOnline = Boolean(sellerMetrics?.isOnline || presence.isOnline);
  const presenceLabel = isSellerOnline ? "Online now" : presence.label;
  const replySpeedLabel =
    sellerMetrics?.responseTimeLabel ||
    formatAvgResponseTime(sellerMetrics?.avgResponseMinutes) ||
    null;

  return (
    <div className="max-w-5xl mx-auto pb-14">
      {/* Hidden owner file pickers */}
      {isOwner && (
        <>
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleSelectShopImage(e, "banner")}
          />
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleSelectShopImage(e, "profile")}
          />
        </>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold text-white ${
            toast.type === "error" ? "bg-red-600" : "bg-gray-900"
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 ${toast.type === "error" ? "text-white" : "text-brand-orange"}`}
          />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Compact Breadcrumbs */}
      <div className="text-[11px] text-gray-500 dark:text-neutral-400 font-semibold mb-3 flex items-center gap-1.5">
        <Link href="/" className="hover:text-brand-orange transition">
          Home
        </Link>
        <ChevronRight className="w-3 h-3" />
        <span>Stores</span>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-800 dark:text-neutral-200 truncate">{displayName}</span>
      </div>

      {/* ================================================================= */}
      {/* UNIFIED FRAMED STOREFRONT HERO CARD (Clean & Proportioned)        */}
      {/* ================================================================= */}
      <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200/90 dark:border-neutral-800 shadow-xs overflow-hidden mb-5">
        {/* Framed Banner Strip */}
        <div className="relative h-32 sm:h-40 md:h-44 w-full bg-gray-100 dark:bg-neutral-800 overflow-hidden group">
          {shopImg ? (
            <img
              src={shopImg}
              alt={`${displayName} storefront banner`}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-slate-900 via-gray-800 to-brand-orange/90 relative">
              <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-brand-orange/25 blur-2xl" />
              <div className="absolute left-1/4 -bottom-16 w-48 h-48 rounded-full bg-amber-400/15 blur-2xl" />
            </div>
          )}

          {/* Subtle bottom gradient for clean visual transition */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent" />

          {/* Owner-only Banner Edit Icon */}
          {isOwner && (
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              title="Change shop banner"
              className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-gray-950/70 hover:bg-gray-950/90 text-white backdrop-blur-md border border-white/20 text-[11px] font-bold shadow-md transition cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit banner</span>
            </button>
          )}
        </div>

        {/* Storefront Identity & Actions Row */}
        <div className="px-4 sm:px-6 pb-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-9 sm:-mt-11 relative z-10">
            {/* Avatar + Name Block */}
            <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white dark:bg-neutral-900 border-4 border-white dark:border-neutral-900 shadow-md overflow-hidden flex items-center justify-center text-brand-orange">
                  {profileImg ? (
                    <img
                      src={profileImg}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-black">{(displayName || "S")[0]}</span>
                  )}
                </div>

                {/* Owner-only Profile/Shop Logo Edit Icon */}
                {isOwner ? (
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    title="Change shop logo"
                    className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-gray-900 hover:bg-brand-orange text-white border-2 border-white dark:border-neutral-900 shadow-md flex items-center justify-center transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span
                    title={presenceLabel}
                    className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-white dark:border-neutral-900 shadow-xs ${
                      isSellerOnline ? "bg-emerald-500" : "bg-gray-300 dark:bg-neutral-600"
                    }`}
                  />
                )}
              </div>

              <div className="min-w-0 pt-11 sm:pt-[52px]">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h1 className="text-lg sm:text-2xl font-black text-gray-900 dark:text-neutral-100 leading-tight truncate">
                    {displayName}
                  </h1>
                  {shopUser.is_verified && (
                    <span
                      title="Verified Seller"
                      className="inline-flex items-center gap-1 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                    >
                      <BadgeCheck className="w-3 h-3" /> Verified
                    </span>
                  )}
                  {hasJiTrust && (
                    <span className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2 py-0.5 rounded-full text-[10px] font-black shrink-0">
                      <ShieldCheck className="w-3 h-3" /> JI Trust
                    </span>
                  )}
                  <span
                    suppressHydrationWarning
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                      isSellerOnline
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
                        : "bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 border-gray-200 dark:border-neutral-700"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSellerOnline ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                      }`}
                    />
                    {presenceLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] font-semibold text-gray-500 dark:text-neutral-400">
                  {shopUser.username && (
                    <span className="text-brand-orange font-bold">@{shopUser.username}</span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-brand-orange shrink-0" />
                    {shopUser.shop_address || "Nigeria"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 shrink-0" />
                    Member since {memberYear}
                  </span>
                  {replySpeedLabel && (
                    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-gray-700 dark:text-neutral-200 font-bold">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3 h-3 text-brand-orange shrink-0" />
                        {replySpeedLabel}
                      </span>
                      {sellerMetrics?.responseRatePct !== null &&
                        sellerMetrics?.responseRatePct !== undefined &&
                        Number(sellerMetrics.responseRatePct) > 0 && (
                          <span className="text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            ({sellerMetrics.responseRatePct}% reply rate)
                          </span>
                        )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Compact Action Buttons (Guest-gated consistently with Ad Pages & >= 42px touch targets) */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 md:pb-0.5">
              {hasShopContact &&
                (currentUser && whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-white text-xs font-bold shadow-xs transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={redirectShopGuestToLogin}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-white text-xs font-bold shadow-xs transition cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </button>
                ))}
              {hasShopContact &&
                (currentUser && formattedPhone ? (
                  <a
                    href={`tel:${formattedPhone}`}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white text-xs font-bold shadow-xs transition"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={redirectShopGuestToLogin}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </button>
                ))}
              <button
                type="button"
                onClick={() => handleShareShop(displayName)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-gray-800 dark:text-neutral-200 text-xs font-bold transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
              {isOwner && (
                <Link
                  href="/profile"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 dark:bg-brand-orange/15 text-brand-orange border border-orange-200/80 dark:border-brand-orange/30 text-xs font-bold transition"
                >
                  <Settings className="w-3.5 h-3.5" /> Settings
                </Link>
              )}
            </div>
          </div>

          {/* Shop Description (With Direct Owner-Only Inline Edit) */}
          {(shopUser.shop_description || isOwner || editingDesc) && (
            <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-neutral-800">
              {editingDesc ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
                      Shop Description
                    </label>
                    <span className="text-[10px] text-gray-400 font-semibold">
                      {descDraft.length}/400
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={400}
                    autoFocus
                    value={descDraft}
                    onChange={(e) => setDescDraft(e.target.value)}
                    placeholder="Tell buyers what you specialize in, delivery options, business hours..."
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-neutral-800 border border-brand-orange/60 rounded-xl outline-none focus:ring-2 focus:ring-brand-orange/20 text-gray-800 dark:text-neutral-100"
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      disabled={savingDesc}
                      onClick={() => setEditingDesc(false)}
                      className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingDesc}
                      onClick={() => void handleSaveDescription()}
                      className="px-3.5 py-1.5 rounded-lg bg-brand-orange hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
                    >
                      {savingDesc ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Save
                    </button>
                  </div>
                </div>
              ) : shopUser.shop_description ? (
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs sm:text-[13px] text-gray-600 dark:text-neutral-300 leading-relaxed max-w-3xl">
                    {shopUser.shop_description}
                  </p>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={handleStartEditDesc}
                      title="Edit shop description"
                      aria-label="Edit shop description"
                      className="shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-gray-400 hover:text-brand-orange hover:bg-orange-50 dark:hover:bg-brand-orange/15 transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : isOwner ? (
                <button
                  type="button"
                  onClick={handleStartEditDesc}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-brand-orange border border-dashed border-gray-300 dark:border-neutral-700 hover:border-brand-orange/60 px-3 py-1.5 rounded-xl transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Add a short shop description for your buyers
                </button>
              ) : null}
            </div>
          )}

          {/* Seller Engagement & Response Metrics Strip */}
          {sellerMetrics && (
            <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-neutral-800 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/70 dark:border-neutral-700/70 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-brand-orange" /> Chat Speed
                </p>
                <p className="text-xs font-black text-gray-900 dark:text-neutral-100 mt-0.5 truncate">
                  {formatAvgResponseTime(sellerMetrics.avgResponseMinutes) || "Ready to chat"}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-neutral-400">
                  {sellerMetrics.responseRatePct !== null &&
                  sellerMetrics.responseRatePct !== undefined &&
                  Number(sellerMetrics.responseRatePct) > 0
                    ? `${sellerMetrics.responseRatePct}% reply rate`
                    : "In-app chat enabled"}
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/70 dark:border-neutral-700/70 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Eye className="w-3 h-3 text-blue-500" /> Listing Views
                </p>
                <p className="text-xs font-black text-gray-900 dark:text-neutral-100 mt-0.5">
                  {(sellerMetrics.totalViews ?? 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-neutral-400">
                  Across {visibleAds.length} active {visibleAds.length === 1 ? "ad" : "ads"}
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/70 dark:border-neutral-700/70 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Heart className="w-3 h-3 text-rose-500" /> Buyer Saves
                </p>
                <p className="text-xs font-black text-gray-900 dark:text-neutral-100 mt-0.5">
                  {(sellerMetrics.totalSaves ?? 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-neutral-400">
                  Wishlisted by shoppers
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/70 dark:border-neutral-700/70 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" /> JI Trust Deals
                </p>
                <p className="text-xs font-black text-gray-900 dark:text-neutral-100 mt-0.5">
                  {(sellerMetrics.completedTrustOrders ?? 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-neutral-400">
                  Completed escrow orders
                </p>
              </div>
            </div>
          )}

          {/* Compact Trust & Socials Footer Bar Inside Header Card */}
          <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("products")}
                className="inline-flex items-center gap-1.5 font-bold text-gray-700 dark:text-neutral-200 hover:text-brand-orange transition cursor-pointer"
              >
                <Package className="w-3.5 h-3.5 text-brand-orange" />
                <span>{visibleAds.length} Active Listings</span>
              </button>
              <span className="text-gray-300 dark:text-neutral-700">•</span>
              <button
                type="button"
                onClick={() => setActiveTab("reviews")}
                className="inline-flex items-center gap-1 font-bold text-gray-700 dark:text-neutral-200 hover:text-brand-orange transition cursor-pointer"
              >
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>{avgRating ? `${avgRating} Rating` : "New Shop"}</span>
                <span className="text-gray-400 font-semibold">({reviews.length})</span>
              </button>
              {shopUser.shop_name && shopUser.full_name && (
                <>
                  <span className="text-gray-300 dark:text-neutral-700 hidden sm:inline">•</span>
                  <span className="text-[11px] text-gray-500 dark:text-neutral-400 font-medium hidden sm:inline">
                    Managed by {shopUser.full_name}
                  </span>
                </>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-50 dark:bg-neutral-800 hover:bg-orange-50 dark:hover:bg-brand-orange/15 border border-gray-200/80 dark:border-neutral-700 hover:border-brand-orange/50 rounded-lg text-[11px] font-bold text-gray-600 dark:text-neutral-300 hover:text-brand-orange transition"
                  >
                    <Globe className="w-3 h-3" /> {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SEGMENTED TABS + FILTER TOOLBAR                                   */}
      {/* ================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center p-1 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl shadow-2xs self-start">
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === "products"
                ? "bg-gray-900 dark:bg-brand-orange text-white shadow-xs"
                : "text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Products ({visibleAds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === "reviews"
                ? "bg-gray-900 dark:bg-brand-orange text-white shadow-xs"
                : "text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            Reviews ({reviews.length})
          </button>
        </div>

        {activeTab === "products" && (
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-brand-orange absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={shopSearch}
                onChange={(e) => setShopSearch(e.target.value)}
                placeholder="Search this shop..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-neutral-900 border-[1.5px] border-brand-orange rounded-xl text-xs outline-none focus:ring-2 focus:ring-brand-orange/20 text-gray-800 dark:text-neutral-100 transition"
              />
            </div>
            <div className="relative flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")
                }
                aria-label="Sort shop products"
                className="pl-7 pr-6 py-1.5 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl text-xs font-semibold text-gray-700 dark:text-neutral-200 outline-none focus:border-brand-orange cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low–High</option>
                <option value="price_desc">Price: High–Low</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "grid" ? "list" : "grid"))}
              className="w-8 h-8 flex items-center justify-center bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 text-gray-600 dark:text-neutral-300 hover:text-brand-orange rounded-xl shadow-2xs transition shrink-0 cursor-pointer"
              title="Toggle Grid / List View"
            >
              {viewMode === "grid" ? (
                <List className="w-4 h-4" />
              ) : (
                <LayoutGrid className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: PRODUCTS INVENTORY (Clean 4-Column Full-Width Grid)        */}
      {/* ================================================================= */}
      {activeTab === "products" && (
        <>
          {visibleAds.length === 0 ? (
            <div className="text-center py-14 bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 space-y-2">
              <Package className="w-8 h-8 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-700 dark:text-neutral-200">
                {shopSearch.trim()
                  ? "No matching items in this shop."
                  : "No active listings yet."}
              </p>
              {isOwner && !shopSearch.trim() && (
                <Link
                  href="/sell"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition mt-1"
                >
                  Post Your First Listing
                </Link>
              )}
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {visibleAds.map((ad) => {
                const isSaved = wishlistIds.includes(String(ad.id));
                const adPath = getAdPath(ad);
                return (
                  <div
                    key={ad.id}
                    className="bg-white dark:bg-neutral-900 rounded-xl overflow-hidden border border-gray-200/90 dark:border-neutral-800 hover:shadow-md hover:border-brand-orange/70 transition-all duration-200 flex flex-col group relative"
                  >
                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => handleToggleWishlist(ad.id)}
                        className="absolute top-2 right-2 p-1.5 bg-white/90 dark:bg-neutral-900/90 backdrop-blur rounded-full shadow-xs hover:scale-110 transition z-10 cursor-pointer"
                        title={isSaved ? "Remove from Saved" : "Save Ad"}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 transition ${
                            isSaved
                              ? "text-red-500 fill-current"
                              : "text-gray-500 hover:text-brand-orange"
                          }`}
                        />
                      </button>
                    )}
                    <Link
                      href={adPath}
                      prefetch={false}
                      onClick={() =>
                        saveAdPreview({
                          ...ad,
                          seller_name: shopUser.full_name,
                          seller_shop_name: shopUser.shop_name,
                          seller_phone: shopUser.phone || ad.seller_phone,
                          seller_verified: shopUser.is_verified,
                        })
                      }
                      className="flex flex-col h-full cursor-pointer"
                    >
                      <div className="relative aspect-[4/3] bg-gray-100 dark:bg-neutral-800 overflow-hidden">
                        <img
                          src={getAdPrimaryImage(ad)}
                          alt={ad.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        {(shopUser.ji_trust_enrolled || ad.ji_trust_enabled) && (
                          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 bg-emerald-950/85 text-emerald-200 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md backdrop-blur-xs">
                            <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" /> JI Trust
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 flex flex-col flex-1">
                        <h3 className="font-semibold text-gray-800 dark:text-neutral-100 text-xs line-clamp-1 mb-0.5 flex items-center gap-1">
                          <span className="truncate">{ad.title}</span>
                          {shopUser.is_verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          )}
                        </h3>
                        <p className="font-black text-brand-orange text-sm">
                          ₦{Number(ad.price || 0).toLocaleString("en-NG")}
                        </p>
                        {ad.description && (
                          <p className="text-[10px] text-gray-500 dark:text-neutral-400 line-clamp-1 mt-1">
                            {cleanAdDescription(ad.description)}
                          </p>
                        )}
                        <div className="mt-auto pt-2 flex items-center justify-between gap-1 text-[10px] text-gray-400 dark:text-neutral-500 font-medium">
                          <span className="flex items-center gap-0.5 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {ad.shop_address || shopUser.shop_address || "Nigeria"}
                            </span>
                          </span>
                          {ad.condition && (
                            <span className="shrink-0 bg-gray-100 dark:bg-neutral-800 text-gray-500 dark:text-neutral-400 px-1.5 py-0.5 rounded text-[9px] font-semibold">
                              {ad.condition}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {visibleAds.map((ad) => (
                <Link
                  key={ad.id}
                  href={getAdPath(ad)}
                  prefetch={false}
                  onClick={() =>
                    saveAdPreview({
                      ...ad,
                      seller_name: shopUser.full_name,
                      seller_shop_name: shopUser.shop_name,
                      seller_phone: shopUser.phone || ad.seller_phone,
                      seller_verified: shopUser.is_verified,
                    })
                  }
                  className="bg-white dark:bg-neutral-900 rounded-xl overflow-hidden border border-gray-200 dark:border-neutral-800 hover:shadow-md hover:border-brand-orange/70 transition flex flex-row group h-28 sm:h-36"
                >
                  <div className="relative w-28 sm:w-44 bg-gray-100 dark:bg-neutral-800 overflow-hidden shrink-0">
                    <img
                      src={getAdPrimaryImage(ad)}
                      alt={ad.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <div className="p-3 sm:p-4 flex flex-col flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1">
                      <h3 className="font-bold text-gray-900 dark:text-neutral-100 text-sm line-clamp-1">
                        {ad.title}
                      </h3>
                      <p className="text-brand-orange font-black text-sm sm:text-base shrink-0">
                        ₦{Number(ad.price || 0).toLocaleString("en-NG")}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-neutral-400 line-clamp-2 mt-1 hidden sm:block">
                      {cleanAdDescription(ad.description)}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-neutral-400 mt-auto pt-2 border-t border-gray-100 dark:border-neutral-800">
                      <span className="flex items-center gap-1 font-semibold truncate">
                        <MapPin className="w-3 h-3 text-brand-orange shrink-0" />
                        {ad.shop_address || shopUser.shop_address || "Nigeria"}
                      </span>
                      <span className="bg-gray-100 dark:bg-neutral-800 px-2 py-0.5 rounded text-[10px] font-semibold">
                        {ad.condition || "Used"}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 2: BUYER REVIEWS & SELLER RESPONSES                           */}
      {/* ================================================================= */}
      {activeTab === "reviews" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Summary + Write Review */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 shadow-2xs h-fit space-y-5">
            <div className="flex items-center gap-3.5 pb-4 border-b border-gray-100 dark:border-neutral-800">
              <div className="text-center">
                <p className="text-3xl font-black text-gray-900 dark:text-neutral-100 leading-none">
                  {avgRating || "—"}
                </p>
                <div className="flex items-center justify-center gap-0.5 mt-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3 h-3 ${
                        avgRating && s <= Math.round(Number(avgRating))
                          ? "text-amber-400 fill-amber-400"
                          : "text-gray-200 dark:text-neutral-700"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="text-xs text-gray-500 dark:text-neutral-400">
                <p className="font-bold text-gray-900 dark:text-neutral-100">
                  {reviews.length === 0
                    ? "No reviews yet"
                    : `${reviews.length} Buyer ${reviews.length === 1 ? "Review" : "Reviews"}`}
                </p>
                <p className="text-[11px] mt-0.5">
                  Verified feedback from buyers on ji.africa
                </p>
              </div>
            </div>

            {isOwner ? (
              <div className="bg-gray-50 dark:bg-neutral-800/70 p-3.5 rounded-xl text-xs text-gray-600 dark:text-neutral-300">
                <p className="font-bold text-gray-800 dark:text-neutral-100">
                  Owner Storefront View
                </p>
                <p className="mt-1 leading-relaxed">
                  Self-reviews are disabled. You can reply publicly to any buyer review on the right.
                </p>
              </div>
            ) : currentUser ? (
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    Rate this shop
                  </label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = (hoverRating || rating) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          className="p-0.5 transition-transform hover:scale-115 cursor-pointer"
                        >
                          <Star
                            className={`w-6 h-6 transition ${
                              active
                                ? "text-amber-400 fill-amber-400"
                                : "text-gray-300 dark:text-neutral-700"
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-xs font-bold text-gray-600 dark:text-neutral-300">
                      {rating}/5
                    </span>
                  </div>
                </div>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience buying from this seller..."
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm outline-none focus:border-brand-orange text-gray-800 dark:text-neutral-100"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full bg-gray-900 hover:bg-gray-800 dark:bg-brand-orange dark:hover:bg-orange-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-xs inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submittingReview && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Review
                </button>
              </form>
            ) : (
              <p className="text-xs text-gray-500 dark:text-neutral-400">
                Please{" "}
                <Link href="/login" className="text-brand-orange font-bold hover:underline">
                  log in
                </Link>{" "}
                to leave a review for {displayName}.
              </p>
            )}
          </div>

          {/* Right: Reviews Feed */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 shadow-2xs">
            <h3 className="text-sm font-black text-gray-900 dark:text-neutral-100 mb-4">
              Customer Feedback ({reviews.length})
            </h3>
            {reviews.length === 0 ? (
              <div className="text-center py-10 text-xs text-gray-500 dark:text-neutral-400">
                No reviews yet. Be the first to share your experience with {displayName}!
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-neutral-800">
                {reviews.map((r, i) => (
                  <div key={r.id || i} className="py-4 first:pt-0 last:pb-0 flex gap-3">
                    <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-neutral-800 flex items-center justify-center font-bold text-xs text-gray-600 dark:text-neutral-300 shrink-0 overflow-hidden">
                      {r.reviewer_avatar ? (
                        <img
                          src={resolveImage(r.reviewer_avatar, 100)}
                          alt={r.reviewer_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (r.reviewer_name || "B")[0]
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-neutral-100">
                          {r.reviewer_name || "Verified Buyer"}
                        </span>
                        {r.created_at && (
                          <span className="text-[11px] text-gray-400">
                            {new Date(r.created_at).toLocaleDateString("en-GB")}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 my-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= Number(r.rating || 5)
                                ? "text-amber-400 fill-amber-400"
                                : "text-gray-200 dark:text-neutral-700"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-neutral-300 leading-relaxed mt-1">
                        {r.comment}
                      </p>

                      {r.seller_reply && (
                        <div className="mt-2.5 pl-3 border-l-2 border-brand-orange bg-orange-50/60 dark:bg-brand-orange/10 p-2.5 rounded-r-xl">
                          <p className="text-[11px] font-bold text-brand-orange">Seller Response</p>
                          <p className="text-xs text-gray-700 dark:text-neutral-200 mt-0.5">
                            {r.seller_reply}
                          </p>
                        </div>
                      )}

                      {isOwner && !r.seller_reply && (
                        <div className="mt-2">
                          {replyingReviewId === Number(r.id) ? (
                            <div className="space-y-2 mt-2">
                              <input
                                type="text"
                                value={replyDraft}
                                onChange={(e) => setReplyDraft(e.target.value)}
                                placeholder="Write an official seller response..."
                                className="w-full px-3 py-1.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg text-xs outline-none focus:border-brand-orange"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={savingReply}
                                  onClick={() => handlePostSellerReply(Number(r.id))}
                                  className="px-3 py-1 bg-gray-900 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  {savingReply ? "Posting..." : "Post Reply"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyingReviewId(null);
                                    setReplyDraft("");
                                  }}
                                  className="px-2.5 py-1 bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingReviewId(Number(r.id));
                                setReplyDraft("");
                              }}
                              className="text-[11px] font-bold text-brand-orange hover:underline cursor-pointer"
                            >
                              Reply to buyer
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* OWNER INLINE IMAGE CROP & UPLOAD MODAL (BANNER & PROFILE LOGO)    */}
      {/* ================================================================= */}
      {cropModalOpen && rawCropUrl && (
        <div className="fixed inset-0 z-50 bg-gray-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 w-full max-w-lg rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-gray-900 dark:text-neutral-100">
                  {cropTarget === "profile" ? "Adjust Shop Logo" : "Adjust Shop Banner"}
                </h3>
                <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                  <Move className="w-3 h-3" /> Drag to reposition, slide to zoom
                </p>
              </div>
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={closeCropModal}
                className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Interactive Crop Frame */}
              <div className="flex justify-center">
                <div
                  ref={cropFrameRef}
                  onPointerDown={handleCropPointerDown}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={handleCropPointerUp}
                  onPointerCancel={handleCropPointerUp}
                  className={`relative overflow-hidden bg-gray-950 select-none touch-none border-2 border-brand-orange/70 shadow-inner ${
                    isDragging ? "cursor-grabbing" : "cursor-grab"
                  } ${
                    cropTarget === "profile"
                      ? "w-60 h-60 rounded-full"
                      : "w-full aspect-[14/4] rounded-xl"
                  }`}
                >
                  <img
                    ref={cropImgRef}
                    src={rawCropUrl}
                    alt="Crop preview"
                    draggable={false}
                    onLoad={(e) => {
                      const target = e.currentTarget;
                      setImgNatural({ w: target.naturalWidth, h: target.naturalHeight });
                    }}
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      width:
                        imgNatural.w && imgNatural.h
                          ? cropTarget === "profile"
                            ? imgNatural.w >= imgNatural.h
                              ? "auto"
                              : "100%"
                            : imgNatural.w / imgNatural.h >= 14 / 4
                            ? "auto"
                            : "100%"
                          : "100%",
                      height:
                        imgNatural.w && imgNatural.h
                          ? cropTarget === "profile"
                            ? imgNatural.w >= imgNatural.h
                              ? "100%"
                              : "auto"
                            : imgNatural.w / imgNatural.h >= 14 / 4
                            ? "100%"
                            : "auto"
                          : "100%",
                      maxWidth: "none",
                      maxHeight: "none",
                      transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
                      transformOrigin: "center center",
                    }}
                  />
                </div>
              </div>

              {/* Zoom Slider */}
              <div className="flex items-center gap-3 px-1">
                <ZoomOut className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => {
                    const nextZ = Number(e.target.value);
                    setZoom(nextZ);
                    setOffset((prev) => clampOffset(prev.x, prev.y, nextZ));
                  }}
                  className="flex-1 accent-brand-orange cursor-pointer"
                />
                <ZoomIn className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="text-[11px] font-bold text-gray-500 w-10 text-right">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={uploadingMedia}
                  onClick={closeCropModal}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 text-gray-700 dark:text-neutral-200 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={uploadingMedia || !imgNatural.w}
                  onClick={() => void handleSaveCroppedMedia()}
                  className="px-5 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {uploadingMedia ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  {uploadingMedia
                    ? "Uploading..."
                    : cropTarget === "profile"
                    ? "Save Logo"
                    : "Save Banner"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopClient({
  initialShopData,
  initialIdentifier,
}: ShopClientProps = {}) {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
        </div>
      }
    >
      <ShopContent
        initialShopData={initialShopData}
        initialIdentifier={initialIdentifier}
      />
    </Suspense>
  );
}
