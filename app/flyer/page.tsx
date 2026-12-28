"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Crop,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  Move,
  Palette,
  Phone,
  PlusCircle,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { slugifyAdTitle } from "../lib/adUrl";
import { withAssetVersion } from "../lib/branding";
import { useSiteBranding } from "../components/SiteBrandingProvider";
import {
  DEFAULT_PHOTO_TRANSFORM,
  extractImagePalette,
  FLYER_ASPECT_DIMENSIONS,
  FLYER_COLOR_PRESETS,
  renderFlyerToCanvas,
  resolveActivePalette,
  type ExtractedPalette,
  type FlyerAspect,
  type FlyerFontStyle,
  type FlyerPhotoTransform,
  type FlyerRenderConfig,
  type FlyerTemplate,
  type SellerLogoShape,
} from "../lib/flyerRenderer";

const API_URL = "https://ji-africa-backend.onrender.com/api";
const API_BASE = "https://ji-africa-backend.onrender.com";

type EditorTab = "photo" | "details" | "style" | "brand";
type SellerLogoSource = "none" | "profile" | "custom";

interface StoredUser {
  id?: number;
  full_name?: string;
  shop_name?: string;
  phone?: string;
  shop_address?: string;
  profile_image?: string | null;
  shop_image?: string | null;
  ji_trust_enrolled?: boolean;
}

interface SellerAdRecord {
  id: number;
  title: string;
  slug?: string;
  price: number;
  image?: string | string[] | null;
  shop_address?: string;
  condition?: string;
  is_negotiable?: boolean;
  ji_trust_enabled?: boolean;
  seller_phone?: string;
}

interface CategoryRecord {
  id: number;
  name: string;
}

const PROMO_TAG_PRESETS = [
  "New Arrival",
  "Flash Sale",
  "Limited Stock",
  "Wholesale & Retail",
  "Free Delivery",
  "Best Seller",
];

const TEMPLATE_OPTIONS: Array<{
  id: FlyerTemplate;
  name: string;
  desc: string;
  previewBg: string;
}> = [
  {
    id: "editorial",
    name: "Editorial",
    desc: "Full-bleed photo with silky fade",
    previewBg: "bg-gradient-to-b from-slate-600 via-slate-800 to-slate-950",
  },
  {
    id: "boutique",
    name: "Classic Boutique",
    desc: "Airy light ivory studio",
    previewBg: "bg-gradient-to-b from-amber-50 to-stone-100 border-t-4 border-brand-orange",
  },
  {
    id: "luxe",
    name: "Luxe Glass",
    desc: "Dark mood with frosted card",
    previewBg: "bg-gradient-to-br from-slate-900 via-indigo-950 to-black",
  },
  {
    id: "showcase",
    name: "Clean Showcase",
    desc: "Seamless photo + color base",
    previewBg: "bg-gradient-to-b from-white via-white to-brand-orange",
  },
];

function resolveImg(pathStr: string): string {
  if (!pathStr) return "";
  return pathStr.startsWith("http") || pathStr.startsWith("data:") || pathStr.startsWith("blob:")
    ? pathStr
    : `${API_BASE}${pathStr}`;
}

function getFirstImage(imageField: unknown): string {
  if (!imageField) return "";
  if (Array.isArray(imageField)) return resolveImg(String(imageField[0] || ""));
  try {
    const parsed = JSON.parse(String(imageField)) as unknown;
    if (Array.isArray(parsed) && parsed[0]) return resolveImg(String(parsed[0]));
  } catch {}
  return resolveImg(String(imageField));
}

function FlyerStudioInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialAdParam = searchParams.get("ad");
  const { branding } = useSiteBranding();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({ active: false, startX: 0, startY: 0, origOffsetX: 0, origOffsetY: 0 });

  // Account & Existing Ads
  const [user, setUser] = useState<StoredUser | null>(null);
  const [myAds, setMyAds] = useState<SellerAdRecord[]>([]);
  const [loadingMyAds, setLoadingMyAds] = useState(false);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");

  const [mode, setMode] = useState<"new" | "existing">("new");
  const [activeTab, setActiveTab] = useState<EditorTab>("photo");
  const [selectedExistingAdId, setSelectedExistingAdId] = useState<number | null>(null);
  const [linkedAdId, setLinkedAdId] = useState<number | null>(null);

  // Photo & Crop State
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [transform, setTransform] = useState<FlyerPhotoTransform>(DEFAULT_PHOTO_TRANSFORM);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  // Content State
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [promoTag, setPromoTag] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [showPrice, setShowPrice] = useState(true);
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [location, setLocation] = useState("");
  const [showLocation, setShowLocation] = useState(true);
  const [condition, setCondition] = useState("Brand New");
  const [showCondition, setShowCondition] = useState(true);
  const [phoneOnFlyer, setPhoneOnFlyer] = useState("");
  const [showPhone, setShowPhone] = useState(true);
  const [jiTrustBadge, setJiTrustBadge] = useState(false);

  // Style & Color State
  const [template, setTemplate] = useState<FlyerTemplate>("editorial");
  const [aspect, setAspect] = useState<FlyerAspect>("story");
  const [fontStyle, setFontStyle] = useState<FlyerFontStyle>("modern");
  const [themePresetId, setThemePresetId] = useState<string>("auto");
  const [customAccentColor, setCustomAccentColor] = useState<string>("#C2410C");
  const [extractedPalette, setExtractedPalette] = useState<ExtractedPalette | null>(null);

  // Logo & White-Label State
  const [showPlatformLogo, setShowPlatformLogo] = useState(true);
  const [sellerLogoSource, setSellerLogoSource] = useState<SellerLogoSource>("none");
  const [customSellerLogoUrl, setCustomSellerLogoUrl] = useState<string>("");
  const [sellerLogoShape, setSellerLogoShape] = useState<SellerLogoShape>("clean");
  const [sellerShopName, setSellerShopName] = useState<string>("");

  // Export & Publish State
  const [publishingAndDownloading, setPublishingAndDownloading] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const profileLogoCandidate = useMemo(() => {
    const raw = user?.shop_image || user?.profile_image || "";
    return raw ? resolveImg(raw) : "";
  }, [user]);

  const resolvedSellerLogoUrl = useMemo(() => {
    if (sellerLogoSource === "custom" && customSellerLogoUrl) return customSellerLogoUrl;
    if (sellerLogoSource === "profile" && profileLogoCandidate) return profileLogoCandidate;
    return null;
  }, [sellerLogoSource, customSellerLogoUrl, profileLogoCandidate]);

  const applyAdToStudio = useCallback(
    (ad: SellerAdRecord, fallbackUser?: StoredUser | null) => {
      setSelectedExistingAdId(Number(ad.id));
      setLinkedAdId(Number(ad.id));
      setTitle(ad.title || "");
      setPrice(ad.price ? String(ad.price) : "");
      setIsNegotiable(Boolean(ad.is_negotiable));
      setLocation(ad.shop_address || "Nigeria");
      setCondition(ad.condition || "Available");
      const img = getFirstImage(ad.image);
      if (img) setImageDataUrl(img);
      setTransform(DEFAULT_PHOTO_TRANSFORM);
      setJiTrustBadge(Boolean(ad.ji_trust_enabled));
      const phone = String(ad.seller_phone || fallbackUser?.phone || "").trim();
      if (phone) setPhoneOnFlyer(phone);
    },
    []
  );

  // Initial load: user session, categories, seller ads, and optional ?ad=<id> deep-link
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      const token = localStorage.getItem("ji_token");
      const storedUser = localStorage.getItem("ji_user");
      let parsedUser: StoredUser | null = null;

      if (storedUser) {
        try {
          parsedUser = JSON.parse(storedUser) as StoredUser;
          if (!cancelled) {
            setUser(parsedUser);
            if (parsedUser?.phone) setPhoneOnFlyer(String(parsedUser.phone));
            if (parsedUser?.shop_address) setLocation(String(parsedUser.shop_address));
            if (parsedUser?.shop_name || parsedUser?.full_name) {
              setSellerShopName(String(parsedUser.shop_name || ""));
            }
            if (parsedUser?.ji_trust_enrolled) setJiTrustBadge(true);
          }
        } catch {}
      }

      fetch(`${API_URL}/categories`)
        .then((r) => (r.ok ? r.json() : []))
        .then((cats: unknown) => {
          if (!cancelled && Array.isArray(cats) && cats.length > 0) {
            setCategories(cats as CategoryRecord[]);
            setSelectedCategoryId(String((cats[0] as CategoryRecord).id));
          }
        })
        .catch(() => {});

      if (token) {
        if (!cancelled) setLoadingMyAds(true);
        fetch(`${API_URL}/dashboard/seller`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { ads?: SellerAdRecord[] } | SellerAdRecord[] | null) => {
            if (cancelled) return;
            const list = Array.isArray(data)
              ? data
              : Array.isArray(data?.ads)
              ? data.ads
              : [];
            setMyAds(list);
          })
          .catch(() => {})
          .finally(() => {
            if (!cancelled) setLoadingMyAds(false);
          });
      }

      if (initialAdParam) {
        fetch(`${API_URL}/ads/${encodeURIComponent(initialAdParam)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { ad?: SellerAdRecord } | SellerAdRecord | null) => {
            if (cancelled || !data) return;
            const adObj =
              "ad" in data && data.ad ? data.ad : "id" in data ? (data as SellerAdRecord) : null;
            if (adObj) {
              applyAdToStudio(adObj, parsedUser);
            }
          })
          .catch(() => {});
      }
    };

    const t = setTimeout(() => {
      void hydrate();
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [initialAdParam, applyAdToStudio]);

  // Auto-extract smart color palette whenever product photo changes
  useEffect(() => {
    if (!imageDataUrl) return;
    let cancelled = false;
    void extractImagePalette(imageDataUrl).then((palette) => {
      if (!cancelled && palette) {
        setExtractedPalette(palette);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [imageDataUrl]);

  const handlePhotoUpload = (file: File | null | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
        setTransform(DEFAULT_PHOTO_TRANSFORM);
        setLinkedAdId(null);
        setSelectedExistingAdId(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSellerLogoUpload = (file: File | null | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomSellerLogoUrl(reader.result);
        setSellerLogoSource("custom");
      }
    };
    reader.readAsDataURL(file);
  };

  const numericPrice = Number(String(price).replace(/[^0-9.]/g, "")) || 0;
  const numericOldPrice = Number(String(oldPrice).replace(/[^0-9.]/g, "")) || 0;
  const formattedPrice = numericPrice > 0 ? `₦${Math.round(numericPrice).toLocaleString("en-NG")}` : "";
  const displayTitle = title.trim() || "Your Product Title";
  const displayLocation = location.trim() || "Nigeria";
  const displayPhone = phoneOnFlyer.trim();

  const adSlug = linkedAdId
    ? slugifyAdTitle(title)
      ? `${slugifyAdTitle(title)}-${linkedAdId}`
      : String(linkedAdId)
    : "";
  const displayLinkText = linkedAdId ? `ji.africa/ad/${adSlug}` : "ji.africa";
  const fullShareUrl = linkedAdId
    ? `https://www.ji.africa/ad/${adSlug}`
    : "https://www.ji.africa";

  const whatsappCaption = [
    promoTag.trim() ? `✨ *${promoTag.trim().toUpperCase()}*` : "",
    `🔥 *${displayTitle}*`,
    tagline.trim() ? tagline.trim() : "",
    showPrice && numericPrice > 0
      ? `💰 *Price:* ${formattedPrice}${
          numericOldPrice > numericPrice
            ? ` ~(₦${Math.round(numericOldPrice).toLocaleString("en-NG")})~`
            : ""
        }${isNegotiable ? " (Negotiable)" : ""}`
      : "",
    showLocation && location.trim() ? `📍 *Location:* ${location.trim()}` : "",
    showPhone && displayPhone ? `📞 *Call / WhatsApp:* ${displayPhone}` : "",
    jiTrustBadge ? "🛡️ *JI Trust Escrow Protected*" : "",
    showPlatformLogo
      ? linkedAdId
        ? `🔗 *Order Safely:* ${fullShareUrl}`
        : `✨ *ji.africa* — Nigeria's Fast Marketplace`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const renderConfig = useMemo<FlyerRenderConfig>(
    () => ({
      template,
      aspect,
      fontStyle,
      themePresetId,
      customAccentColor,
      extractedPalette,
      imageUrl: imageDataUrl,
      transform,
      title,
      tagline,
      promoTag,
      price: numericPrice,
      oldPrice: numericOldPrice,
      showPrice,
      isNegotiable,
      location,
      showLocation,
      condition,
      showCondition,
      phone: phoneOnFlyer,
      showPhone,
      showJiTrust: jiTrustBadge,
      showPlatformLogo,
      platformSiteName: branding.siteName || "Ji.Africa",
      platformLogoLightUrl: withAssetVersion(branding.logoLightUrl, branding.version),
      platformLogoDarkUrl: withAssetVersion(branding.logoDarkUrl, branding.version),
      platformLinkText: displayLinkText,
      sellerLogoUrl: resolvedSellerLogoUrl,
      sellerLogoShape,
      sellerShopName,
    }),
    [
      template,
      aspect,
      fontStyle,
      themePresetId,
      customAccentColor,
      extractedPalette,
      imageDataUrl,
      transform,
      title,
      tagline,
      promoTag,
      numericPrice,
      numericOldPrice,
      showPrice,
      isNegotiable,
      location,
      showLocation,
      condition,
      showCondition,
      phoneOnFlyer,
      showPhone,
      jiTrustBadge,
      showPlatformLogo,
      branding,
      displayLinkText,
      resolvedSellerLogoUrl,
      sellerLogoShape,
      sellerShopName,
    ]
  );

  // Live 60fps canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (!cancelled) {
        void renderFlyerToCanvas(canvas, renderConfig);
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [renderConfig]);

  // Direct pointer drag-to-pan on preview canvas
  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageDataUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: transform.offsetX,
      origOffsetY: transform.offsetY,
    };
    setIsDraggingPhoto(true);
  };

  const handlePreviewPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = ((e.clientX - dragStateRef.current.startX) / rect.width) * 1.9;
    const dy = ((e.clientY - dragStateRef.current.startY) / rect.height) * 1.9;
    setTransform((prev) => ({
      ...prev,
      offsetX: Math.max(-1, Math.min(1, dragStateRef.current.origOffsetX + dx)),
      offsetY: Math.max(-1, Math.min(1, dragStateRef.current.origOffsetY + dy)),
    }));
  };

  const handlePreviewPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDraggingPhoto(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const triggerDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      const slug = slugifyAdTitle(title) || "product";
      a.download = linkedAdId
        ? `flyer-${slug}-${linkedAdId}.png`
        : `flyer-${slug}-${aspect}.png`;
      a.click();
    } catch {
      setStatusMsg(
        "Could not export PNG due to cross-origin image restriction. Try uploading the photo directly from your device."
      );
    }
  }, [title, linkedAdId, aspect]);

  const handlePublishAndDownload = async () => {
    const token = localStorage.getItem("ji_token");
    if (!token || !user) {
      try {
        localStorage.setItem(
          "ji_flyer_draft",
          JSON.stringify({
            title: title.trim(),
            price: numericPrice > 0 ? String(numericPrice) : "",
            location: location.trim(),
            condition,
            phone: phoneOnFlyer.trim(),
            is_negotiable: isNegotiable,
            ji_trust_enabled: jiTrustBadge,
            imageDataUrl: imageDataUrl || "",
            savedAt: Date.now(),
          })
        );
      } catch {}
      router.push("/login?redirect=/sell&mode=register");
      return;
    }

    if (!title.trim() || numericPrice <= 0) {
      setStatusMsg("Please enter a product title and price in the Details tab first.");
      setActiveTab("details");
      return;
    }

    setPublishingAndDownloading(true);
    setStatusMsg("");
    try {
      const res = await fetch(`${API_URL}/ads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          price: numericPrice,
          category_id: Number(selectedCategoryId || categories[0]?.id || 1),
          condition,
          description: `${title.trim()}${tagline.trim() ? ` — ${tagline.trim()}` : ""}. Available in ${displayLocation}. Contact ${displayPhone || user.phone || "seller"}.`,
          shop_address: displayLocation,
          is_negotiable: isNegotiable,
          ji_trust_enabled: jiTrustBadge,
          images: imageDataUrl ? [imageDataUrl] : [],
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { adId?: number; error?: string };
      if (res.ok && data.adId) {
        const newId = Number(data.adId);
        setLinkedAdId(newId);
        setStatusMsg(
          `Published live to ji.africa/ad/${slugifyAdTitle(title) ? `${slugifyAdTitle(title)}-${newId}` : newId} & downloading your flyer!`
        );
        setTimeout(() => triggerDownload(), 300);
      } else {
        setStatusMsg(data.error || "Could not publish ad—downloading your flyer instead.");
        triggerDownload();
      }
    } catch {
      setStatusMsg("Network error publishing ad—downloading your flyer instead.");
      triggerDownload();
    } finally {
      setPublishingAndDownloading(false);
    }
  };

  const activePalette = resolveActivePalette(renderConfig);
  const aspectMeta = FLYER_ASPECT_DIMENSIONS[aspect];

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-14">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-brand-orange transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 bg-orange-50 dark:bg-brand-orange/15 text-brand-orange border border-orange-200 dark:border-brand-orange/30 px-3 py-1 rounded-full text-[11px] font-black">
            <Sparkles className="w-3.5 h-3.5" /> 100% Free • White-Label Ready
          </span>
        </div>
      </div>

      {/* Studio Header */}
      <div className="bg-gradient-to-r from-gray-950 via-gray-900 to-slate-900 rounded-2xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md border border-white/10">
        <div>
          <h1 className="text-lg sm:text-2xl font-black flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            Free WhatsApp &amp; Social Flyer Studio
          </h1>
          <p className="text-xs text-gray-300 mt-1 max-w-xl leading-relaxed">
            Create modern, boutique-grade flyers in seconds — drag to crop &amp; zoom your photo, auto-match colors to your product, add your own shop logo, or remove platform branding freely.
          </p>
        </div>

        <div className="flex bg-white/10 p-1 rounded-xl border border-white/15 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`px-3.5 py-2 rounded-lg text-xs font-black transition cursor-pointer ${
              mode === "new"
                ? "bg-brand-orange text-white shadow"
                : "text-gray-300 hover:text-white"
            }`}
          >
            Studio Editor
          </button>
          <button
            type="button"
            onClick={() => setMode("existing")}
            className={`px-3.5 py-2 rounded-lg text-xs font-black transition cursor-pointer ${
              mode === "existing"
                ? "bg-brand-orange text-white shadow"
                : "text-gray-300 hover:text-white"
            }`}
          >
            My Existing Ads {myAds.length > 0 ? `(${myAds.length})` : ""}
          </button>
        </div>
      </div>

      {/* Existing Ads Picker Drawer */}
      {mode === "existing" && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-gray-900 dark:text-neutral-100">
                Pick One of Your Existing Adverts
              </h2>
              <p className="text-[11px] text-gray-500">
                Click any listing to load its photo, price, and details straight into the Flyer Studio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMode("new")}
              className="text-xs font-bold text-brand-orange hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Back to Editor
            </button>
          </div>

          {!user ? (
            <div className="bg-orange-50 dark:bg-neutral-800 border border-orange-200 dark:border-neutral-700 rounded-xl p-5 text-center space-y-3">
              <p className="text-xs font-bold text-gray-800 dark:text-neutral-200">
                Log in to load your existing ji.africa listings, or design a brand-new flyer right now without an account.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href="/login?redirect=/flyer"
                  className="px-4 py-2 bg-brand-orange text-white rounded-lg text-xs font-black"
                >
                  Log In to Load My Ads
                </Link>
                <button
                  type="button"
                  onClick={() => setMode("new")}
                  className="px-4 py-2 bg-white border border-gray-200 text-gray-800 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Create Without Login
                </button>
              </div>
            </div>
          ) : loadingMyAds ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
            </div>
          ) : myAds.length === 0 ? (
            <div className="bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl p-5 text-center space-y-2">
              <p className="text-xs font-bold text-gray-700 dark:text-neutral-200">
                You haven&apos;t posted any adverts yet.
              </p>
              <button
                type="button"
                onClick={() => setMode("new")}
                className="px-4 py-2 bg-brand-orange text-white rounded-lg text-xs font-black cursor-pointer"
              >
                Create a New Flyer
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[300px] overflow-y-auto pr-1">
              {myAds.map((ad) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => {
                    applyAdToStudio(ad, user);
                    setMode("new");
                  }}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    selectedExistingAdId === Number(ad.id)
                      ? "border-brand-orange bg-orange-50/70 ring-2 ring-brand-orange/20"
                      : "border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                  }`}
                >
                  <img
                    src={getFirstImage(ad.image) || "https://placehold.co/90x90?text=Ad"}
                    alt={ad.title}
                    className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-gray-900 dark:text-neutral-100 truncate">
                      {ad.title}
                    </p>
                    <p className="text-xs font-black text-brand-orange">
                      ₦{Number(ad.price || 0).toLocaleString("en-NG")}
                    </p>
                    <p className="text-[10px] text-gray-400 truncate">
                      {ad.shop_address || "Nigeria"}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main 2-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 7 COLS: Clean 4-Tab Editor */}
        <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden">
          {/* 4 Studio Tabs */}
          <div className="grid grid-cols-4 border-b border-gray-200 dark:border-neutral-800 bg-gray-50/80 dark:bg-neutral-950 p-1.5 gap-1">
            {(
              [
                { id: "photo", label: "Photo & Crop", icon: <Crop className="w-3.5 h-3.5" /> },
                { id: "details", label: "Details", icon: <Tag className="w-3.5 h-3.5" /> },
                { id: "style", label: "Style & Colors", icon: <Palette className="w-3.5 h-3.5" /> },
                { id: "brand", label: "Logo & Brand", icon: <Store className="w-3.5 h-3.5" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeTab === t.id
                    ? "bg-white dark:bg-neutral-800 text-brand-orange shadow-xs border border-orange-200/80 dark:border-brand-orange/30"
                    : "text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* TAB 1: PHOTO & CROP */}
            {activeTab === "photo" && (
              <div className="space-y-5">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                    Product Photo
                  </label>
                  <label
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handlePhotoUpload(e.dataTransfer.files?.[0]);
                    }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full py-5 px-4 border-2 border-dashed border-orange-300 dark:border-brand-orange/40 hover:border-brand-orange rounded-2xl bg-orange-50/40 dark:bg-neutral-800/60 cursor-pointer transition text-center"
                  >
                    <Upload className="w-5 h-5 text-brand-orange shrink-0" />
                    <div>
                      <span className="text-xs font-black text-gray-800 dark:text-neutral-100 block">
                        {imageDataUrl ? "Change Product Photo" : "Click or Drop Product Photo Here"}
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Colors auto-match your product automatically
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>

                {/* Fit vs Fill + Rotate + Reset */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black uppercase tracking-wider text-gray-500">
                      Framing &amp; Crop Mode
                    </label>
                    <button
                      type="button"
                      onClick={() => setTransform(DEFAULT_PHOTO_TRANSFORM)}
                      className="text-[11px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Framing
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTransform((p) => ({ ...p, fitMode: "cover" }))}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        transform.fitMode === "cover"
                          ? "bg-orange-50 border-brand-orange text-brand-orange"
                          : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                      }`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" /> Fill Frame
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransform((p) => ({ ...p, fitMode: "contain" }))}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        transform.fitMode === "contain"
                          ? "bg-orange-50 border-brand-orange text-brand-orange"
                          : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                      }`}
                    >
                      <Minimize2 className="w-3.5 h-3.5" /> Fit Whole
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTransform((p) => ({
                          ...p,
                          rotation: (((p.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                        }))
                      }
                      className="py-2.5 px-3 rounded-xl border bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 hover:border-brand-orange text-gray-700 dark:text-neutral-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> Rotate 90°
                    </button>
                  </div>
                </div>

                {/* Zoom & Position Sliders */}
                <div className="space-y-4 bg-gray-50/80 dark:bg-neutral-800/50 rounded-2xl p-4 border border-gray-100 dark:border-neutral-800">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-gray-700 dark:text-neutral-200 mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <ZoomIn className="w-3.5 h-3.5 text-brand-orange" /> Zoom
                      </span>
                      <span className="text-[11px] font-black text-brand-orange">
                        {Math.round(transform.zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={3}
                      step={0.05}
                      value={transform.zoom}
                      onChange={(e) =>
                        setTransform((p) => ({ ...p, zoom: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-brand-orange cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                        <span>Horizontal Position</span>
                        <span>{Math.round(transform.offsetX * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-1}
                        max={1}
                        step={0.02}
                        value={transform.offsetX}
                        onChange={(e) =>
                          setTransform((p) => ({ ...p, offsetX: parseFloat(e.target.value) }))
                        }
                        className="w-full accent-brand-orange cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                        <span>Vertical Position</span>
                        <span>{Math.round(transform.offsetY * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={-1}
                        max={1}
                        step={0.02}
                        value={transform.offsetY}
                        onChange={(e) =>
                          setTransform((p) => ({ ...p, offsetY: parseFloat(e.target.value) }))
                        }
                        className="w-full accent-brand-orange cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-200/70 dark:border-neutral-700">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                        <span>Brightness</span>
                        <span>{transform.brightness}%</span>
                      </div>
                      <input
                        type="range"
                        min={80}
                        max={130}
                        step={2}
                        value={transform.brightness}
                        onChange={(e) =>
                          setTransform((p) => ({ ...p, brightness: parseInt(e.target.value, 10) }))
                        }
                        className="w-full accent-brand-orange cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                        <span>Contrast</span>
                        <span>{transform.contrast}%</span>
                      </div>
                      <input
                        type="range"
                        min={80}
                        max={130}
                        step={2}
                        value={transform.contrast}
                        onChange={(e) =>
                          setTransform((p) => ({ ...p, contrast: parseInt(e.target.value, 10) }))
                        }
                        className="w-full accent-brand-orange cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab("details")}
                    className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black transition cursor-pointer"
                  >
                    Next: Product Details &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: DETAILS */}
            {activeTab === "details" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Product Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Velvet Hair Ribbon Scrunchie Set"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Short Tagline / Subtitle (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="e.g. Available in 4 luxury colors • Nationwide delivery"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Price (₦)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={price}
                      onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="e.g. 1000"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm font-bold outline-none focus:border-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Old / Was Price (Optional Slash)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={oldPrice}
                      onChange={(e) => setOldPrice(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="e.g. 2500"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Phone / WhatsApp on Flyer
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={phoneOnFlyer}
                        onChange={(e) => setPhoneOnFlyer(e.target.value)}
                        placeholder="e.g. 0801 234 5678"
                        className="w-full pl-9 pr-3 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Kaduna, Lagos, Abuja"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Condition
                    </label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    >
                      <option value="Brand New">Brand New</option>
                      <option value="Foreign Used (Tokunbo)">Foreign Used (Tokunbo)</option>
                      <option value="Nigerian Used">Nigerian Used</option>
                      <option value="Wholesale & Retail">Wholesale &amp; Retail</option>
                      <option value="Available">Available</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Promo Eyebrow Tag (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={promoTag}
                      onChange={(e) => setPromoTag(e.target.value)}
                      placeholder="e.g. New Arrival, Flash Sale"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    />
                  </div>
                </div>

                {/* Quick Promo Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase text-gray-400 mr-1">
                    Quick Tags:
                  </span>
                  {PROMO_TAG_PRESETS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setPromoTag((prev) => (prev === tag ? "" : tag))}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                        promoTag === tag
                          ? "bg-brand-orange text-white border-brand-orange"
                          : "bg-gray-50 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                {/* Clean Show / Hide Element Toggles */}
                <div className="pt-3 border-t border-gray-100 dark:border-neutral-800">
                  <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2">
                    Show / Hide Elements on Flyer
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { label: "Price", checked: showPrice, set: setShowPrice },
                      { label: "Negotiable Tag", checked: isNegotiable, set: setIsNegotiable },
                      { label: "Phone Number", checked: showPhone, set: setShowPhone },
                      { label: "Location", checked: showLocation, set: setShowLocation },
                      { label: "Condition", checked: showCondition, set: setShowCondition },
                      { label: "JI Trust Badge", checked: jiTrustBadge, set: setJiTrustBadge },
                    ].map((opt) => (
                      <label
                        key={opt.label}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/80 dark:border-neutral-700 text-xs font-bold text-gray-700 dark:text-neutral-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={opt.checked}
                          onChange={(e) => opt.set(e.target.checked)}
                          className="accent-brand-orange"
                        />
                        <span className="truncate">{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab("style")}
                    className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black transition cursor-pointer"
                  >
                    Next: Style &amp; Colors &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: STYLE & COLORS */}
            {activeTab === "style" && (
              <div className="space-y-5">
                {/* 4 Modern Templates */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                    Layout Style
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {TEMPLATE_OPTIONS.map((tpl) => {
                      const active = template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setTemplate(tpl.id)}
                          className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? "border-brand-orange bg-orange-50/70 dark:bg-brand-orange/15 ring-2 ring-brand-orange/25"
                              : "border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                          }`}
                        >
                          <div
                            className={`h-12 w-full rounded-lg mb-2 border border-black/10 ${tpl.previewBg}`}
                          />
                          <p className="text-[11px] font-black text-gray-900 dark:text-neutral-100 leading-tight">
                            {tpl.name}
                          </p>
                          <p className="text-[9.5px] text-gray-500 leading-tight mt-0.5">
                            {tpl.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Output Aspect Format + Typography */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                      <Layers className="w-3 h-3 inline mr-1" /> Flyer Format
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["story", "post", "square"] as FlyerAspect[]).map((asp) => (
                        <button
                          key={asp}
                          type="button"
                          onClick={() => setAspect(asp)}
                          className={`py-2 px-2 rounded-xl border text-[11px] font-extrabold transition cursor-pointer ${
                            aspect === asp
                              ? "bg-brand-orange text-white border-brand-orange"
                              : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                          }`}
                        >
                          {FLYER_ASPECT_DIMENSIONS[asp].shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                      <Type className="w-3 h-3 inline mr-1" /> Typography
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFontStyle("modern")}
                        className={`py-2 px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                          fontStyle === "modern"
                            ? "bg-gray-900 text-white border-gray-900"
                            : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                        }`}
                      >
                        Modern Sans
                      </button>
                      <button
                        type="button"
                        onClick={() => setFontStyle("classic")}
                        className={`py-2 px-3 rounded-xl border text-xs font-serif font-bold transition cursor-pointer ${
                          fontStyle === "classic"
                            ? "bg-gray-900 text-white border-gray-900"
                            : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                        }`}
                      >
                        Classic Serif
                      </button>
                    </div>
                  </div>
                </div>

                {/* Smart Auto-Extracted Swatches from Uploaded Photo */}
                {extractedPalette && extractedPalette.swatches.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 dark:bg-neutral-800/60 border border-orange-200/70 dark:border-neutral-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-gray-800 dark:text-neutral-100 inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-brand-orange" />
                        Colors Extracted From Your Photo
                      </span>
                      <button
                        type="button"
                        onClick={() => setThemePresetId("auto")}
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full cursor-pointer ${
                          themePresetId === "auto"
                            ? "bg-brand-orange text-white"
                            : "bg-white text-gray-600 border border-gray-200"
                        }`}
                      >
                        Auto Best Match
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {extractedPalette.swatches.map((hex) => {
                        const isPicked =
                          themePresetId === "custom" &&
                          customAccentColor.toLowerCase() === hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              setCustomAccentColor(hex);
                              setThemePresetId("custom");
                            }}
                            title={`Use ${hex} from photo`}
                            className={`w-8 h-8 rounded-full border-2 shadow-xs transition cursor-pointer ${
                              isPicked
                                ? "border-gray-900 scale-110 ring-2 ring-brand-orange/40"
                                : "border-white hover:scale-105"
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Curated Color Presets + Custom Picker */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                    Theme Palette
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FLYER_COLOR_PRESETS.map((preset) => {
                      const active = themePresetId === preset.id;
                      const dotColor =
                        preset.id === "auto" && extractedPalette
                          ? extractedPalette.primary
                          : preset.accent;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setThemePresetId(preset.id)}
                          className={`px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                            active
                              ? "border-brand-orange bg-orange-50/70 dark:bg-brand-orange/15"
                              : "border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span className="text-[11px] font-bold text-gray-800 dark:text-neutral-200 truncate">
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Hex Picker */}
                  <div className="mt-3 flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800/60 border border-gray-200 dark:border-neutral-700">
                    <input
                      type="color"
                      value={themePresetId === "custom" ? customAccentColor : activePalette.accent}
                      onChange={(e) => {
                        setCustomAccentColor(e.target.value);
                        setThemePresetId("custom");
                      }}
                      className="w-9 h-9 rounded-lg border border-gray-300 cursor-pointer bg-transparent"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-gray-800 dark:text-neutral-100">
                        Pick Any Custom Theme Color
                      </p>
                      <p className="text-[10.5px] text-gray-500">
                        Automatically derives matching light/dark backgrounds &amp; readable contrast
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab("brand")}
                    className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black transition cursor-pointer"
                  >
                    Next: Logo &amp; Brand &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: LOGO & BRANDING */}
            {activeTab === "brand" && (
              <div className="space-y-5">
                {/* White-label Platform Logo Toggle */}
                <label className="flex items-start gap-3 p-4 rounded-2xl border border-gray-200 dark:border-neutral-700 bg-gray-50/70 dark:bg-neutral-800/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPlatformLogo}
                    onChange={(e) => setShowPlatformLogo(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-brand-orange shrink-0"
                  />
                  <div>
                    <span className="text-xs font-black text-gray-900 dark:text-neutral-100 block">
                      Include {branding.siteName || "ji.africa"} logo &amp; marketplace link
                    </span>
                    <span className="text-[11px] text-gray-500 block mt-0.5">
                      Uncheck this anytime to create a 100% clean, unbranded flyer with only your own shop branding — completely free.
                    </span>
                  </div>
                </label>

                {/* Seller's Own Logo / Shop Identity */}
                <div className="space-y-3">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500">
                    Your Shop / Brand Logo on Flyer
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSellerLogoSource("none")}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        sellerLogoSource === "none"
                          ? "bg-orange-50 border-brand-orange text-brand-orange"
                          : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                      }`}
                    >
                      No Logo
                    </button>
                    <button
                      type="button"
                      disabled={!profileLogoCandidate}
                      onClick={() => setSellerLogoSource("profile")}
                      title={
                        profileLogoCandidate
                          ? "Use your ji.africa shop or profile photo"
                          : "Log in & add a shop/profile photo in Profile first"
                      }
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        sellerLogoSource === "profile"
                          ? "bg-orange-50 border-brand-orange text-brand-orange"
                          : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                      }`}
                    >
                      My Shop Photo
                    </button>
                    <label
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold text-center transition cursor-pointer ${
                        sellerLogoSource === "custom"
                          ? "bg-orange-50 border-brand-orange text-brand-orange"
                          : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 hover:border-brand-orange"
                      }`}
                    >
                      Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleSellerLogoUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>

                  {resolvedSellerLogoUrl && (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-neutral-800/60 border border-gray-200 dark:border-neutral-700">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={resolvedSellerLogoUrl}
                          alt="Your logo"
                          className={`w-10 h-10 object-cover border border-gray-200 bg-white ${
                            sellerLogoShape === "circle"
                              ? "rounded-full"
                              : sellerLogoShape === "rounded"
                              ? "rounded-lg"
                              : "rounded object-contain p-0.5"
                          }`}
                        />
                        <span className="text-xs font-bold text-gray-700 dark:text-neutral-200">
                          Logo Frame Style
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: "clean", label: "Original" },
                            { id: "rounded", label: "Rounded" },
                            { id: "circle", label: "Circle" },
                          ] as const
                        ).map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() => setSellerLogoShape(sh.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              sellerLogoShape === sh.id
                                ? "bg-gray-900 text-white border-gray-900"
                                : "bg-white dark:bg-neutral-900 text-gray-600 border-gray-200"
                            }`}
                          >
                            {sh.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Shop / Brand Name at Top of Flyer (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={sellerShopName}
                      onChange={(e) => setSellerShopName(e.target.value)}
                      placeholder="e.g. Salma Hijabs • @salmahijabs"
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Status Toast & Primary Action Buttons */}
            <div className="pt-4 border-t border-gray-100 dark:border-neutral-800 space-y-2.5">
              {statusMsg && (
                <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs font-bold text-orange-900">
                  {statusMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={triggerDownload}
                  className="py-3 px-4 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download High-Res PNG (Free)
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(whatsappCaption)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-4 bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <MessageCircle className="w-4 h-4" /> Share Caption to WhatsApp
                </a>
              </div>

              {mode === "new" && !linkedAdId && (
                <button
                  type="button"
                  disabled={publishingAndDownloading}
                  onClick={() => void handlePublishAndDownload()}
                  className="w-full py-3 px-4 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60 cursor-pointer"
                >
                  {publishingAndDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-400" />
                  )}
                  Publish Free Ad on ji.africa &amp; Download Flyer
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLS: Interactive Sticky Live Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-4 sm:p-5 shadow-sm flex flex-col items-center space-y-3.5">
          <div className="w-full flex items-center justify-between gap-2">
            <h2 className="text-xs font-black text-gray-800 dark:text-neutral-100 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-brand-orange" />
              Live Preview ({aspectMeta.width}×{aspectMeta.height})
            </h2>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(whatsappCaption);
                setCopiedCaption(true);
                setTimeout(() => setCopiedCaption(false), 2200);
              }}
              className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCaption ? "Copied!" : "Copy Caption"}
            </button>
          </div>

          {/* Interactive Draggable High-DPI Canvas */}
          <div
            className={`relative w-full ${
              aspect === "story" ? "max-w-[275px]" : "max-w-[330px]"
            } ${aspectMeta.ratioClass} rounded-2xl overflow-hidden shadow-xl border border-gray-200 dark:border-neutral-700 bg-gray-950 select-none`}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePreviewPointerDown}
              onPointerMove={handlePreviewPointerMove}
              onPointerUp={handlePreviewPointerUp}
              onPointerCancel={handlePreviewPointerUp}
              className={`w-full h-full block ${
                imageDataUrl
                  ? isDraggingPhoto
                    ? "cursor-grabbing touch-none"
                    : "cursor-grab touch-none"
                  : ""
              }`}
            />
          </div>

          {/* Quick On-Stage Framing Bar */}
          {imageDataUrl ? (
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 text-gray-500 font-semibold">
                <Move className="w-3.5 h-3.5 text-brand-orange" /> Drag image to reposition
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setTransform((p) => ({ ...p, zoom: Math.max(0.75, +(p.zoom - 0.15).toFixed(2)) }))
                  }
                  title="Zoom out"
                  className="p-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 hover:bg-orange-100 text-gray-700 dark:text-neutral-200 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTransform((p) => ({ ...p, zoom: Math.min(3, +(p.zoom + 0.15).toFixed(2)) }))
                  }
                  title="Zoom in"
                  className="p-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 hover:bg-orange-100 text-gray-700 dark:text-neutral-200 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTransform(DEFAULT_PHOTO_TRANSFORM)}
                  title="Reset photo position & zoom"
                  className="p-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 hover:bg-orange-100 text-gray-700 dark:text-neutral-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-gray-400 text-center">
              Upload a photo on the left to unlock drag-to-crop &amp; auto-color matching.
            </p>
          )}

          {jiTrustBadge && (
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> JI Trust Escrow badge active
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FreeWhatsAppFlyerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[55vh]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
        </div>
      }
    >
      <FlyerStudioInner />
    </Suspense>
  );
}
