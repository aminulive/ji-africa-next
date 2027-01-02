"use client";
import { API_BASE, API_URL } from "@/app/lib/api";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  BookmarkCheck,
  Check,
  Copy,
  Crop,
  Download,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  Move,
  Palette,
  Phone,
  QrCode,
  RotateCcw,
  RotateCw,
  Search,
  Share2,
  Sparkles,
  Store,
  Tag,
  Type,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { slugifyAdTitle } from "../lib/adUrl";
import { extractResolvedImageUrls } from "../lib/imageUrls";
import { normalizeBranding, withAssetVersion } from "../lib/branding";
import { useSiteBranding } from "../components/SiteBrandingProvider";
import BrandLogo from "../components/BrandLogo";
import TurnstileWidget, { useTurnstileSiteKey } from "../components/TurnstileWidget";
import {
  DEFAULT_PHOTO_TRANSFORM,
  extractImagePalette,
  FLYER_ASPECT_DIMENSIONS,
  FLYER_COLOR_PRESETS,
  FLYER_CURRENCY_OPTIONS,
  FLYER_FONT_OPTIONS,
  FLYER_PHOTO_FILTERS,
  renderFlyerToCanvas,
  resolveActivePalette,
  type ExtractedPalette,
  type FlyerAspect,
  type FlyerCurrencySymbol,
  type FlyerFontStyle,
  type FlyerPhotoFilter,
  type FlyerPhotoLayout,
  type FlyerPhotoTransform,
  type FlyerRenderConfig,
  type FlyerTemplate,
  type FlyerTextAlign,
  type LogoBackdrop,
  type LogoPlacement,
  type LogoSize,
  type SellerLogoShape,
} from "../lib/flyerRenderer";

const FLYER_PREFS_KEY = "ji_flyer_studio_prefs_v3";
const LEGACY_FLYER_PREFS_KEY = "ji_flyer_studio_prefs_v2";
const BRAND_KIT_KEY = "ji_flyer_brand_kit_v1";

type EditorTab = "photo" | "details" | "style" | "brand";
type SellerLogoSource = "none" | "profile" | "custom";
type ExportFormat = "png" | "jpg";
type QrMode = "whatsapp" | "ad";

interface StoredUser {
  id?: number;
  role?: string;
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
  seller_shop_name?: string;
  seller_name?: string;
}

interface CategoryRecord {
  id: number;
  name: string;
}

interface SavedFlyerPrefs {
  template?: FlyerTemplate;
  aspect?: FlyerAspect;
  fontStyle?: FlyerFontStyle;
  textAlign?: FlyerTextAlign;
  photoFilter?: FlyerPhotoFilter;
  currencySymbol?: FlyerCurrencySymbol;
  exportFormat?: ExportFormat;
  sellerLogoShape?: SellerLogoShape;
  logoPlacement?: LogoPlacement;
  logoSize?: LogoSize;
  logoBackdrop?: LogoBackdrop;
  showSellerShopName?: boolean;
  titleScale?: number;
  priceScale?: number;
  detailsScale?: number;
  sellerLogoScale?: number;
  platformLogoScale?: number;
}

interface SavedBrandKit {
  savedAt: number;
  template: FlyerTemplate;
  aspect: FlyerAspect;
  fontStyle: FlyerFontStyle;
  textAlign: FlyerTextAlign;
  themePresetId: string;
  customAccentColor: string;
  currencySymbol: FlyerCurrencySymbol;
  phoneOnFlyer: string;
  location: string;
  socialHandle: string;
  showSocialHandle: boolean;
  sellerLogoSource: SellerLogoSource;
  customSellerLogoDataUrl: string;
  sellerLogoShape: SellerLogoShape;
  sellerShopName: string;
  showSellerShopName: boolean;
  logoPlacement: LogoPlacement;
  sellerLogoScale: number;
  platformLogoScale: number;
  logoBackdrop: LogoBackdrop;
  titleScale: number;
  priceScale: number;
  detailsScale: number;
}

const PROMO_TAG_PRESETS = [
  "New Arrival",
  "Flash Sale",
  "Limited Stock",
  "Wholesale & Retail",
  "Best Seller",
];

const CTA_PRESETS = [
  "DM to Order",
  "Order on WhatsApp",
  "Nationwide Delivery",
  "Pay on Delivery",
  "Wholesale Available",
];

const TEMPLATE_OPTIONS: Array<{
  id: FlyerTemplate;
  name: string;
  shortName: string;
  desc: string;
  previewBg: string;
}> = [
  {
    id: "editorial",
    name: "Editorial",
    shortName: "Editorial",
    desc: "Full-bleed + silky fade",
    previewBg: "bg-gradient-to-b from-slate-600 via-slate-800 to-slate-950",
  },
  {
    id: "boutique",
    name: "Classic Boutique",
    shortName: "Boutique",
    desc: "Airy ivory studio",
    previewBg: "bg-gradient-to-b from-amber-50 to-stone-100 border-t-4 border-brand-orange",
  },
  {
    id: "luxe",
    name: "Luxe Glass",
    shortName: "Luxe",
    desc: "Dark mood + glass",
    previewBg: "bg-gradient-to-br from-slate-900 via-indigo-950 to-black",
  },
  {
    id: "showcase",
    name: "Clean Showcase",
    shortName: "Showcase",
    desc: "White photo + color base",
    previewBg: "bg-gradient-to-b from-white via-white to-brand-orange",
  },
  {
    id: "gallery",
    name: "Gallery Frame",
    shortName: "Gallery",
    desc: "Minimal lookbook mat",
    previewBg: "bg-white border-2 border-stone-300 ring-inset ring-2 ring-white",
  },
  {
    id: "promo",
    name: "Flash Promo",
    shortName: "Promo",
    desc: "Bold sale + % off seal",
    previewBg: "bg-gradient-to-br from-orange-600 via-amber-600 to-rose-700",
  },
  {
    id: "split",
    name: "Split Magazine",
    shortName: "Split",
    desc: "Side-by-side catalog",
    previewBg: "bg-gradient-to-r from-stone-200 via-stone-200 to-slate-900",
  },
  {
    id: "poster",
    name: "Deal Poster",
    shortName: "Poster",
    desc: "Bold framed deal card",
    previewBg: "bg-amber-50 border-4 border-brand-orange",
  },
];

function formatWhatsAppDigits(rawPhone: string): string {
  const digits = String(rawPhone || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0") && digits.length >= 10) return `234${digits.slice(1)}`;
  return digits;
}

async function compressLogoForStorage(dataUrl: string): Promise<string> {
  if (!dataUrl || typeof document === "undefined") return "";
  if (!dataUrl.startsWith("data:") || dataUrl.length < 180_000) return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext("2d");
        if (!ctx) return resolve("");
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/png"));
      } catch {
        resolve("");
      }
    };
    img.onerror = () => resolve("");
    img.src = dataUrl;
  });
}

const LOGO_PLACEMENT_OPTIONS: Array<{
  id: LogoPlacement;
  label: string;
  hint: string;
  safe: boolean;
}> = [
  { id: "footer-right", label: "Bottom Panel", hint: "Safe • Never covers photo", safe: true },
  { id: "header-bar", label: "Above Photo", hint: "Safe • Dedicated top strip", safe: true },
  { id: "photo-tl", label: "Photo Top-Left", hint: "Corner watermark", safe: false },
  { id: "photo-tr", label: "Photo Top-Right", hint: "Corner watermark", safe: false },
  { id: "photo-bl", label: "Photo Bot-Left", hint: "Lower corner", safe: false },
  { id: "photo-br", label: "Photo Bot-Right", hint: "Lower corner", safe: false },
];

function resolveImg(pathStr: string): string {
  if (!pathStr) return "";
  return pathStr.startsWith("http") || pathStr.startsWith("data:") || pathStr.startsWith("blob:")
    ? pathStr
    : `${API_BASE}${pathStr}`;
}

function getAllImages(imageField: unknown): string[] {
  return extractResolvedImageUrls(imageField, API_BASE);
}

const NIGERIA_STATE_KEYWORDS = [
  "Lagos",
  "Abuja",
  "FCT",
  "Kano",
  "Kaduna",
  "Rivers",
  "Port Harcourt",
  "Oyo",
  "Ibadan",
  "Ogun",
  "Anambra",
  "Enugu",
  "Delta",
  "Edo",
  "Benin",
  "Plateau",
  "Jos",
  "Kwara",
  "Ilorin",
  "Ondo",
  "Osun",
  "Ekiti",
  "Akwa Ibom",
  "Uyo",
  "Cross River",
  "Calabar",
  "Imo",
  "Owerri",
  "Abia",
  "Aba",
  "Katsina",
  "Sokoto",
  "Borno",
  "Bauchi",
  "Gombe",
  "Niger",
  "Nasarawa",
  "Kogi",
  "Benue",
  "Adamawa",
  "Taraba",
  "Kebbi",
  "Zamfara",
  "Jigawa",
  "Yobe",
  "Bayelsa",
  "Ebonyi",
];

function shortenLocationForFlyer(rawAddress: string): string {
  const clean = String(rawAddress || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= 32) return clean;
  const matchedState = NIGERIA_STATE_KEYWORDS.find((st) =>
    new RegExp(`\\b${st.replace(/\s+/g, "\\s+")}\\b`, "i").test(clean)
  );
  const parts = clean
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const tail = parts.slice(-2).join(", ");
    if (tail.length <= 36) return tail;
    const last = parts[parts.length - 1];
    if (last.length <= 32) return last;
  }
  if (matchedState) return `${matchedState}, Nigeria`;
  return clean.slice(0, 34).trim();
}

const SAMPLE_FLYER_SVG_DATA_URL =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E293B"/>
          <stop offset="55%" stop-color="#0F172A"/>
          <stop offset="100%" stop-color="#7C2D12"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stop-color="#FB923C" stop-opacity="0.38"/>
          <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="900" height="900" fill="url(#bg)"/>
      <rect width="900" height="900" fill="url(#glow)"/>
      <rect x="275" y="130" width="350" height="640" rx="54" fill="#111827" stroke="#E2E8F0" stroke-width="10"/>
      <rect x="295" y="152" width="310" height="596" rx="40" fill="#1E293B"/>
      <rect x="395" y="176" width="110" height="24" rx="12" fill="#090D16"/>
      <circle cx="355" cy="255" r="40" fill="#0F172A" stroke="#94A3B8" stroke-width="6"/>
      <circle cx="355" cy="255" r="18" fill="#38BDF8" opacity="0.65"/>
      <circle cx="355" cy="355" r="40" fill="#0F172A" stroke="#94A3B8" stroke-width="6"/>
      <circle cx="355" cy="355" r="18" fill="#818CF8" opacity="0.65"/>
      <circle cx="445" cy="305" r="40" fill="#0F172A" stroke="#94A3B8" stroke-width="6"/>
      <circle cx="445" cy="305" r="18" fill="#FB923C" opacity="0.7"/>
      <text x="450" y="655" text-anchor="middle" fill="#F8FAFC" font-family="Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="4">PRO TITANIUM</text>
      <text x="450" y="695" text-anchor="middle" fill="#FDBA74" font-family="Arial, sans-serif" font-size="22" font-weight="600">SAMPLE FLYER PREVIEW</text>
    </svg>`
  );

function FlyerStudioInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialAdParam = searchParams.get("ad");
  const { branding, setBranding } = useSiteBranding();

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
  const [adSearchQuery, setAdSearchQuery] = useState("");
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const { configured: turnstileRequired } = useTurnstileSiteKey();

  const [mode, setMode] = useState<"editor" | "existing">("editor");
  const [activeTab, setActiveTab] = useState<EditorTab>("photo");
  const [selectedExistingAdId, setSelectedExistingAdId] = useState<number | null>(null);
  const [linkedAdId, setLinkedAdId] = useState<number | null>(null);
  const [adGalleryImages, setAdGalleryImages] = useState<string[]>([]);

  // Photo, 5-Image Collage & Per-Slot Crop State
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [extraImages, setExtraImages] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [photoLayout, setPhotoLayout] = useState<FlyerPhotoLayout>("single");
  const [activePhotoSlot, setActivePhotoSlot] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [slotTransforms, setSlotTransforms] = useState<FlyerPhotoTransform[]>(() => [
    { ...DEFAULT_PHOTO_TRANSFORM },
    { ...DEFAULT_PHOTO_TRANSFORM },
    { ...DEFAULT_PHOTO_TRANSFORM },
    { ...DEFAULT_PHOTO_TRANSFORM },
    { ...DEFAULT_PHOTO_TRANSFORM },
  ]);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);

  const transform = slotTransforms[activePhotoSlot] || DEFAULT_PHOTO_TRANSFORM;
  const updateActiveTransform = useCallback(
    (updater: FlyerPhotoTransform | ((prev: FlyerPhotoTransform) => FlyerPhotoTransform)) => {
      setSlotTransforms((prev) =>
        prev.map((item, idx) =>
          idx === activePhotoSlot
            ? typeof updater === "function"
              ? updater(item)
              : updater
            : item
        )
      );
    },
    [activePhotoSlot]
  );

  // Content State
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [highlights, setHighlights] = useState("");
  const [promoTag, setPromoTag] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [currencySymbol, setCurrencySymbol] = useState<FlyerCurrencySymbol>("₦");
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
  const [socialHandle, setSocialHandle] = useState("");
  const [showSocialHandle, setShowSocialHandle] = useState(true);
  const [jiTrustBadge, setJiTrustBadge] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);
  const [qrMode, setQrMode] = useState<QrMode>("whatsapp");

  // Style, Typography Size, Photo Filter & Color State
  const [template, setTemplate] = useState<FlyerTemplate>("showcase");
  const [aspect, setAspect] = useState<FlyerAspect>("story");
  const [fontStyle, setFontStyle] = useState<FlyerFontStyle>("modern");
  const [textAlign, setTextAlign] = useState<FlyerTextAlign>("left");
  const [photoFilter, setPhotoFilter] = useState<FlyerPhotoFilter>("none");
  const [themePresetId, setThemePresetId] = useState<string>("auto");
  const [customAccentColor, setCustomAccentColor] = useState<string>("#C2410C");
  const [extractedPalette, setExtractedPalette] = useState<ExtractedPalette | null>(null);
  const [titleScale, setTitleScale] = useState<number>(1);
  const [priceScale, setPriceScale] = useState<number>(1);
  const [detailsScale, setDetailsScale] = useState<number>(1);

  // Logo, Brand Kit & Export Format State
  const [sellerLogoSource, setSellerLogoSource] = useState<SellerLogoSource>("none");
  const [customSellerLogoUrl, setCustomSellerLogoUrl] = useState<string>("");
  const [sellerLogoShape, setSellerLogoShape] = useState<SellerLogoShape>("circle");
  const [sellerShopName, setSellerShopName] = useState<string>("");
  const [showSellerShopName, setShowSellerShopName] = useState<boolean>(false);
  const [logoPlacement, setLogoPlacement] = useState<LogoPlacement>("footer-right");
  const [logoSize, setLogoSize] = useState<LogoSize>("md");
  const [sellerLogoScale, setSellerLogoScale] = useState<number>(1);
  const [platformLogoScale, setPlatformLogoScale] = useState<number>(1.0);
  const [logoBackdrop, setLogoBackdrop] = useState<LogoBackdrop>("auto");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [savedBrandKit, setSavedBrandKit] = useState<SavedBrandKit | null>(null);
  const [brandKitNotice, setBrandKitNotice] = useState("");
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  // Mobile-First Preview Dock State (compact sticky preview while editing on phones!)
  const [mobilePreviewExpanded, setMobilePreviewExpanded] = useState(false);
  const [mobilePreviewPinned, setMobilePreviewPinned] = useState(true);
  const [mobileStickyTop, setMobileStickyTop] = useState(96);
  const [showCollageLayouts, setShowCollageLayouts] = useState(false);
  const [loadingPreviewImage, setLoadingPreviewImage] = useState(false);
  const [isResellerPhonePrefill, setIsResellerPhonePrefill] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const measureHeader = () => {
      const hdr = document.querySelector("header");
      if (hdr) {
        const h = Math.round(hdr.getBoundingClientRect().height);
        if (h >= 48 && h <= 160) setMobileStickyTop(h + 4);
      }
    };
    measureHeader();
    window.addEventListener("resize", measureHeader);
    return () => window.removeEventListener("resize", measureHeader);
  }, []);

  // Export & Share State
  const [publishingAndDownloading, setPublishingAndDownloading] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusKind, setStatusKind] = useState<"info" | "success" | "error">("info");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const uploadedFilesRef = useRef<Array<File | null>>([null, null, null, null, null]);

  // Strictly use profile_image (the seller's avatar/shop logo), NEVER shop_image (wide banner)
  const profileLogoCandidate = useMemo(() => {
    const raw = user?.profile_image || "";
    return raw ? resolveImg(raw) : "";
  }, [user]);

  const resolvedSellerLogoUrl = useMemo(() => {
    if (sellerLogoSource === "custom" && customSellerLogoUrl) return customSellerLogoUrl;
    if (sellerLogoSource === "profile" && profileLogoCandidate) return profileLogoCandidate;
    return null;
  }, [sellerLogoSource, customSellerLogoUrl, profileLogoCandidate]);

  const hasAnySellerBrand = Boolean(
    resolvedSellerLogoUrl || (showSellerShopName && sellerShopName.trim())
  );

  const resetAllSlotTransforms = useCallback(() => {
    setSlotTransforms([
      { ...DEFAULT_PHOTO_TRANSFORM },
      { ...DEFAULT_PHOTO_TRANSFORM },
      { ...DEFAULT_PHOTO_TRANSFORM },
      { ...DEFAULT_PHOTO_TRANSFORM },
      { ...DEFAULT_PHOTO_TRANSFORM },
    ]);
    setActivePhotoSlot(0);
  }, []);

  const applyAdToStudio = useCallback(
    (ad: SellerAdRecord, fallbackUser?: StoredUser | null) => {
      uploadedFilesRef.current = [null, null, null, null, null];
      setSelectedExistingAdId(Number(ad.id));
      setLinkedAdId(Number(ad.id));
      setTitle(ad.title || "");
      setPrice(ad.price ? String(ad.price) : "");
      setIsNegotiable(Boolean(ad.is_negotiable));
      setLocation(ad.shop_address || "Nigeria");
      setCondition(ad.condition || "Available");
      const gallery = getAllImages(ad.image);
      setAdGalleryImages(gallery);
      if (gallery[0]) setImageDataUrl(gallery[0]);
      setExtraImages([
        gallery[1] || "",
        gallery[2] || "",
        gallery[3] || "",
        gallery[4] || "",
      ]);
      setPhotoLayout("single");
      resetAllSlotTransforms();
      setJiTrustBadge(Boolean(ad.ji_trust_enabled));
      const adSellerPhone = String(ad.seller_phone || "").trim();
      const userOwnPhone = String(fallbackUser?.phone || "").trim();
      const phone = adSellerPhone || userOwnPhone;
      if (phone) setPhoneOnFlyer(phone);
      setIsResellerPhonePrefill(Boolean(!adSellerPhone && userOwnPhone));
      const shopLabel = String(
        ad.seller_shop_name || ad.seller_name || fallbackUser?.shop_name || ""
      ).trim();
      if (shopLabel) setSellerShopName(shopLabel);
    },
    [resetAllSlotTransforms]
  );

  const handleLoadSampleFlyer = useCallback(() => {
    uploadedFilesRef.current = [null, null, null, null, null];
    setLinkedAdId(null);
    setSelectedExistingAdId(null);
    setAdGalleryImages([]);
    setIsResellerPhonePrefill(false);
    setImageDataUrl(SAMPLE_FLYER_SVG_DATA_URL);
    setExtraImages(["", "", "", ""]);
    setPhotoLayout("single");
    resetAllSlotTransforms();
    setTitle("iPhone 15 Pro Max — 256GB Natural Titanium");
    setTagline("Clean UK Used • Battery 98% • Ready for pickup or delivery");
    setPrice("1250000");
    setOldPrice("1380000");
    setPromoTag("Hot Deal");
    setCondition("Foreign Used (Tokunbo)");
    setLocation((prev) => prev || "Lagos, Nigeria");
    setPhoneOnFlyer((prev) => prev || "0801 234 5678");
    setJiTrustBadge(true);
  }, [resetAllSlotTransforms]);

  // 0. Sync live site branding strictly once on mount (isolated from form/ad hydration so it can never re-trigger edits)
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/branding`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setBranding(normalizeBranding(data));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [setBranding]);

  // Initial load: saved studio prefs, fresh user profile, categories, seller ads, and ?ad=<id>
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      // 1. Restore saved preferences (v3 cleanly adopts balanced default footer logo size while keeping v2 user style choices)
      try {
        const rawV3 = localStorage.getItem(FLYER_PREFS_KEY);
        const rawPrefs = rawV3 || localStorage.getItem(LEGACY_FLYER_PREFS_KEY);
        if (rawPrefs) {
          const parsed = JSON.parse(rawPrefs) as SavedFlyerPrefs;
          if (!cancelled) {
            if (parsed.template) setTemplate(parsed.template);
            if (parsed.aspect) setAspect(parsed.aspect);
            if (parsed.fontStyle) setFontStyle(parsed.fontStyle);
            if (parsed.textAlign) setTextAlign(parsed.textAlign);
            if (parsed.photoFilter) setPhotoFilter(parsed.photoFilter);
            if (parsed.currencySymbol) setCurrencySymbol(parsed.currencySymbol);
            if (parsed.exportFormat) setExportFormat(parsed.exportFormat);
            if (parsed.sellerLogoShape) setSellerLogoShape(parsed.sellerLogoShape);
            if (parsed.logoPlacement) setLogoPlacement(parsed.logoPlacement);
            if (parsed.logoSize) setLogoSize(parsed.logoSize);
            if (parsed.logoBackdrop) setLogoBackdrop(parsed.logoBackdrop);
            if (typeof parsed.showSellerShopName === "boolean") {
              setShowSellerShopName(parsed.showSellerShopName);
            }
            if (typeof parsed.titleScale === "number") setTitleScale(parsed.titleScale);
            if (typeof parsed.priceScale === "number") setPriceScale(parsed.priceScale);
            if (typeof parsed.detailsScale === "number") setDetailsScale(parsed.detailsScale);
            if (typeof parsed.sellerLogoScale === "number") setSellerLogoScale(parsed.sellerLogoScale);
            if (rawV3 && typeof parsed.platformLogoScale === "number") {
              setPlatformLogoScale(Math.max(0.65, Math.min(1.45, parsed.platformLogoScale)));
            }
          }
        }
        const rawKit = localStorage.getItem(BRAND_KIT_KEY);
        if (rawKit && !cancelled) {
          const parsedKit = JSON.parse(rawKit) as SavedBrandKit;
          if (parsedKit && typeof parsedKit === "object") {
            setSavedBrandKit(parsedKit);
          }
        }
      } catch {}
      if (!cancelled) setPrefsLoaded(true);

      // 2. Load cached user immediately (only pre-fill contact/trust defaults when creating a brand-new flyer without ?ad= so ad data never flickers)
      const token = localStorage.getItem("ji_token");
      const storedUser = localStorage.getItem("ji_user");
      let parsedUser: StoredUser | null = null;

      if (storedUser) {
        try {
          parsedUser = JSON.parse(storedUser) as StoredUser;
          if (!cancelled && parsedUser) {
            setUser(parsedUser);
            if (!initialAdParam) {
              if (parsedUser.phone) setPhoneOnFlyer((prev) => prev || String(parsedUser?.phone || ""));
              if (parsedUser.shop_address) {
                setLocation((prev) => prev || shortenLocationForFlyer(String(parsedUser?.shop_address || "")));
              }
              if (parsedUser.shop_name) setSellerShopName((prev) => prev || String(parsedUser?.shop_name || ""));
              if (parsedUser.ji_trust_enrolled) setJiTrustBadge(true);
            }
          }
        } catch {}
      }

      // 3. Refresh live user profile (ensures fresh profile_image avatar is always available)
      if (token) {
        fetch(`${API_URL}/users/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { user?: StoredUser } | null) => {
            if (cancelled || !data?.user) return;
            const fresh = data.user;
            setUser(fresh);
            if (!initialAdParam) {
              setPhoneOnFlyer((prev) => prev || String(fresh.phone || ""));
              setLocation((prev) => prev || shortenLocationForFlyer(String(fresh.shop_address || "")));
              setSellerShopName((prev) => prev || String(fresh.shop_name || ""));
            }
            try {
              const prevStored = JSON.parse(localStorage.getItem("ji_user") || "{}") as Record<
                string,
                unknown
              >;
              localStorage.setItem(
                "ji_user",
                JSON.stringify({
                  ...prevStored,
                  profile_image: fresh.profile_image ?? prevStored.profile_image,
                  shop_name: fresh.shop_name ?? prevStored.shop_name,
                  phone: fresh.phone ?? prevStored.phone,
                  shop_address: fresh.shop_address ?? prevStored.shop_address,
                })
              );
            } catch {}
          })
          .catch(() => {});
      }

      // 4. Categories (for Publish Free Ad)
      const loadCats = async () => {
        try {
          const r = await fetch(`${API_URL}/categories`, { signal: AbortSignal.timeout(10000) });
          if (!r.ok) return false;
          const raw = (await r.json()) as unknown;
          const list = Array.isArray(raw)
            ? raw
            : raw && typeof raw === "object" && "categories" in raw && Array.isArray((raw as { categories?: unknown[] }).categories)
            ? (raw as { categories: CategoryRecord[] }).categories
            : [];
          if (!cancelled && list.length > 0) {
            setCategories(list as CategoryRecord[]);
            setSelectedCategoryId((prev) => prev || String((list[0] as CategoryRecord).id));
            return true;
          }
        } catch {}
        return false;
      };
      void loadCats().then((ok) => {
        if (!ok && !cancelled) {
          setTimeout(() => {
            void loadCats().finally(() => {
              if (!cancelled) setLoadingCategories(false);
            });
          }, 2000);
        } else if (!cancelled) {
          setLoadingCategories(false);
        }
      });

      // 5. Seller existing ads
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

      // 6. Optional ?ad=<id-or-slug> deep-link (works for ANY visitor, owner or non-owner)
      if (initialAdParam) {
        let preloaded = false;
        try {
          const rawPreload = sessionStorage.getItem("ji_flyer_preload_ad");
          if (rawPreload) {
            const parsedPreload = JSON.parse(rawPreload) as SellerAdRecord;
            if (
              parsedPreload &&
              (String(parsedPreload.id) === String(initialAdParam) ||
                String(parsedPreload.slug || "") === String(initialAdParam))
            ) {
              applyAdToStudio(parsedPreload, parsedUser);
              preloaded = true;
            }
            sessionStorage.removeItem("ji_flyer_preload_ad");
          }
        } catch {}

        if (!preloaded) {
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

  // Persist user's favorite studio preferences automatically
  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      const payload: SavedFlyerPrefs = {
        template,
        aspect,
        fontStyle,
        textAlign,
        photoFilter,
        currencySymbol,
        exportFormat,
        sellerLogoShape,
        logoPlacement,
        logoSize,
        logoBackdrop,
        showSellerShopName,
        titleScale,
        priceScale,
        detailsScale,
        sellerLogoScale,
        platformLogoScale,
      };
      localStorage.setItem(FLYER_PREFS_KEY, JSON.stringify(payload));
    } catch {}
  }, [
    prefsLoaded,
    template,
    aspect,
    fontStyle,
    textAlign,
    photoFilter,
    currencySymbol,
    exportFormat,
    sellerLogoShape,
    logoPlacement,
    logoSize,
    logoBackdrop,
    showSellerShopName,
    titleScale,
    priceScale,
    detailsScale,
    sellerLogoScale,
    platformLogoScale,
  ]);

  // Save & Apply 1-Click Brand Kit (persists custom logo, colors, typography & shop details locally!)
  const handleSaveBrandKit = async () => {
    try {
      const compactLogo =
        sellerLogoSource === "custom" && customSellerLogoUrl
          ? await compressLogoForStorage(customSellerLogoUrl)
          : "";
      const kit: SavedBrandKit = {
        savedAt: Date.now(),
        template,
        aspect,
        fontStyle,
        textAlign,
        themePresetId,
        customAccentColor,
        currencySymbol,
        phoneOnFlyer: phoneOnFlyer.trim(),
        location: location.trim(),
        socialHandle: socialHandle.trim(),
        showSocialHandle,
        sellerLogoSource,
        customSellerLogoDataUrl: compactLogo,
        sellerLogoShape,
        sellerShopName: sellerShopName.trim(),
        showSellerShopName,
        logoPlacement,
        sellerLogoScale,
        platformLogoScale,
        logoBackdrop,
        titleScale,
        priceScale,
        detailsScale,
      };
      localStorage.setItem(BRAND_KIT_KEY, JSON.stringify(kit));
      setSavedBrandKit(kit);
      setBrandKitNotice("Brand Kit saved! Apply it anytime in 1 tap.");
      setTimeout(() => setBrandKitNotice(""), 3200);
    } catch {
      setBrandKitNotice("Could not save Brand Kit (logo file may be too large for browser storage).");
      setTimeout(() => setBrandKitNotice(""), 3500);
    }
  };

  const handleApplyBrandKit = (kit: SavedBrandKit) => {
    setTemplate(kit.template);
    setAspect(kit.aspect);
    setFontStyle(kit.fontStyle);
    setTextAlign(kit.textAlign);
    setThemePresetId(kit.themePresetId);
    setCustomAccentColor(kit.customAccentColor);
    setCurrencySymbol(kit.currencySymbol || "₦");
    if (kit.phoneOnFlyer) setPhoneOnFlyer(kit.phoneOnFlyer);
    if (kit.location) setLocation(kit.location);
    if (kit.socialHandle) setSocialHandle(kit.socialHandle);
    setShowSocialHandle(kit.showSocialHandle);
    if (kit.sellerLogoSource === "custom" && kit.customSellerLogoDataUrl) {
      setCustomSellerLogoUrl(kit.customSellerLogoDataUrl);
      setSellerLogoSource("custom");
    } else if (kit.sellerLogoSource === "profile" && profileLogoCandidate) {
      setSellerLogoSource("profile");
    } else {
      setSellerLogoSource("none");
    }
    setSellerLogoShape(kit.sellerLogoShape);
    if (kit.sellerShopName) setSellerShopName(kit.sellerShopName);
    setShowSellerShopName(kit.showSellerShopName);
    setLogoPlacement(kit.logoPlacement);
    setSellerLogoScale(kit.sellerLogoScale);
    setPlatformLogoScale(Math.max(0.65, Math.min(1.45, kit.platformLogoScale || 1.0)));
    setLogoBackdrop(kit.logoBackdrop);
    setTitleScale(kit.titleScale || 1);
    setPriceScale(kit.priceScale || 1);
    setDetailsScale(kit.detailsScale || 1);
    setBrandKitNotice("Brand Kit applied!");
    setTimeout(() => setBrandKitNotice(""), 2600);
  };

  const handleClearBrandKit = () => {
    try {
      localStorage.removeItem(BRAND_KIT_KEY);
    } catch {}
    setSavedBrandKit(null);
    setBrandKitNotice("Saved Brand Kit cleared.");
    setTimeout(() => setBrandKitNotice(""), 2400);
  };

  // Auto-extract smart color palette whenever main product photo changes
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

  const activeSlotCount =
    photoLayout === "single"
      ? 1
      : photoLayout === "split2"
      ? 2
      : photoLayout === "grid3"
      ? 3
      : photoLayout === "grid4"
      ? 4
      : 5;

  const handlePhotoUpload = (file: File | null | undefined, slot: 0 | 1 | 2 | 3 | 4 = 0) => {
    if (!file) return;
    uploadedFilesRef.current[slot] = file;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const result = reader.result;
      if (slot === 0) {
        setImageDataUrl(result);
        setLinkedAdId(null);
        setSelectedExistingAdId(null);
        setAdGalleryImages([]);
      } else {
        const extraIdx = slot - 1;
        setExtraImages((prev) => {
          const next: [string, string, string, string] = [...prev];
          next[extraIdx] = result;
          return next;
        });
      }
      setSlotTransforms((prev) =>
        prev.map((tr, i) => (i === slot ? { ...DEFAULT_PHOTO_TRANSFORM } : tr))
      );
      setActivePhotoSlot(slot);
    };
    reader.readAsDataURL(file);
  };

  // Multi-photo batch upload (pick 1 to 5 photos at once — auto-picks matching collage!)
  const handleMultiPhotoUpload = (fileList: FileList | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/")).slice(0, 5);
    if (files.length === 0) return;
    if (files.length === 1) {
      handlePhotoUpload(files[0], 0);
      return;
    }

    files.forEach((f, idx) => {
      handlePhotoUpload(f, idx as 0 | 1 | 2 | 3 | 4);
    });

    if (files.length === 2) setPhotoLayout("split2");
    else if (files.length === 3) setPhotoLayout("grid3");
    else if (files.length === 4) setPhotoLayout("grid4");
    else if (files.length >= 5) setPhotoLayout("grid5");
  };

  const handleSwapSlotWithMain = (extraIdx: 0 | 1 | 2 | 3) => {
    const targetUrl = extraImages[extraIdx];
    if (!targetUrl) return;
    const prevMain = imageDataUrl;
    const prevMainFile = uploadedFilesRef.current[0];
    uploadedFilesRef.current[0] = uploadedFilesRef.current[extraIdx + 1];
    uploadedFilesRef.current[extraIdx + 1] = prevMainFile;

    setImageDataUrl(targetUrl);
    setExtraImages((prev) => {
      const next: [string, string, string, string] = [...prev];
      next[extraIdx] = prevMain;
      return next;
    });
    setSlotTransforms((prev) => {
      const next = [...prev];
      const tmp = next[0];
      next[0] = next[extraIdx + 1];
      next[extraIdx + 1] = tmp;
      return next;
    });
    setActivePhotoSlot(0);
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
  const discountPct =
    numericOldPrice > numericPrice && numericPrice > 0
      ? Math.round(((numericOldPrice - numericPrice) / numericOldPrice) * 100)
      : 0;
  const formattedPrice =
    numericPrice > 0 ? `${currencySymbol}${Math.round(numericPrice).toLocaleString("en-NG")}` : "";
  const displayTitle = title.trim() || "Your Product Title";
  const displayLocation = location.trim() || "Nigeria";
  const displayPhone = phoneOnFlyer.trim();

  const adSlug = linkedAdId
    ? slugifyAdTitle(title)
      ? `${slugifyAdTitle(title)}-${linkedAdId}`
      : String(linkedAdId)
    : "";
  const fullShareUrl = linkedAdId
    ? `https://www.ji.africa/ad/${adSlug}`
    : "https://www.ji.africa";
  const shortAdQrUrl = linkedAdId ? `https://ji.africa/ad/${linkedAdId}` : "https://ji.africa";
  const waPhoneDigits = formatWhatsAppDigits(displayPhone);
  const resolvedQrUrl =
    qrMode === "ad" && linkedAdId
      ? shortAdQrUrl
      : waPhoneDigits
      ? `https://wa.me/${waPhoneDigits}`
      : shortAdQrUrl;
  const resolvedQrLabel =
    qrMode === "ad" && linkedAdId
      ? "SCAN TO VIEW"
      : waPhoneDigits
      ? "SCAN TO CHAT"
      : "JI.AFRICA";

  const whatsappCaption = [
    promoTag.trim() ? `✨ *${promoTag.trim().toUpperCase()}*` : "",
    `🔥 *${displayTitle}*`,
    tagline.trim() ? tagline.trim() : "",
    highlights.trim() ? `⭐ ${highlights.trim()}` : "",
    showPrice && numericPrice > 0
      ? `💰 *Price:* ${formattedPrice}${
          numericOldPrice > numericPrice
            ? ` ~(${currencySymbol}${Math.round(numericOldPrice).toLocaleString("en-NG")})~${
                discountPct >= 5 ? ` (-${discountPct}%)` : ""
              }`
            : ""
        }${isNegotiable ? " (Negotiable)" : ""}`
      : "",
    ctaText.trim() ? `✅ ${ctaText.trim()}` : "",
    showLocation && location.trim() ? `📍 *Location:* ${location.trim()}` : "",
    showPhone && displayPhone ? `📞 *Call / WhatsApp:* ${displayPhone}` : "",
    showSocialHandle && socialHandle.trim()
      ? `📲 *Follow:* ${socialHandle.trim().startsWith("@") ? socialHandle.trim() : `@${socialHandle.trim()}`}`
      : "",
    jiTrustBadge ? "🛡️ *JI Trust Escrow Protected*" : "",
    linkedAdId
      ? `🔗 *Order Safely:* ${fullShareUrl}`
      : `✨ *${branding.siteName || "ji.africa"}* — Nigeria's Fast Marketplace`,
  ]
    .filter(Boolean)
    .join("\n");

  const filteredMyAds = useMemo(() => {
    const q = adSearchQuery.trim().toLowerCase();
    if (!q) return myAds;
    return myAds.filter(
      (a) =>
        (a.title || "").toLowerCase().includes(q) ||
        (a.shop_address || "").toLowerCase().includes(q) ||
        String(a.price || "").includes(q)
    );
  }, [myAds, adSearchQuery]);

  const renderConfig = useMemo<FlyerRenderConfig>(
    () => ({
      template,
      aspect,
      fontStyle,
      textAlign,
      photoFilter,
      currencySymbol,
      themePresetId,
      customAccentColor,
      extractedPalette,
      imageUrl: imageDataUrl,
      extraImageUrls: extraImages,
      photoLayout,
      transform: slotTransforms[0] || DEFAULT_PHOTO_TRANSFORM,
      slotTransforms,
      titleScale,
      priceScale,
      detailsScale,
      sellerLogoScale,
      platformLogoScale,
      title,
      tagline,
      highlights,
      promoTag,
      ctaText,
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
      socialHandle,
      showSocialHandle,
      showJiTrust: jiTrustBadge,
      showQrCode,
      qrUrl: resolvedQrUrl,
      qrLabel: resolvedQrLabel,
      showPlatformLogo: true,
      platformSiteName: branding.siteName || "Ji.Africa",
      platformLogoLightUrl: withAssetVersion(branding.logoLightUrl, branding.version),
      platformLogoDarkUrl: withAssetVersion(branding.logoDarkUrl, branding.version),
      platformLinkText: "",
      sellerLogoUrl: resolvedSellerLogoUrl,
      sellerLogoShape,
      sellerShopName,
      showSellerShopName,
      logoPlacement,
      logoSize,
      logoBackdrop,
    }),
    [
      template,
      aspect,
      fontStyle,
      textAlign,
      photoFilter,
      currencySymbol,
      themePresetId,
      customAccentColor,
      extractedPalette,
      imageDataUrl,
      extraImages,
      photoLayout,
      slotTransforms,
      titleScale,
      priceScale,
      detailsScale,
      sellerLogoScale,
      platformLogoScale,
      title,
      tagline,
      highlights,
      promoTag,
      ctaText,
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
      socialHandle,
      showSocialHandle,
      jiTrustBadge,
      showQrCode,
      resolvedQrUrl,
      resolvedQrLabel,
      branding,
      resolvedSellerLogoUrl,
      sellerLogoShape,
      sellerShopName,
      showSellerShopName,
      logoPlacement,
      logoSize,
      logoBackdrop,
    ]
  );

  // Live 60fps canvas rendering (with loading spinner for slow remote product images)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const isRemote = Boolean(
      renderConfig.imageUrl &&
        (renderConfig.imageUrl.startsWith("http://") || renderConfig.imageUrl.startsWith("https://"))
    );
    const loadingTimer = isRemote
      ? window.setTimeout(() => {
          if (!cancelled) setLoadingPreviewImage(true);
        }, 120)
      : null;

    const raf = requestAnimationFrame(() => {
      if (!cancelled) {
        void renderFlyerToCanvas(canvas, renderConfig).finally(() => {
          if (loadingTimer !== null) window.clearTimeout(loadingTimer);
          if (!cancelled) setLoadingPreviewImage(false);
        });
      }
    });
    return () => {
      cancelled = true;
      if (loadingTimer !== null) window.clearTimeout(loadingTimer);
      cancelAnimationFrame(raf);
    };
  }, [renderConfig]);

  // Direct pointer drag-to-pan on preview canvas (moves active photo slot; tapping compact mobile preview expands it instead!)
  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!mobilePreviewExpanded && typeof window !== "undefined" && window.innerWidth < 1024) {
      return;
    }
    const activeSrc = activePhotoSlot === 0 ? imageDataUrl : extraImages[activePhotoSlot - 1];
    if (!activeSrc) return;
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
    updateActiveTransform((prev) => ({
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

  const buildDownloadFilename = useCallback(() => {
    const slug = slugifyAdTitle(title) || "product";
    const ext = exportFormat === "jpg" ? "jpg" : "png";
    return linkedAdId ? `flyer-${slug}-${linkedAdId}.${ext}` : `flyer-${slug}-${aspect}.${ext}`;
  }, [title, linkedAdId, aspect, exportFormat]);

  const triggerDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const mime = exportFormat === "jpg" ? "image/jpeg" : "image/png";
      const dataUrl = exportFormat === "jpg" ? canvas.toDataURL(mime, 0.92) : canvas.toDataURL(mime);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = buildDownloadFilename();
      a.click();
    } catch {
      setStatusMsg(
        "Could not export image due to cross-origin image restriction. Try uploading the photo directly from your device."
      );
    }
  }, [buildDownloadFilename, exportFormat]);

  // Mobile-friendly 1-tap Share (sends actual PNG/JPG image + caption via Web Share API when supported; falls back cleanly to WhatsApp web)
  const handleShareFlyer = async () => {
    const canvas = canvasRef.current;
    const waFallbackUrl = `https://wa.me/?text=${encodeURIComponent(whatsappCaption)}`;

    if (canvas && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setSharingNative(true);
      try {
        const mime = exportFormat === "jpg" ? "image/jpeg" : "image/png";
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), mime, exportFormat === "jpg" ? 0.92 : undefined)
        );
        if (blob) {
          const file = new File([blob], buildDownloadFilename(), { type: mime });
          const shareData: ShareData = {
            title: displayTitle,
            text: whatsappCaption,
            files: [file],
          };
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share(shareData);
            setSharingNative(false);
            return;
          }
        }
      } catch (err) {
        // Ignore user-cancelled share dialog
        if (err instanceof Error && err.name === "AbortError") {
          setSharingNative(false);
          return;
        }
      } finally {
        setSharingNative(false);
      }
    }

    window.open(waFallbackUrl, "_blank", "noopener,noreferrer");
  };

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

    if (title.trim().length < 4 || numericPrice <= 0) {
      setStatusKind("error");
      setStatusMsg(
        "Please enter a Product Title (at least 4 characters) and Price in the Details tab first."
      );
      setMode("editor");
      setActiveTab("details");
      return;
    }

    const chosenCatId = Number(selectedCategoryId || categories[0]?.id || 0);
    if (!chosenCatId) {
      setStatusKind("error");
      setStatusMsg("Please select a Marketplace Category in the Details tab before publishing.");
      setMode("editor");
      setActiveTab("details");
      return;
    }

    const userRole = String(user?.role || "user").toLowerCase();
    const isStaff = ["super_admin", "admin", "moderator", "country_manager"].includes(userRole);
    if (turnstileRequired && !isStaff && !turnstileToken) {
      setStatusKind("error");
      setStatusMsg("Please complete the Cloudflare security check below before publishing your ad.");
      return;
    }

    const dataUrlToBlob = (dataUrl: string): Blob | null => {
      try {
        const parts = dataUrl.split(",");
        if (parts.length !== 2) return null;
        const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
        const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
        const binary = atob(parts[1]);
        const bytes = new Uint8Array(binary.length);
        for (let idx = 0; idx < binary.length; idx++) {
          bytes[idx] = binary.charCodeAt(idx);
        }
        return new Blob([bytes], { type: mime });
      } catch {
        return null;
      }
    };

    setPublishingAndDownloading(true);
    setStatusMsg("");
    setStatusKind("info");
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("price", String(numericPrice));
      formData.append("category_id", String(chosenCatId));
      formData.append("condition", condition);
      formData.append(
        "description",
        `${title.trim()}${tagline.trim() ? ` — ${tagline.trim()}` : ""}. Available in ${displayLocation}. Contact ${displayPhone || user.phone || "seller"}.`
      );
      formData.append("shop_address", displayLocation);
      formData.append("is_negotiable", isNegotiable ? "true" : "false");
      formData.append("ji_trust_enabled", jiTrustBadge ? "true" : "false");
      if (turnstileToken) {
        formData.append("turnstile_token", turnstileToken);
      }

      // Attach up to 5 real uploaded File objects directly (zero MIME/CSP issues); fall back cleanly to dataURL or canvas PNG
      const rawSources = [imageDataUrl, ...extraImages];
      let attachedFiles = 0;
      for (let i = 0; i < 5 && attachedFiles < 5; i++) {
        const rawFile = uploadedFilesRef.current[i];
        const src = rawSources[i];
        if (rawFile && src) {
          formData.append("images", rawFile, rawFile.name || `flyer-product-${i + 1}.jpg`);
          attachedFiles += 1;
          continue;
        }
        if (!src) continue;
        if (src.startsWith("data:")) {
          const b = dataUrlToBlob(src);
          if (b && b.size > 0) {
            const ext = b.type.includes("png") ? "png" : b.type.includes("webp") ? "webp" : "jpg";
            formData.append("images", b, `flyer-product-${i + 1}.${ext}`);
            attachedFiles += 1;
          }
        } else {
          try {
            const blobRes = await fetch(src);
            if (blobRes.ok) {
              const blob = await blobRes.blob();
              if (blob.size > 0) {
                formData.append("images", blob, `flyer-product-${i + 1}.jpg`);
                attachedFiles += 1;
              }
            }
          } catch {}
        }
      }
      if (attachedFiles === 0 && canvasRef.current) {
        const canvasBlob = await new Promise<Blob | null>((resolve) =>
          canvasRef.current?.toBlob((b) => resolve(b), "image/jpeg", 0.92)
        );
        if (canvasBlob && canvasBlob.size > 0) {
          formData.append("images", canvasBlob, "ji-africa-flyer.jpg");
        }
      }

      const res = await fetch(`${API_URL}/ads`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as {
        adId?: number;
        slug?: string;
        error?: string;
        flagged?: boolean;
      };
      if (res.ok && data.adId) {
        const newId = Number(data.adId);
        setLinkedAdId(newId);
        setTurnstileToken("");
        setTurnstileResetKey((k) => k + 1);
        setStatusKind("success");
        setStatusMsg(
          data.flagged
            ? `Ad #${newId} submitted for admin review & downloading your flyer!`
            : `Published live to ji.africa/ad/${data.slug || newId} & downloading your flyer!`
        );
        setTimeout(() => triggerDownload(), 300);
      } else {
        setTurnstileToken("");
        setTurnstileResetKey((k) => k + 1);
        setStatusKind("error");
        setStatusMsg(
          data.error || "Could not publish ad. Please check your details and try again."
        );
      }
    } catch {
      setTurnstileToken("");
      setTurnstileResetKey((k) => k + 1);
      setStatusKind("error");
      setStatusMsg("Network error publishing ad. Please try again.");
    } finally {
      setPublishingAndDownloading(false);
    }
  };

  const activePalette = resolveActivePalette(renderConfig);
  const aspectMeta = FLYER_ASPECT_DIMENSIONS[aspect];

  return (
    <div className="max-w-6xl mx-auto space-y-3 sm:space-y-4 pb-28 md:pb-14">
      {/* Slim Compact Studio Header (single row on phones) */}
      <div className="flex items-center justify-between gap-2 pt-0.5 sm:pt-1">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-brand-orange transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <span className="text-gray-300 dark:text-neutral-700">|</span>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-xl font-black text-gray-900 dark:text-neutral-100 flex items-center gap-1.5 truncate">
              <Sparkles className="w-4 h-4 text-brand-orange shrink-0" />
              <span className="sm:hidden">Flyer Studio</span>
              <span className="hidden sm:inline">Free WhatsApp &amp; Social Flyer Studio</span>
            </h1>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 bg-orange-50 dark:bg-brand-orange/15 text-brand-orange border border-orange-200 dark:border-brand-orange/30 px-3 py-1 rounded-full text-[11px] font-black shrink-0">
          100% Free • HD Flyer Studio
        </span>
      </div>

      {/* Main 2-Column Studio (Mobile: compact sticky preview dock above thumb-friendly editor) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
        {/* LEFT 7 COLS: Unified Editing Card (Integrated Studio Editor / My Existing Ads Switcher) */}
        <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden">
          {/* Primary Top Switcher INSIDE Editing Block — Impossible to miss! */}
          <div className="p-2.5 sm:p-3 bg-gray-950 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex bg-white/10 p-1 rounded-xl border border-white/10 gap-1">
              <button
                type="button"
                onClick={() => setMode("editor")}
                className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === "editor"
                    ? "bg-brand-orange text-white shadow"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Studio Editor
              </button>
              <button
                type="button"
                onClick={() => setMode("existing")}
                className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === "existing"
                    ? "bg-brand-orange text-white shadow"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                My Existing Ads
                {myAds.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      mode === "existing"
                        ? "bg-white/25 text-white"
                        : "bg-brand-orange/90 text-white"
                    }`}
                  >
                    {myAds.length}
                  </span>
                )}
              </button>
            </div>

            {linkedAdId && mode === "editor" && (
              <span className="text-[11px] font-bold text-amber-300 inline-flex items-center gap-1 px-2">
                Linked to Ad #{linkedAdId}
                <button
                  type="button"
                  onClick={() => {
                    setLinkedAdId(null);
                    setSelectedExistingAdId(null);
                  }}
                  title="Detach from ad"
                  className="text-gray-400 hover:text-white ml-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>

          {/* MODE A: MY EXISTING ADS PICKER (Right inside editing card!) */}
          {mode === "existing" && (
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-gray-900 dark:text-neutral-100">
                    Load Any of Your Adverts Into the Studio
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Tap a listing to import its photos, price, location, and phone automatically.
                  </p>
                </div>
                {myAds.length > 4 && (
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={adSearchQuery}
                      onChange={(e) => setAdSearchQuery(e.target.value)}
                      placeholder="Filter my ads..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-950 outline-none focus:border-brand-orange"
                    />
                  </div>
                )}
              </div>

              {!user ? (
                <div className="bg-orange-50 dark:bg-neutral-800 border border-orange-200 dark:border-neutral-700 rounded-xl p-6 text-center space-y-3">
                  <p className="text-xs font-bold text-gray-800 dark:text-neutral-200">
                    Log in to pick from your posted ji.africa ads, or switch to Studio Editor to create a flyer right now with zero login.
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
                      onClick={() => setMode("editor")}
                      className="px-4 py-2 bg-white border border-gray-200 text-gray-800 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Create Without Login
                    </button>
                  </div>
                </div>
              ) : loadingMyAds ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
                </div>
              ) : myAds.length === 0 ? (
                <div className="bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl p-6 text-center space-y-2.5">
                  <p className="text-xs font-bold text-gray-700 dark:text-neutral-200">
                    You haven&apos;t posted any adverts yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode("editor")}
                    className="px-4 py-2 bg-brand-orange text-white rounded-lg text-xs font-black cursor-pointer"
                  >
                    Create a New Product Flyer
                  </button>
                </div>
              ) : filteredMyAds.length === 0 ? (
                <p className="text-xs text-gray-500 py-8 text-center">
                  No listings match &ldquo;{adSearchQuery}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {filteredMyAds.map((ad) => {
                    const imgs = getAllImages(ad.image);
                    return (
                      <button
                        key={ad.id}
                        type="button"
                        onClick={() => {
                          applyAdToStudio(ad, user);
                          setMode("editor");
                          setActiveTab("photo");
                        }}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          selectedExistingAdId === Number(ad.id)
                            ? "border-brand-orange bg-orange-50/70 dark:bg-brand-orange/15 ring-2 ring-brand-orange/20"
                            : "border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                        }`}
                      >
                        <div className="relative shrink-0">
                          <img
                            src={imgs[0] || "https://placehold.co/90x90?text=Ad"}
                            alt={ad.title}
                            className="w-14 h-14 rounded-lg object-cover bg-gray-100"
                          />
                          {imgs.length > 1 && (
                            <span className="absolute -bottom-1 -right-1 bg-gray-900/90 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                              {imgs.length} pics
                            </span>
                          )}
                        </div>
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
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MODE B: STUDIO EDITOR (4 Clean Thumb-Friendly Tabs) */}
          {mode === "editor" && (
            <>
              <div className="grid grid-cols-4 border-b border-gray-200 dark:border-neutral-800 bg-gray-50/80 dark:bg-neutral-950 p-1 sm:p-1.5 gap-1">
                {(
                  [
                    { id: "photo", label: "Photo & Crop", shortLabel: "Photo", icon: <Crop className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> },
                    { id: "details", label: "Details", shortLabel: "Details", icon: <Tag className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> },
                    { id: "style", label: "Style & Colors", shortLabel: "Style", icon: <Palette className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> },
                    { id: "brand", label: "Logo & Brand", shortLabel: "Brand", icon: <Store className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`py-2 sm:py-2.5 px-1 sm:px-2 rounded-xl text-[10.5px] sm:text-xs font-black flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition cursor-pointer ${
                      activeTab === t.id
                        ? "bg-white dark:bg-neutral-800 text-brand-orange shadow-xs border border-orange-200/80 dark:border-brand-orange/30"
                        : "text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
                    }`}
                  >
                    {t.icon}
                    <span className="sm:hidden leading-tight">{t.shortLabel}</span>
                    <span className="hidden sm:inline truncate">{t.label}</span>
                  </button>
                ))}
              </div>

              <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-5">
                {/* TAB 1: PHOTO, COLLAGE & CROP */}
                {activeTab === "photo" && (
                  <div className="space-y-4 sm:space-y-5">
                    {/* STEP 1 FIRST: Upload Photo / Pick from My Ads / Try Sample Preview */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] font-black uppercase tracking-wider text-gray-500">
                          1. Choose Product Photo
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!imageDataUrl && (
                            <button
                              type="button"
                              onClick={handleLoadSampleFlyer}
                              className="min-h-[36px] text-[11px] font-extrabold text-gray-700 dark:text-neutral-200 hover:text-brand-orange px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 transition cursor-pointer"
                            >
                              Try Sample Preview
                            </button>
                          )}
                          {(user || myAds.length > 0) && (
                            <button
                              type="button"
                              onClick={() => setMode("existing")}
                              className="min-h-[36px] text-[11px] font-extrabold text-brand-orange hover:bg-orange-100/80 dark:hover:bg-brand-orange/20 px-2.5 py-1.5 rounded-lg bg-orange-50 dark:bg-brand-orange/15 border border-orange-200/80 dark:border-brand-orange/30 transition cursor-pointer"
                            >
                              {myAds.length > 0 ? `Pick from My Ads (${myAds.length})` : "Pick from My Ads"} &rarr;
                            </button>
                          )}
                        </div>
                      </div>

                      <label
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleMultiPhotoUpload(e.dataTransfer.files);
                        }}
                        className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full py-4 px-4 border-2 border-dashed border-orange-300 dark:border-brand-orange/40 hover:border-brand-orange rounded-2xl bg-orange-50/40 dark:bg-neutral-800/60 cursor-pointer transition text-center"
                      >
                        <Upload className="w-5 h-5 text-brand-orange shrink-0" />
                        <div>
                          <span className="text-xs font-black text-gray-800 dark:text-neutral-100 block">
                            {imageDataUrl
                              ? photoLayout === "single"
                                ? "Change Product Photo (or select up to 5 for collage)"
                                : "Change Main Photo (or select up to 5 photos at once)"
                              : "Tap or Drop Product Photo Here (1 to 5 Photos)"}
                          </span>
                          <span className="text-[11px] text-gray-500">
                            Colors auto-match your photo • Selecting 2–5 photos builds a collage automatically
                          </span>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handleMultiPhotoUpload(e.target.files)}
                        />
                      </label>

                      {/* Progressive Multi-Photo Collage Layout Toggle (keeps Step 1 simple for 1-photo flyers!) */}
                      <div className="rounded-xl border border-gray-200/80 dark:border-neutral-700 bg-gray-50/60 dark:bg-neutral-800/40 p-2.5 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => setShowCollageLayouts((v) => !v)}
                          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="text-[11px] font-black text-gray-700 dark:text-neutral-200 flex items-center gap-1.5">
                            <LayoutGrid className="w-3.5 h-3.5 text-brand-orange" />
                            Collage Layout:{" "}
                            <span className="text-brand-orange">
                              {photoLayout === "single"
                                ? "1 Photo (Default)"
                                : photoLayout === "split2"
                                ? "2 Split"
                                : photoLayout === "grid3"
                                ? "3 Grid"
                                : photoLayout === "grid4"
                                ? "4 Grid (2×2)"
                                : photoLayout === "grid5"
                                ? "5 Mosaic (2+3)"
                                : "5 Hero + 4"}
                            </span>
                          </span>
                          <span className="text-[10.5px] font-bold text-gray-500 shrink-0">
                            {showCollageLayouts || photoLayout !== "single" ? "Hide layouts" : "Make multi-photo collage ▾"}
                          </span>
                        </button>

                        {(showCollageLayouts || photoLayout !== "single") && (
                          <div className="grid grid-cols-3 gap-2 pt-1">
                            {(
                              [
                                { id: "single", label: "1 Photo" },
                                { id: "split2", label: "2 Split" },
                                { id: "grid3", label: "3 Grid" },
                                { id: "grid4", label: "4 Grid (2×2)" },
                                { id: "grid5", label: "5 Mosaic (2+3)" },
                                { id: "grid5hero", label: "5 Hero + 4" },
                              ] as const
                            ).map((lay) => (
                              <button
                                key={lay.id}
                                type="button"
                                onClick={() => {
                                  setPhotoLayout(lay.id);
                                  const maxSlot =
                                    lay.id === "single"
                                      ? 0
                                      : lay.id === "split2"
                                      ? 1
                                      : lay.id === "grid3"
                                      ? 2
                                      : lay.id === "grid4"
                                      ? 3
                                      : 4;
                                  if (activePhotoSlot > maxSlot) setActivePhotoSlot(0);
                                }}
                                className={`min-h-[38px] py-2 px-2 rounded-xl border text-[11.5px] font-bold transition cursor-pointer ${
                                  photoLayout === lay.id
                                    ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange text-brand-orange ring-1 ring-brand-orange/20"
                                    : "bg-white dark:bg-neutral-900 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 hover:border-brand-orange/50"
                                }`}
                              >
                                {lay.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Extra Photo Slots (Photos 2 through 5 depending on active layout) */}
                      {activeSlotCount > 1 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {(Array.from({ length: activeSlotCount - 1 }, (_, i) => i + 1) as Array<1 | 2 | 3 | 4>).map(
                            (slot) => {
                              const extraIdx = (slot - 1) as 0 | 1 | 2 | 3;
                              const currentVal = extraImages[extraIdx];
                              const isEditingSlot = activePhotoSlot === slot;
                              return (
                                <div
                                  key={slot}
                                  className={`relative flex items-center gap-2.5 p-2.5 rounded-xl border transition ${
                                    isEditingSlot
                                      ? "border-brand-orange bg-orange-50/60 dark:bg-brand-orange/10 ring-1 ring-brand-orange/25"
                                      : "border-dashed border-gray-300 dark:border-neutral-700 bg-gray-50/70 dark:bg-neutral-800/50"
                                  }`}
                                >
                                  {currentVal ? (
                                    <img
                                      src={currentVal}
                                      alt={`Photo ${slot + 1}`}
                                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-gray-200"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 flex items-center justify-center shrink-0">
                                      <Upload className="w-4 h-4 text-gray-400" />
                                    </div>
                                  )}
                                  <label className="min-w-0 flex-1 cursor-pointer">
                                    <span className="text-xs font-extrabold text-gray-800 dark:text-neutral-200 block truncate">
                                      {currentVal ? `Photo ${slot + 1}` : `Add Photo ${slot + 1}`}
                                    </span>
                                    <span className="text-[10px] text-gray-500">
                                      {currentVal ? "Tap to replace" : "Tap to upload"}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => handlePhotoUpload(e.target.files?.[0], slot)}
                                    />
                                  </label>
                                  {currentVal && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setActivePhotoSlot(slot)}
                                        title={`Crop / zoom Photo ${slot + 1}`}
                                        className={`px-1.5 py-1 rounded-md text-[10px] font-black cursor-pointer ${
                                          isEditingSlot
                                            ? "bg-brand-orange text-white"
                                            : "bg-white dark:bg-neutral-900 text-gray-700 dark:text-neutral-300 border border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                                        }`}
                                      >
                                        Crop
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSwapSlotWithMain(extraIdx)}
                                        title="Swap with Main Photo 1"
                                        className="px-1.5 py-1 rounded-md text-[10px] font-bold bg-white dark:bg-neutral-900 text-gray-600 dark:text-neutral-300 border border-gray-200 dark:border-neutral-700 hover:border-brand-orange cursor-pointer"
                                      >
                                        Main
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          uploadedFilesRef.current[slot] = null;
                                          setExtraImages((prev) => {
                                            const next: [string, string, string, string] = [...prev];
                                            next[extraIdx] = "";
                                            return next;
                                          });
                                          if (activePhotoSlot === slot) setActivePhotoSlot(0);
                                        }}
                                        title="Remove photo"
                                        className="p-1 rounded-lg text-gray-400 hover:text-red-500 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            }
                          )}
                        </div>
                      )}

                      {/* Quick Gallery Switcher when loaded from a multi-image Ad */}
                      {adGalleryImages.length > 1 && (
                        <div className="p-3 rounded-xl bg-gray-50 dark:bg-neutral-800/60 border border-gray-200/80 dark:border-neutral-700 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-black text-gray-600 dark:text-neutral-300 uppercase tracking-wider">
                              Ad Gallery ({adGalleryImages.length} photos — click to set main)
                            </span>
                            {adGalleryImages.length >= 2 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const count = Math.min(5, adGalleryImages.length);
                                  setImageDataUrl(adGalleryImages[0] || "");
                                  setExtraImages([
                                    adGalleryImages[1] || "",
                                    adGalleryImages[2] || "",
                                    adGalleryImages[3] || "",
                                    adGalleryImages[4] || "",
                                  ]);
                                  setPhotoLayout(
                                    count === 2
                                      ? "split2"
                                      : count === 3
                                      ? "grid3"
                                      : count === 4
                                      ? "grid4"
                                      : "grid5"
                                  );
                                }}
                                className="text-[10.5px] font-black text-brand-orange hover:underline cursor-pointer shrink-0"
                              >
                                Use all {Math.min(5, adGalleryImages.length)} in collage
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                            {adGalleryImages.map((imgUrl, idx) => (
                              <button
                                key={`${imgUrl}-${idx}`}
                                type="button"
                                onClick={() => {
                                  setImageDataUrl(imgUrl);
                                  const others = adGalleryImages.filter((u) => u !== imgUrl);
                                  setExtraImages([
                                    others[0] || "",
                                    others[1] || "",
                                    others[2] || "",
                                    others[3] || "",
                                  ]);
                                  resetAllSlotTransforms();
                                }}
                                className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                                  imageDataUrl === imgUrl
                                    ? "border-brand-orange ring-2 ring-brand-orange/30"
                                    : "border-transparent hover:border-gray-300"
                                }`}
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Gallery ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Active Collage Photo Selector + Fit vs Fill + Rotate + Reset */}
                    <div className="space-y-3 pt-1">
                      {activeSlotCount > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-100/80 dark:bg-neutral-800/80 border border-gray-200/80 dark:border-neutral-700">
                          <span className="text-[10.5px] font-black uppercase tracking-wide text-gray-600 dark:text-neutral-300">
                            Adjusting Crop For:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {(Array.from({ length: activeSlotCount }, (_, i) => i) as Array<0 | 1 | 2 | 3 | 4>).map(
                              (idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setActivePhotoSlot(idx)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition cursor-pointer ${
                                    activePhotoSlot === idx
                                      ? "bg-brand-orange text-white shadow-2xs"
                                      : "bg-white dark:bg-neutral-900 text-gray-600 dark:text-neutral-300 border border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                                  }`}
                                >
                                  Photo {idx + 1}
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-black uppercase tracking-wider text-gray-500">
                          Framing &amp; Crop Mode {activeSlotCount > 1 ? `(Photo ${activePhotoSlot + 1})` : ""}
                        </label>
                        <button
                          type="button"
                          onClick={() => updateActiveTransform({ ...DEFAULT_PHOTO_TRANSFORM })}
                          className="text-[11px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset Framing
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => updateActiveTransform((p) => ({ ...p, fitMode: "cover" }))}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                            transform.fitMode === "cover"
                              ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange text-brand-orange"
                              : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                          }`}
                        >
                          <Maximize2 className="w-3.5 h-3.5" /> Fill Frame
                        </button>
                        <button
                          type="button"
                          onClick={() => updateActiveTransform((p) => ({ ...p, fitMode: "contain" }))}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                            transform.fitMode === "contain"
                              ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange text-brand-orange"
                              : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                          }`}
                        >
                          <Minimize2 className="w-3.5 h-3.5" /> Fit Whole
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveTransform((p) => ({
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

                    {/* 1-Tap Studio Photo Filters */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-black uppercase tracking-wider text-gray-500">
                          1-Tap Photo Studio Filter
                        </label>
                        {photoFilter !== "none" && (
                          <button
                            type="button"
                            onClick={() => setPhotoFilter("none")}
                            className="text-[10.5px] font-bold text-gray-400 hover:text-brand-orange cursor-pointer"
                          >
                            Reset Filter
                          </button>
                        )}
                      </div>
                      <div className="flex overflow-x-auto pb-1 sm:pb-0 sm:grid sm:grid-cols-6 gap-1.5 -mx-0.5 px-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                        {FLYER_PHOTO_FILTERS.map((flt) => {
                          const active = photoFilter === flt.id;
                          return (
                            <button
                              key={flt.id}
                              type="button"
                              onClick={() => setPhotoFilter(flt.id)}
                              className={`shrink-0 min-w-[84px] sm:min-w-0 sm:w-auto px-2 py-1.5 sm:p-1.5 rounded-xl border text-center transition cursor-pointer ${
                                active
                                  ? "border-brand-orange bg-orange-50/70 dark:bg-brand-orange/15 ring-1 ring-brand-orange/25"
                                  : "border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-brand-orange/60"
                              }`}
                            >
                              <div
                                className={`h-5 w-full rounded-md bg-gradient-to-r ${flt.swatchClass} border border-black/10 mb-1`}
                              />
                              <span className="text-[10px] font-extrabold text-gray-800 dark:text-neutral-200 block whitespace-nowrap sm:truncate">
                                {flt.label}
                              </span>
                            </button>
                          );
                        })}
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
                            updateActiveTransform((p) => ({ ...p, zoom: parseFloat(e.target.value) }))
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
                              updateActiveTransform((p) => ({ ...p, offsetX: parseFloat(e.target.value) }))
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
                              updateActiveTransform((p) => ({ ...p, offsetY: parseFloat(e.target.value) }))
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
                              updateActiveTransform((p) => ({
                                ...p,
                                brightness: parseInt(e.target.value, 10),
                              }))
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
                              updateActiveTransform((p) => ({
                                ...p,
                                contrast: parseInt(e.target.value, 10),
                              }))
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
                        className="min-h-[42px] px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black transition cursor-pointer"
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
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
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
                          placeholder="e.g. Available in 4 luxury colors • Ready to ship"
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase mb-1">
                          <span>Quick Specs / Highlights Chips (Optional)</span>
                          <span className="text-[10px] font-semibold normal-case text-gray-400">
                            Separate up to 4 with commas
                          </span>
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={highlights}
                          onChange={(e) => setHighlights(e.target.value)}
                          placeholder="e.g. 256GB, UK Used, Free Delivery, 6-Month Warranty"
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
                        />
                      </div>

                      {!linkedAdId && (
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Marketplace Category (for publishing ad)
                          </label>
                          <select
                            value={selectedCategoryId || String(categories[0]?.id || "")}
                            onChange={(e) => setSelectedCategoryId(e.target.value)}
                            disabled={loadingCategories && categories.length === 0}
                            className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm outline-none focus:border-brand-orange"
                          >
                            {categories.length === 0 ? (
                              <option value="">
                                {loadingCategories ? "Loading categories..." : "Categories unavailable — retry"}
                              </option>
                            ) : (
                              categories.map((cat) => (
                                <option key={cat.id} value={String(cat.id)}>
                                  {cat.name}
                                </option>
                              ))
                            )}
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase mb-1">
                          <span>Price ({currencySymbol})</span>
                          <select
                            aria-label="Currency"
                            value={currencySymbol}
                            onChange={(e) => setCurrencySymbol(e.target.value as FlyerCurrencySymbol)}
                            className="text-[10px] font-black text-brand-orange bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900 rounded-md px-1.5 py-0.5 outline-none cursor-pointer"
                          >
                            {FLYER_CURRENCY_OPTIONS.map((opt) => (
                              <option key={opt.symbol} value={opt.symbol}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={price}
                          onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))}
                          placeholder="e.g. 15000"
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm font-bold outline-none focus:border-brand-orange"
                        />
                      </div>

                      <div>
                        <label className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase mb-1">
                          <span>Old / Was Price</span>
                          {discountPct >= 5 && discountPct <= 95 && (
                            <span className="text-[10px] font-black text-emerald-600">
                              Auto -{discountPct}% badge
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={oldPrice}
                          onChange={(e) => setOldPrice(e.target.value.replace(/[^0-9]/g, ""))}
                          placeholder="e.g. 20000"
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                          Phone / WhatsApp on Flyer
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            value={phoneOnFlyer}
                            onChange={(e) => {
                              setPhoneOnFlyer(e.target.value);
                              setIsResellerPhonePrefill(false);
                            }}
                            placeholder="e.g. 0801 234 5678"
                            className="w-full pl-9 pr-3 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
                          />
                        </div>
                        {isResellerPhonePrefill && linkedAdId && (
                          <p className="text-[10.5px] text-gray-500 dark:text-neutral-400 mt-1">
                            Pre-filled with your phone so buyers contact you directly.
                          </p>
                        )}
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
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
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
                          Promo Eyebrow (Optional)
                        </label>
                        <input
                          type="text"
                          maxLength={32}
                          value={promoTag}
                          onChange={(e) => setPromoTag(e.target.value)}
                          placeholder="e.g. New Arrival, Flash Sale"
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase mb-1">
                          <span>Instagram / TikTok Handle (Optional)</span>
                          <span className="text-[10px] font-semibold normal-case text-gray-400">
                            Dedicated line in flyer footer
                          </span>
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={socialHandle}
                          onChange={(e) => setSocialHandle(e.target.value)}
                          placeholder="e.g. @salmahijabs"
                          className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-base sm:text-sm outline-none focus:border-brand-orange"
                        />
                      </div>
                    </div>

                    {/* Quick Promo Eyebrow Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase text-gray-400 mr-1">
                        Promo Tag:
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

                    {/* Quick Call-to-Action / Delivery Line Chips */}
                    <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-neutral-800">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                          Quick Action / Delivery Pill (Optional)
                        </label>
                        {ctaText && (
                          <button
                            type="button"
                            onClick={() => setCtaText("")}
                            className="text-[10px] font-bold text-gray-400 hover:text-brand-orange cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {CTA_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCtaText((prev) => (prev === preset ? "" : preset))}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                              ctaText === preset
                                ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                                : "bg-gray-50 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Clean Show / Hide Element Toggles */}
                    <div className="pt-3 border-t border-gray-100 dark:border-neutral-800">
                      <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2">
                        Show / Hide Elements on Flyer
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: "Price", checked: showPrice, set: setShowPrice },
                          { label: "Negotiable", checked: isNegotiable, set: setIsNegotiable },
                          { label: "Phone", checked: showPhone, set: setShowPhone },
                          { label: "Location", checked: showLocation, set: setShowLocation },
                          { label: "Condition", checked: showCondition, set: setShowCondition },
                          { label: "Social @handle", checked: showSocialHandle, set: setShowSocialHandle },
                          { label: "JI Trust Badge", checked: jiTrustBadge, set: setJiTrustBadge },
                          { label: "Scan QR Code", checked: showQrCode, set: setShowQrCode },
                        ].map((opt) => (
                          <label
                            key={opt.label}
                            className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/80 dark:border-neutral-700 text-[11.5px] font-bold text-gray-700 dark:text-neutral-200 cursor-pointer"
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

                      {showQrCode && (
                        <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-50/70 dark:bg-neutral-800 border border-emerald-200/80 dark:border-neutral-700 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1.5">
                            <QrCode className="w-3.5 h-3.5" />
                            QR scans to:{" "}
                            <span className="font-mono text-[10.5px]">{resolvedQrUrl}</span>
                          </span>
                          {linkedAdId && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setQrMode("whatsapp")}
                                className={`px-2 py-0.5 rounded-md font-bold text-[10px] cursor-pointer ${
                                  qrMode === "whatsapp"
                                    ? "bg-emerald-700 text-white"
                                    : "bg-white text-gray-700 border border-gray-200"
                                }`}
                              >
                                WhatsApp
                              </button>
                              <button
                                type="button"
                                onClick={() => setQrMode("ad")}
                                className={`px-2 py-0.5 rounded-md font-bold text-[10px] cursor-pointer ${
                                  qrMode === "ad"
                                    ? "bg-emerald-700 text-white"
                                    : "bg-white text-gray-700 border border-gray-200"
                                }`}
                              >
                                Ad Link
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setActiveTab("style")}
                        className="min-h-[42px] px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black transition cursor-pointer"
                      >
                        Next: Style &amp; Colors &rarr;
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 3: STYLE & COLORS */}
                {activeTab === "style" && (
                  <div className="space-y-5">
                    {/* 8 Modern Templates */}
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                        Layout Style (8 Modern Variations)
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                                className={`h-9 w-full rounded-lg mb-1.5 border border-black/10 ${tpl.previewBg}`}
                              />
                              <p className="text-[11px] font-black text-gray-900 dark:text-neutral-100 leading-tight truncate">
                                {tpl.name}
                              </p>
                              <p className="text-[9.5px] text-gray-500 leading-tight mt-0.5 truncate">
                                {tpl.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Output Aspect Format + Text Alignment */}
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
                              className={`py-2 px-1.5 rounded-xl border text-[11px] font-extrabold transition cursor-pointer ${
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
                          Text Alignment
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTextAlign("left")}
                            className={`py-2 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              textAlign === "left"
                                ? "bg-gray-900 text-white border-gray-900"
                                : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                            }`}
                          >
                            <AlignLeft className="w-3.5 h-3.5" /> Left
                          </button>
                          <button
                            type="button"
                            onClick={() => setTextAlign("center")}
                            className={`py-2 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              textAlign === "center"
                                ? "bg-gray-900 text-white border-gray-900"
                                : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                            }`}
                          >
                            <AlignCenter className="w-3.5 h-3.5" /> Centered
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 5 Curated Designer Fonts */}
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                        <Type className="w-3 h-3 inline mr-1" /> Typography (5 Designer Fonts)
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                        {FLYER_FONT_OPTIONS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setFontStyle(f.id)}
                            className={`py-2 px-2 rounded-xl border text-[11px] transition cursor-pointer truncate ${f.previewClass} ${
                              fontStyle === f.id
                                ? "bg-gray-900 text-white border-gray-900 shadow-2xs"
                                : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 hover:border-brand-orange"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Granular Font Size Sliders */}
                    <div className="p-4 rounded-2xl bg-gray-50/80 dark:bg-neutral-800/50 border border-gray-200/80 dark:border-neutral-700 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-gray-600 dark:text-neutral-300 inline-flex items-center gap-1.5">
                          <Type className="w-3.5 h-3.5 text-brand-orange" /> Font &amp; Text Sizes
                        </span>
                        {(titleScale !== 1 || priceScale !== 1 || detailsScale !== 1) && (
                          <button
                            type="button"
                            onClick={() => {
                              setTitleScale(1);
                              setPriceScale(1);
                              setDetailsScale(1);
                            }}
                            className="text-[10.5px] font-bold text-gray-500 hover:text-brand-orange inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset Sizes
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                            <span>Title Size</span>
                            <span className="text-brand-orange font-black">
                              {Math.round(titleScale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.75}
                            max={1.45}
                            step={0.05}
                            value={titleScale}
                            onChange={(e) => setTitleScale(parseFloat(e.target.value))}
                            className="w-full accent-brand-orange cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                            <span>Price Size</span>
                            <span className="text-brand-orange font-black">
                              {Math.round(priceScale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.75}
                            max={1.45}
                            step={0.05}
                            value={priceScale}
                            onChange={(e) => setPriceScale(parseFloat(e.target.value))}
                            className="w-full accent-brand-orange cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-neutral-300 mb-1">
                            <span>Phone &amp; Details</span>
                            <span className="text-brand-orange font-black">
                              {Math.round(detailsScale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.8}
                            max={1.35}
                            step={0.05}
                            value={detailsScale}
                            onChange={(e) => setDetailsScale(parseFloat(e.target.value))}
                            className="w-full accent-brand-orange cursor-pointer"
                          />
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

                      <div className="mt-3 flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800/60 border border-gray-200 dark:border-neutral-700">
                        <input
                          type="color"
                          value={
                            themePresetId === "custom" ? customAccentColor : activePalette.accent
                          }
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
                        className="min-h-[42px] px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black transition cursor-pointer"
                      >
                        Next: Logo &amp; Brand &rarr;
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 4: LOGO & BRANDING */}
                {activeTab === "brand" && (
                  <div className="space-y-5">
                    {/* 1-Click My Brand Kit (Saves logo, colors, fonts, phone, social handle & sizes!) */}
                    <div className="p-4 rounded-2xl bg-gray-950 text-white space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-black flex items-center gap-1.5">
                            <BookmarkCheck className="w-4 h-4 text-amber-400" />
                            My Brand Kit (10-Second Repeat Flyers)
                          </p>
                          <p className="text-[10.5px] text-gray-300 mt-0.5">
                            Save your shop logo, colors, font, phone &amp; handle once — reuse on future flyers in 1 tap.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleSaveBrandKit()}
                            className="px-3 py-1.5 rounded-lg bg-brand-orange hover:bg-orange-600 text-white text-[11px] font-black transition cursor-pointer"
                          >
                            Save Brand Kit
                          </button>
                          {savedBrandKit && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApplyBrandKit(savedBrandKit)}
                                className="px-3 py-1.5 rounded-lg bg-white text-gray-900 hover:bg-gray-100 text-[11px] font-black transition cursor-pointer"
                              >
                                Apply Kit
                              </button>
                              <button
                                type="button"
                                onClick={handleClearBrandKit}
                                title="Clear saved Brand Kit"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      {brandKitNotice && (
                        <p className="text-[11px] font-bold text-emerald-300">{brandKitNotice}</p>
                      )}
                    </div>

                    {/* Seller's Own Logo Source */}
                    <div className="space-y-3">
                      <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500">
                        Your Shop / Profile Logo
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSellerLogoSource("none");
                            setShowSellerShopName(false);
                          }}
                          className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            sellerLogoSource === "none"
                              ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange text-brand-orange"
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
                              ? "Use your account profile image"
                              : "Log in & upload a Profile Photo in Profile Settings first"
                          }
                          className={`py-2 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            sellerLogoSource === "profile"
                              ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange text-brand-orange"
                              : "bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300"
                          }`}
                        >
                          {profileLogoCandidate && (
                            <img
                              src={profileLogoCandidate}
                              alt="Profile logo"
                              className="w-5 h-5 rounded-full object-cover border border-black/10 shrink-0"
                            />
                          )}
                          <span className="truncate">Profile Logo</span>
                        </button>

                        <label
                          className={`py-2.5 px-2 rounded-xl border text-xs font-bold text-center transition cursor-pointer ${
                            sellerLogoSource === "custom"
                              ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange text-brand-orange"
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

                      {/* Optional Show Shop Name Text Toggle (Strictly Opt-In!) */}
                      <div className="p-3.5 rounded-xl bg-gray-50/80 dark:bg-neutral-800/60 border border-gray-200/80 dark:border-neutral-700 space-y-2.5">
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showSellerShopName}
                            onChange={(e) => setShowSellerShopName(e.target.checked)}
                            className="w-4 h-4 accent-brand-orange"
                          />
                          <span className="text-xs font-bold text-gray-800 dark:text-neutral-200">
                            Display my Shop / Brand Name beside logo
                          </span>
                        </label>
                        {showSellerShopName && (
                          <input
                            type="text"
                            maxLength={28}
                            value={sellerShopName}
                            onChange={(e) => setSellerShopName(e.target.value)}
                            placeholder="e.g. Salma Hijabs"
                            className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-lg text-xs font-bold outline-none focus:border-brand-orange"
                          />
                        )}
                      </div>

                      {/* Logo Placement, Frame & Size Controls (Only shown when seller logo or shop name is active) */}
                      {hasAnySellerBrand && (
                        <div className="space-y-4 p-4 rounded-2xl bg-gray-50/80 dark:bg-neutral-800/50 border border-gray-200 dark:border-neutral-700">
                          <div>
                            <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-2">
                              Where Should Your Logo Appear?
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {LOGO_PLACEMENT_OPTIONS.map((pos) => (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() => setLogoPlacement(pos.id)}
                                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                                    logoPlacement === pos.id
                                      ? "bg-orange-50 dark:bg-brand-orange/15 border-brand-orange ring-1 ring-brand-orange/30"
                                      : "bg-white dark:bg-neutral-900 border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-black text-gray-900 dark:text-neutral-100">
                                      {pos.label}
                                    </span>
                                    {pos.safe && (
                                      <span className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                                        Safe
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[9.5px] text-gray-500 block mt-0.5">
                                    {pos.hint}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200/70 dark:border-neutral-700">
                            {resolvedSellerLogoUrl && (
                              <div>
                                <span className="block text-[10px] font-black uppercase text-gray-500 mb-1.5">
                                  Logo Frame
                                </span>
                                <div className="grid grid-cols-3 gap-1">
                                  {(
                                    [
                                      { id: "circle", label: "Circle" },
                                      { id: "rounded", label: "Rounded" },
                                      { id: "clean", label: "Original" },
                                    ] as const
                                  ).map((sh) => (
                                    <button
                                      key={sh.id}
                                      type="button"
                                      onClick={() => setSellerLogoShape(sh.id)}
                                      className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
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
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[10px] font-black uppercase text-gray-500">
                                  Your Logo Size
                                </span>
                                <span className="text-[10.5px] font-black text-brand-orange">
                                  {Math.round(sellerLogoScale * 100)}%
                                </span>
                              </div>
                              <div className="grid grid-cols-4 gap-1 mb-2">
                                {(
                                  [
                                    { id: "sm", label: "S", scale: 0.75 },
                                    { id: "md", label: "M", scale: 1.0 },
                                    { id: "lg", label: "L", scale: 1.35 },
                                    { id: "xl", label: "XL", scale: 1.65 },
                                  ] as const
                                ).map((sz) => {
                                  const isSelected = Math.abs(sellerLogoScale - sz.scale) < 0.06;
                                  return (
                                    <button
                                      key={sz.id}
                                      type="button"
                                      onClick={() => {
                                        setLogoSize(sz.id === "xl" ? "lg" : sz.id);
                                        setSellerLogoScale(sz.scale);
                                      }}
                                      className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                        isSelected
                                          ? "bg-gray-900 text-white border-gray-900"
                                          : "bg-white dark:bg-neutral-900 text-gray-600 border-gray-200"
                                      }`}
                                    >
                                      {sz.label}
                                    </button>
                                  );
                                })}
                              </div>
                              <input
                                type="range"
                                min={0.6}
                                max={1.85}
                                step={0.05}
                                value={sellerLogoScale}
                                onChange={(e) => setSellerLogoScale(parseFloat(e.target.value))}
                                className="w-full accent-brand-orange cursor-pointer"
                              />
                            </div>
                          </div>

                          {logoPlacement.startsWith("photo-") && (
                            <div className="pt-2 border-t border-gray-200/70 dark:border-neutral-700 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-gray-600 dark:text-neutral-300">
                                Photo Corner Backdrop
                              </span>
                              <div className="flex items-center gap-1">
                                {(
                                  [
                                    { id: "auto", label: "Auto" },
                                    { id: "pill", label: "Frosted Pill" },
                                    { id: "none", label: "Transparent" },
                                  ] as const
                                ).map((bp) => (
                                  <button
                                    key={bp.id}
                                    type="button"
                                    onClick={() => setLogoBackdrop(bp.id)}
                                    className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                                      logoBackdrop === bp.id
                                        ? "bg-gray-900 text-white border-gray-900"
                                        : "bg-white dark:bg-neutral-900 text-gray-600 border-gray-200"
                                    }`}
                                  >
                                    {bp.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Mandatory Live Site Brand Footer (Always uses current live site logo; resizable) */}
                    <div className="p-4 rounded-2xl border border-orange-200/80 dark:border-brand-orange/30 bg-orange-50/40 dark:bg-neutral-800/60 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-black text-gray-900 dark:text-neutral-100 block">
                            Official {branding.siteName || "Ji.Africa"} Footer Brand
                          </span>
                          <span className="text-[11px] text-gray-500 block mt-0.5">
                            Always features the live {branding.siteName || "Ji.Africa"} logo cleanly in the bottom-right footer (no URL clutter).
                          </span>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 shrink-0">
                          <BrandLogo placement="footer" />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-bold text-gray-700 dark:text-neutral-200 mb-1.5">
                          <span>Footer Logo Size</span>
                          <span className="text-brand-orange font-black">
                            {Math.round(platformLogoScale * 100)}%
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 mb-2">
                          {(
                            [
                              { label: "Compact", scale: 0.75 },
                              { label: "Balanced", scale: 1.0 },
                              { label: "Larger", scale: 1.25 },
                            ] as const
                          ).map((preset) => {
                            const active = Math.abs(platformLogoScale - preset.scale) < 0.04;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => setPlatformLogoScale(preset.scale)}
                                className={`py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                                  active
                                    ? "bg-gray-900 text-white border-gray-900"
                                    : "bg-white dark:bg-neutral-900 text-gray-600 border-gray-200 dark:border-neutral-700"
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                        <input
                          type="range"
                          min={0.65}
                          max={1.45}
                          step={0.05}
                          value={platformLogoScale}
                          onChange={(e) => setPlatformLogoScale(parseFloat(e.target.value))}
                          className="w-full accent-brand-orange cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Status Toast & Primary Action Buttons */}
                <div className="pt-4 border-t border-gray-100 dark:border-neutral-800 space-y-2.5">
                  {statusMsg && (
                    <div
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
                        statusKind === "error"
                          ? "bg-red-50 border-red-200 text-red-700"
                          : statusKind === "success"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-orange-50 border-orange-200 text-orange-900"
                      }`}
                    >
                      <span>{statusMsg}</span>
                      {statusKind === "success" && linkedAdId && (
                        <Link
                          href={`/ad/${linkedAdId}`}
                          className="underline font-black text-brand-orange shrink-0"
                        >
                          View Live Ad &rarr;
                        </Link>
                      )}
                    </div>
                  )}

                  {/* Export Format Switcher (HD PNG vs Fast WhatsApp JPG) */}
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-gray-500">
                      Export Format
                    </span>
                    <div className="inline-flex bg-gray-100 dark:bg-neutral-800 p-0.5 rounded-lg border border-gray-200 dark:border-neutral-700">
                      <button
                        type="button"
                        onClick={() => setExportFormat("png")}
                        className={`px-2.5 py-1 rounded-md text-[10.5px] font-black transition cursor-pointer ${
                          exportFormat === "png"
                            ? "bg-white dark:bg-neutral-900 text-gray-900 dark:text-white shadow-2xs"
                            : "text-gray-500 hover:text-gray-800"
                        }`}
                      >
                        HD PNG (Sharpest)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportFormat("jpg")}
                        className={`px-2.5 py-1 rounded-md text-[10.5px] font-black transition cursor-pointer ${
                          exportFormat === "jpg"
                            ? "bg-white dark:bg-neutral-900 text-brand-orange shadow-2xs"
                            : "text-gray-500 hover:text-gray-800"
                        }`}
                      >
                        Fast JPG (WhatsApp)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={triggerDownload}
                      className="py-3 px-4 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      {exportFormat === "jpg" ? "Download Fast JPG" : "Download HD PNG"}
                    </button>
                    <button
                      type="button"
                      disabled={sharingNative}
                      onClick={() => void handleShareFlyer()}
                      className="py-3 px-4 bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
                    >
                      {sharingNative ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Share2 className="w-4 h-4" />
                      )}
                      Share to WhatsApp
                    </button>
                  </div>

                  {!linkedAdId && (
                    <div className="space-y-2">
                      {user &&
                      !["super_admin", "admin", "moderator", "country_manager"].includes(
                        String(user.role || "").toLowerCase()
                      ) ? (
                        <TurnstileWidget
                          action="create_ad"
                          onToken={setTurnstileToken}
                          resetKey={turnstileResetKey}
                        />
                      ) : user ? (
                        <p className="text-[10.5px] text-gray-500 text-center">
                          Staff account detected — Cloudflare anti-bot check bypassed for publishing.
                        </p>
                      ) : null}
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
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* RIGHT 5 COLS: Interactive Sticky Live Preview (Mobile: compact pinned dock while editing, 1-tap Expand!) */}
        <div
          style={
            !mobilePreviewExpanded && mobilePreviewPinned
              ? { top: `${mobileStickyTop}px` }
              : undefined
          }
          className={`order-first lg:order-none lg:col-span-5 ${
            !mobilePreviewExpanded && mobilePreviewPinned ? "sticky z-30" : "relative"
          } lg:sticky lg:top-20 bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 ${
            mobilePreviewExpanded ? "p-3.5 sm:p-5 space-y-3" : "p-3 sm:p-4 lg:p-5 space-y-2.5 lg:space-y-3"
          } shadow-lg lg:shadow-sm ring-1 ring-black/5 dark:ring-white/5 flex flex-col items-center`}
        >
          {/* Desktop Header Row (always visible on lg+, and visible on mobile when expanded) */}
          <div
            className={`w-full items-center justify-between gap-2 ${
              mobilePreviewExpanded ? "flex" : "hidden lg:flex"
            }`}
          >
            <h2 className="text-xs font-black text-gray-800 dark:text-neutral-100 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-brand-orange" />
              Live Preview ({aspectMeta.width}×{aspectMeta.height})
            </h2>
            <div className="flex items-center gap-2.5">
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
              <button
                type="button"
                onClick={() => setMobilePreviewExpanded(false)}
                className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-neutral-800 text-[11px] font-extrabold text-gray-700 dark:text-neutral-200 cursor-pointer"
              >
                <Minimize2 className="w-3 h-3" /> Compact
              </button>
            </div>
          </div>

          {/* Stage Wrapper: Compact Side-by-Side Dock on Mobile (<lg collapsed) | Centered Full Canvas on Mobile Expanded & Desktop */}
          <div
            className={`w-full flex ${
              mobilePreviewExpanded
                ? "flex-col items-center gap-2.5"
                : "flex-row lg:flex-col items-center gap-3"
            }`}
          >
            {/* Interactive Draggable High-DPI Canvas */}
            <div
              onClick={() => {
                if (!mobilePreviewExpanded && typeof window !== "undefined" && window.innerWidth < 1024) {
                  setMobilePreviewExpanded(true);
                }
              }}
              className={`relative shrink-0 ${aspectMeta.ratioClass} rounded-xl lg:rounded-2xl overflow-hidden shadow-lg lg:shadow-xl border border-gray-200 dark:border-neutral-700 bg-gray-950 select-none transition-all ${
                mobilePreviewExpanded
                  ? `w-full ${aspect === "story" ? "max-w-[265px]" : "max-w-[325px]"}`
                  : `${
                      aspect === "story"
                        ? "h-[118px] sm:h-[152px] w-auto lg:h-auto lg:w-full lg:max-w-[265px]"
                        : "h-[110px] sm:h-[142px] w-auto lg:h-auto lg:w-full lg:max-w-[325px]"
                    }`
              }`}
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
              {loadingPreviewImage && (
                <div className="absolute inset-0 bg-gray-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-1.5 text-white pointer-events-none">
                  <Loader2 className="w-5 h-5 animate-spin text-brand-orange" />
                  <span className="text-[10px] font-bold tracking-wide">Loading photo...</span>
                </div>
              )}
              {!imageDataUrl && !loadingPreviewImage && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLoadSampleFlyer();
                  }}
                  className="hidden lg:inline-flex absolute top-[57%] left-1/2 -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-brand-orange hover:bg-orange-700 text-white text-[11px] font-black shadow-lg ring-2 ring-black/25 transition whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1" /> Try Sample Preview
                </button>
              )}
            </div>

            {/* Mobile Compact Quick Action Panel (visible ONLY on <lg when collapsed — thumb-friendly >= 40px tap targets!) */}
            {!mobilePreviewExpanded && (
              <div className="lg:hidden flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-gray-800 dark:text-neutral-100 whitespace-nowrap">
                    Preview
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMobilePreviewPinned((p) => !p)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                        mobilePreviewPinned
                          ? "bg-orange-50 text-brand-orange border-orange-200 dark:bg-brand-orange/15 dark:border-brand-orange/30"
                          : "bg-gray-100 text-gray-600 border-gray-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700"
                      }`}
                    >
                      {mobilePreviewPinned ? "Pinned" : "Pin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobilePreviewExpanded(true)}
                      className="min-h-[40px] px-2.5 py-2 rounded-lg bg-gray-900 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" /> Expand
                    </button>
                  </div>
                </div>

                {/* 1-Tap Mobile Download + WhatsApp Share */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={triggerDownload}
                    className="min-h-[42px] py-2.5 px-2.5 bg-brand-orange active:scale-[0.98] text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>{exportFormat === "jpg" ? "JPG" : "Save"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={sharingNative}
                    onClick={() => void handleShareFlyer()}
                    className="min-h-[42px] py-2.5 px-2.5 bg-[#25D366] active:scale-[0.98] text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
                  >
                    {sharingNative ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>Share</span>
                  </button>
                </div>

                {/* Mobile Quick Format + Copy Caption Row */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {(["story", "post", "square"] as FlyerAspect[]).map((asp) => (
                      <button
                        key={asp}
                        type="button"
                        onClick={() => setAspect(asp)}
                        className={`min-h-[40px] px-2.5 py-2 rounded-lg text-[11px] font-black border transition cursor-pointer ${
                          aspect === asp
                            ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                            : "bg-gray-50 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 border-gray-200 dark:border-neutral-700"
                        }`}
                      >
                        {asp === "story" ? "9:16" : asp === "post" ? "4:5" : "1:1"}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(whatsappCaption);
                      setCopiedCaption(true);
                      setTimeout(() => setCopiedCaption(false), 2200);
                    }}
                    className="min-h-[40px] px-2 text-[11px] font-extrabold text-brand-orange inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCaption ? "Copied" : "Caption"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Above-the-Fold Export CTAs on Desktop & Mobile Expanded */}
          <div
            className={`w-full grid-cols-2 gap-2 ${
              mobilePreviewExpanded ? "grid" : "hidden lg:grid"
            }`}
          >
            <button
              type="button"
              onClick={triggerDownload}
              className="min-h-[42px] py-2.5 px-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{exportFormat === "jpg" ? "Download JPG" : "Download HD PNG"}</span>
            </button>
            <button
              type="button"
              disabled={sharingNative}
              onClick={() => void handleShareFlyer()}
              className="min-h-[42px] py-2.5 px-3 bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60 cursor-pointer"
            >
              {sharingNative ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Share2 className="w-4 h-4 shrink-0" />
              )}
              <span>Share to WhatsApp</span>
            </button>
          </div>

          {/* Quick Zoom & Pan Bar (desktop + mobile expanded) */}
          <div
            className={`w-full items-center justify-between gap-2 text-[11px] text-gray-500 px-1 ${
              mobilePreviewExpanded ? "flex" : "hidden lg:flex"
            }`}
          >
            <span className="inline-flex items-center gap-1 font-semibold">
              <Move className="w-3.5 h-3.5 text-brand-orange" />
              Drag to move {activeSlotCount > 1 ? `Photo ${activePhotoSlot + 1}` : "photo"}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  updateActiveTransform((p) => ({
                    ...p,
                    zoom: Math.max(0.75, +(p.zoom - 0.15).toFixed(2)),
                  }))
                }
                title="Zoom Out"
                className="p-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 hover:bg-orange-50 hover:text-brand-orange transition cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveTransform((p) => ({
                    ...p,
                    zoom: Math.min(3, +(p.zoom + 0.15).toFixed(2)),
                  }))
                }
                title="Zoom In"
                className="p-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 hover:bg-orange-50 hover:text-brand-orange transition cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateActiveTransform({ ...DEFAULT_PHOTO_TRANSFORM })}
                title="Reset Crop & Zoom"
                className="p-1.5 rounded-lg bg-gray-100 dark:bg-neutral-800 hover:bg-orange-50 hover:text-brand-orange transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 1-Tap Quick Style & Format Strip (Mobile compact: horizontal swipeable >= 40px pills! Desktop/Expanded: full wrap) */}
          <div
            className={`w-full pt-1.5 lg:pt-2.5 border-t border-gray-100 dark:border-neutral-800 space-y-2`}
          >
            <div
              className={`gap-1.5 ${
                mobilePreviewExpanded
                  ? "flex flex-wrap justify-center"
                  : "flex overflow-x-auto pb-0.5 lg:pb-0 lg:flex-wrap lg:justify-center"
              }`}
            >
              {TEMPLATE_OPTIONS.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={`shrink-0 min-h-[40px] lg:min-h-0 px-3 lg:px-2.5 py-2 lg:py-1 rounded-lg text-xs lg:text-[10.5px] font-extrabold border transition cursor-pointer ${
                    template === tpl.id
                      ? "bg-brand-orange text-white border-brand-orange"
                      : "bg-gray-50 dark:bg-neutral-800 text-gray-700 dark:text-neutral-300 border-gray-200 dark:border-neutral-700 hover:border-brand-orange"
                  }`}
                >
                  {tpl.shortName}
                </button>
              ))}
            </div>
            <div
              className={`items-center justify-center gap-1.5 ${
                mobilePreviewExpanded ? "flex" : "hidden lg:flex"
              }`}
            >
              {(["story", "post", "square"] as FlyerAspect[]).map((asp) => (
                <button
                  key={asp}
                  type="button"
                  onClick={() => setAspect(asp)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black border transition cursor-pointer ${
                    aspect === asp
                      ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                      : "bg-white dark:bg-neutral-900 text-gray-500 border-gray-200 dark:border-neutral-700 hover:border-gray-400"
                  }`}
                >
                  {FLYER_ASPECT_DIMENSIONS[asp].shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Quick WhatsApp Text Link fallback note (desktop + mobile expanded) */}
          <div
            className={`w-full pt-1 items-center justify-center ${
              mobilePreviewExpanded ? "flex" : "hidden lg:flex"
            }`}
          >
            <a
              href={`https://wa.me/?text=${encodeURIComponent(whatsappCaption)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-gray-400 hover:text-[#25D366] inline-flex items-center gap-1 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Open caption directly in WhatsApp Web
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FreeWhatsAppFlyerPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto py-16 flex flex-col items-center justify-center gap-3 text-gray-500">
          <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
          <p className="text-xs font-bold">Loading Flyer Studio...</p>
        </div>
      }
    >
      <FlyerStudioInner />
    </Suspense>
  );
}
