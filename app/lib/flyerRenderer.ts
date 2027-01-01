"use client";

import { encodeQrMatrix } from "./qrMatrix";

export type FlyerTemplate =
  | "editorial"
  | "boutique"
  | "luxe"
  | "showcase"
  | "gallery"
  | "promo"
  | "split"
  | "poster";

export type FlyerAspect = "story" | "post" | "square";
export type FlyerFontStyle = "modern" | "classic" | "impact" | "luxury" | "rounded";
export type FlyerTextAlign = "left" | "center";
export type FlyerPhotoFilter = "none" | "studio" | "warm" | "vivid" | "soft" | "bw";
export type FlyerCurrencySymbol = "₦" | "GH₵" | "KSh" | "R" | "$" | "£";
export type FlyerFitMode = "cover" | "contain";
export type FlyerPhotoLayout =
  | "single"
  | "split2"
  | "grid3"
  | "grid4"
  | "grid5"
  | "grid5hero";
export type SellerLogoShape = "clean" | "rounded" | "circle";
export type LogoPlacement =
  | "footer-right"
  | "header-bar"
  | "photo-tl"
  | "photo-tr"
  | "photo-bl"
  | "photo-br";
export type LogoSize = "sm" | "md" | "lg";
export type LogoBackdrop = "auto" | "pill" | "none";

export const FLYER_PHOTO_FILTERS: Array<{
  id: FlyerPhotoFilter;
  label: string;
  cssFilter: string;
  swatchClass: string;
}> = [
  { id: "none", label: "Original", cssFilter: "", swatchClass: "from-gray-200 to-gray-300" },
  {
    id: "studio",
    label: "Studio Crisp",
    cssFilter: "brightness(106%) contrast(112%) saturate(108%)",
    swatchClass: "from-sky-100 to-white",
  },
  {
    id: "warm",
    label: "Warm Glow",
    cssFilter: "brightness(105%) contrast(104%) saturate(116%) sepia(14%)",
    swatchClass: "from-amber-200 to-orange-100",
  },
  {
    id: "vivid",
    label: "Vivid Pop",
    cssFilter: "brightness(103%) contrast(115%) saturate(132%)",
    swatchClass: "from-rose-400 to-amber-300",
  },
  {
    id: "soft",
    label: "Soft Pastel",
    cssFilter: "brightness(108%) contrast(94%) saturate(88%)",
    swatchClass: "from-pink-100 to-indigo-100",
  },
  {
    id: "bw",
    label: "Editorial B&W",
    cssFilter: "grayscale(100%) contrast(120%) brightness(104%)",
    swatchClass: "from-gray-900 to-gray-400",
  },
];

export const FLYER_FONT_OPTIONS: Array<{
  id: FlyerFontStyle;
  label: string;
  previewClass: string;
}> = [
  { id: "modern", label: "Modern Sans", previewClass: "font-sans font-extrabold" },
  { id: "classic", label: "Classic Serif", previewClass: "font-serif font-bold" },
  { id: "impact", label: "Bold Impact", previewClass: "font-sans font-black uppercase tracking-tight" },
  { id: "luxury", label: "Luxury Italic", previewClass: "font-serif italic font-bold" },
  { id: "rounded", label: "Clean Rounded", previewClass: "font-sans font-bold tracking-normal" },
];

export const FLYER_CURRENCY_OPTIONS: Array<{
  symbol: FlyerCurrencySymbol;
  code: string;
  label: string;
}> = [
  { symbol: "₦", code: "NGN", label: "₦ NGN" },
  { symbol: "GH₵", code: "GHS", label: "GH₵ GHS" },
  { symbol: "KSh", code: "KES", label: "KSh KES" },
  { symbol: "R", code: "ZAR", label: "R ZAR" },
  { symbol: "$", code: "USD", label: "$ USD" },
  { symbol: "£", code: "GBP", label: "£ GBP" },
];

export interface FlyerPhotoTransform {
  fitMode: FlyerFitMode;
  zoom: number; // 0.75 - 3.0
  offsetX: number; // -1 to 1
  offsetY: number; // -1 to 1
  rotation: 0 | 90 | 180 | 270;
  brightness: number; // 80 - 130
  contrast: number; // 80 - 130
}

export interface ExtractedPalette {
  primary: string;
  secondary: string;
  deepBg: string;
  softBg: string;
  swatches: string[];
}

export interface FlyerColorPreset {
  id: string;
  label: string;
  accent: string;
  deepBg: string;
  softBg: string;
}

export const FLYER_COLOR_PRESETS: FlyerColorPreset[] = [
  {
    id: "auto",
    label: "Auto from Photo",
    accent: "#EA580C",
    deepBg: "#111827",
    softBg: "#FAF7F2",
  },
  {
    id: "ivory",
    label: "Classic Ivory",
    accent: "#1F2937",
    deepBg: "#18181B",
    softBg: "#FAF8F5",
  },
  {
    id: "sunset",
    label: "JI Terracotta",
    accent: "#C2410C",
    deepBg: "#1C1410",
    softBg: "#FFF7ED",
  },
  {
    id: "midnight",
    label: "Midnight Gold",
    accent: "#D97706",
    deepBg: "#0F172A",
    softBg: "#F8FAFC",
  },
  {
    id: "emerald",
    label: "Sage Emerald",
    accent: "#047857",
    deepBg: "#0A1F18",
    softBg: "#F2FBF7",
  },
  {
    id: "royal",
    label: "Royal Navy",
    accent: "#1D4ED8",
    deepBg: "#0C1836",
    softBg: "#F3F6FD",
  },
  {
    id: "rose",
    label: "Rose Blush",
    accent: "#BE185D",
    deepBg: "#26101B",
    softBg: "#FDF2F8",
  },
  {
    id: "espresso",
    label: "Warm Espresso",
    accent: "#92400E",
    deepBg: "#1E1612",
    softBg: "#FAF5EF",
  },
];

export const FLYER_ASPECT_DIMENSIONS: Record<
  FlyerAspect,
  { width: number; height: number; label: string; shortLabel: string; ratioClass: string }
> = {
  story: {
    width: 1080,
    height: 1920,
    label: "WhatsApp Status / IG Story (9:16)",
    shortLabel: "9:16 Status",
    ratioClass: "aspect-[9/16]",
  },
  post: {
    width: 1080,
    height: 1350,
    label: "WhatsApp Group / Feed Post (4:5)",
    shortLabel: "4:5 Post",
    ratioClass: "aspect-[4/5]",
  },
  square: {
    width: 1080,
    height: 1080,
    label: "Square Catalog (1:1)",
    shortLabel: "1:1 Square",
    ratioClass: "aspect-square",
  },
};

export const DEFAULT_PHOTO_TRANSFORM: FlyerPhotoTransform = {
  fitMode: "cover",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  brightness: 100,
  contrast: 100,
};

export interface FlyerRenderConfig {
  template: FlyerTemplate;
  aspect: FlyerAspect;
  fontStyle: FlyerFontStyle;
  textAlign?: FlyerTextAlign;
  photoFilter?: FlyerPhotoFilter;
  currencySymbol?: FlyerCurrencySymbol;
  themePresetId: string;
  customAccentColor: string;
  extractedPalette: ExtractedPalette | null;

  imageUrl: string;
  extraImageUrls?: string[];
  photoLayout?: FlyerPhotoLayout;
  transform: FlyerPhotoTransform;
  slotTransforms?: Array<FlyerPhotoTransform | undefined>;

  // Granular Typography & Logo Scaling
  titleScale?: number; // 0.75 - 1.45 (default 1)
  priceScale?: number; // 0.75 - 1.45 (default 1)
  detailsScale?: number; // 0.8 - 1.35 (default 1)
  sellerLogoScale?: number; // 0.6 - 1.85 (default 1)
  platformLogoScale?: number; // 0.85 - 1.45 (default 1.12)

  title: string;
  tagline: string;
  highlights?: string;
  promoTag: string;
  ctaText?: string;
  price: number;
  oldPrice: number;
  showPrice: boolean;
  isNegotiable: boolean;

  location: string;
  showLocation: boolean;
  condition: string;
  showCondition: boolean;
  phone: string;
  showPhone: boolean;
  socialHandle?: string;
  showSocialHandle?: boolean;
  showJiTrust: boolean;

  // Optional Scannable Mini QR Code (WhatsApp chat or live ad link)
  showQrCode?: boolean;
  qrUrl?: string;
  qrLabel?: string;

  // Platform Branding (always active in bottom-right footer, uses live site logo)
  showPlatformLogo?: boolean;
  platformSiteName: string;
  platformLogoLightUrl: string | null;
  platformLogoDarkUrl: string | null;
  platformLinkText?: string;

  // Seller Branding (strictly opt-in, safe placement by default)
  sellerLogoUrl: string | null;
  sellerLogoShape: SellerLogoShape;
  sellerShopName: string;
  showSellerShopName?: boolean;
  logoPlacement?: LogoPlacement;
  logoSize?: LogoSize;
  logoBackdrop?: LogoBackdrop;
}

// --- Color Math Helpers ---

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex({ r, g, b }: Rgb): string {
  return (
    "#" +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function hexToRgb(hex: string): Rgb {
  const clean = String(hex || "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 234, g: 88, b: 12 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex({
    r: a.r * (1 - w) + b.r * w,
    g: a.g * (1 - w) + b.g * w,
    b: a.b * (1 - w) + b.b * w,
  });
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.42;
}

export function getReadableTextColor(bgHex: string): string {
  return isLightColor(bgHex) ? "#111827" : "#FFFFFF";
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ensureReadableAccentOnLight(
  accentHex: string,
  bgHex = "#FAF7F2",
  minRatio = 4.6
): string {
  let candidate = /^#[0-9a-f]{6}$/i.test(accentHex) ? accentHex : "#C2410C";
  const rgb = hexToRgb(candidate);
  const sat = getSaturation(rgb);
  const lum = getRelativeLuminance(candidate);
  // Washed-out beige/grey extracted from neutral product walls looks faded — anchor to rich terracotta
  if (sat < 0.16 && lum > 0.28) {
    candidate = "#C2410C";
  }
  for (let step = 0; step < 10; step++) {
    if (getContrastRatio(candidate, bgHex) >= minRatio) return candidate;
    candidate = mixHex(candidate, "#111827", 0.22);
  }
  return getContrastRatio(candidate, bgHex) >= minRatio ? candidate : "#C2410C";
}

export function ensureReadableAccentOnDark(
  accentHex: string,
  bgHex = "#111827",
  minRatio = 5.4
): string {
  let candidate = /^#[0-9a-f]{6}$/i.test(accentHex) ? accentHex : "#FDBA74";
  const rgb = hexToRgb(candidate);
  const sat = getSaturation(rgb);
  // Dull neutral tones extracted from grey/beige products look muddy on dark backgrounds — lift to warm gold
  if (sat < 0.18) {
    candidate = "#FDBA74";
  }
  for (let step = 0; step < 10; step++) {
    if (getContrastRatio(candidate, bgHex) >= minRatio) return candidate;
    candidate = mixHex(candidate, "#FFF7ED", 0.24);
  }
  return getContrastRatio(candidate, bgHex) >= minRatio ? candidate : "#FDBA74";
}

function colorDistance(a: Rgb, b: Rgb): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function getSaturation({ r, g, b }: Rgb): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
}

export function derivePaletteFromAccent(accentHex: string): {
  accent: string;
  deepBg: string;
  softBg: string;
} {
  const accent = /^#[0-9a-f]{6}$/i.test(accentHex) ? accentHex : "#EA580C";
  const deepBg = mixHex(accent, "#0B0F17", 0.76);
  const softBg = mixHex(accent, "#FAF9F6", 0.92);
  return { accent, deepBg, softBg };
}

// --- Image Loader Cache (for smooth 60fps interactive drag/zoom) ---

const loadedImageCache = new Map<string, HTMLImageElement>();

export function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!src || typeof window === "undefined") return Promise.resolve(null);
  const cached = loadedImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      if (loadedImageCache.size > 50) {
        const firstKey = loadedImageCache.keys().next().value;
        if (firstKey) loadedImageCache.delete(firstKey);
      }
      loadedImageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// --- Smart Client-Side Image Palette Extraction ---

export async function extractImagePalette(src: string): Promise<ExtractedPalette | null> {
  if (!src || typeof document === "undefined") return null;
  const img = await loadCanvasImage(src);
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;

  try {
    const sample = document.createElement("canvas");
    const size = 64;
    sample.width = size;
    sample.height = size;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    if (!sctx) return null;
    sctx.drawImage(img, 0, 0, size, size);
    const { data } = sctx.getImageData(0, 0, size, size);

    interface Bucket {
      rSum: number;
      gSum: number;
      bSum: number;
      count: number;
      score: number;
    }

    const buckets = new Map<string, Bucket>();
    const step = 24;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 180) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const brightness = (r + g + b) / 3;
      if (brightness > 236 || brightness < 18) continue;

      const sat = getSaturation({ r, g, b });
      if (sat < 0.08 && (brightness > 205 || brightness < 45)) continue;

      const key = `${Math.floor(r / step)},${Math.floor(g / step)},${Math.floor(b / step)}`;
      const weight = 1 + sat * 3.4 + (brightness > 45 && brightness < 200 ? 0.6 : 0);
      const existing = buckets.get(key);
      if (existing) {
        existing.rSum += r;
        existing.gSum += g;
        existing.bSum += b;
        existing.count += 1;
        existing.score += weight;
      } else {
        buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1, score: weight });
      }
    }

    const ranked = Array.from(buckets.values())
      .map((bk) => ({
        rgb: {
          r: bk.rSum / bk.count,
          g: bk.gSum / bk.count,
          b: bk.bSum / bk.count,
        },
        score: bk.score,
      }))
      .sort((a, b) => b.score - a.score);

    const chosen: Rgb[] = [];
    for (const candidate of ranked) {
      if (chosen.every((c) => colorDistance(c, candidate.rgb) >= 52)) {
        chosen.push(candidate.rgb);
        if (chosen.length >= 5) break;
      }
    }

    if (chosen.length === 0) {
      return {
        primary: "#C2410C",
        secondary: "#1F2937",
        deepBg: "#111827",
        softBg: "#FAF7F2",
        swatches: ["#C2410C", "#1F2937", "#047857", "#1D4ED8"],
      };
    }

    const primary = rgbToHex(chosen[0]);
    const secondary = rgbToHex(chosen[1] || chosen[0]);
    const derived = derivePaletteFromAccent(primary);

    return {
      primary,
      secondary,
      deepBg: derived.deepBg,
      softBg: derived.softBg,
      swatches: chosen.map(rgbToHex),
    };
  } catch {
    return null;
  }
}

// --- Canvas Drawing Primitives ---

function resolveFontFamily(style: FlyerFontStyle, isDisplay: boolean): string {
  if (isDisplay) {
    if (style === "classic") return 'Georgia, "Times New Roman", Cambria, serif';
    if (style === "luxury") return 'Palatino, "Palatino Linotype", Georgia, serif';
    if (style === "impact") return '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
    if (style === "rounded") {
      return '"SF Pro Rounded", ui-rounded, "Trebuchet MS", "Segoe UI", sans-serif';
    }
  }
  return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
}

function buildDisplayFont(style: FlyerFontStyle, sizePx: number): string {
  const family = resolveFontFamily(style, true);
  if (style === "luxury") return `italic 700 ${sizePx}px ${family}`;
  if (style === "classic") return `700 ${sizePx}px ${family}`;
  if (style === "impact") return `900 ${sizePx}px ${family}`;
  return `800 ${sizePx}px ${family}`;
}

function resolvePhotoFilterCss(filter: FlyerPhotoFilter | undefined): string {
  if (!filter || filter === "none") return "";
  return FLYER_PHOTO_FILTERS.find((f) => f.id === filter)?.cssFilter || "";
}

function drawQrBadge(
  ctx: CanvasRenderingContext2D,
  qrUrl: string,
  anchorX: number,
  anchorY: number,
  align: "left" | "right",
  boxSize: number,
  label: string
): { width: number; height: number } {
  const qr = encodeQrMatrix(qrUrl);
  if (!qr) return { width: 0, height: 0 };

  const pad = Math.max(8, Math.round(boxSize * 0.08));
  const labelH = label.trim() ? Math.max(18, Math.round(boxSize * 0.16)) : 0;
  const totalW = boxSize;
  const totalH = boxSize + labelH;
  const boxX = align === "right" ? anchorX - totalW : anchorX;
  const boxY = anchorY;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, totalW, totalH, Math.round(boxSize * 0.11));
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(17,24,39,0.12)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, totalW, totalH, Math.round(boxSize * 0.11));
  ctx.stroke();

  const inner = totalW - pad * 2;
  const quiet = 1; // white quiet zone in module units (plus card padding)
  const cell = inner / (qr.size + quiet * 2);
  const startX = boxX + pad + quiet * cell;
  const startY = boxY + pad + quiet * cell;

  ctx.fillStyle = "#111827";
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r * qr.size + c]) {
        ctx.fillRect(
          startX + c * cell,
          startY + r * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }

  if (labelH > 0) {
    ctx.fillStyle = "#111827";
    ctx.font = `900 ${Math.max(11, Math.round(labelH * 0.56))}px ${resolveFontFamily("modern", false)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      label.trim().toUpperCase().slice(0, 14),
      boxX + totalW / 2,
      boxY + boxSize + labelH / 2 - 2
    );
  }

  ctx.restore();
  return { width: totalW, height: totalH };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = String(text || "").trim().replace(/\s+/g, " ");
  if (!clean) return [];
  if (maxLines <= 1) {
    if (ctx.measureText(clean).width <= maxWidth) return [clean];
    let trimmed = clean;
    while (trimmed.length > 2 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return [`${trimmed.trimEnd()}…`];
  }
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        let cut = word;
        while (cut.length > 3 && ctx.measureText(`${cut}…`).width > maxWidth) {
          cut = cut.slice(0, -1);
        }
        lines.push(`${cut}…`);
        current = "";
      }
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].filter(Boolean).join(" ");
        if (rest) {
          let trimmed = rest;
          while (trimmed.length > 3 && ctx.measureText(trimmed).width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
          }
          if (trimmed !== rest) trimmed = `${trimmed.trimEnd()}…`;
          lines.push(trimmed);
        }
        return lines;
      }
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/** Auto-shrinks font size gently so long handles, locations, or phone numbers stay 100% readable without clipping */
function fitSingleLineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontWeight: number,
  fontFamily: string,
  startPx: number,
  minPx: number,
  maxWidth: number
): { text: string; fontSize: number } {
  const clean = String(text || "").trim().replace(/\s+/g, " ");
  if (!clean) return { text: "", fontSize: startPx };

  let px = startPx;
  ctx.font = `${fontWeight} ${px}px ${fontFamily}`;
  while (px > minPx && ctx.measureText(clean).width > maxWidth) {
    px -= 1;
    ctx.font = `${fontWeight} ${px}px ${fontFamily}`;
  }
  if (ctx.measureText(clean).width <= maxWidth) {
    return { text: clean, fontSize: px };
  }
  const truncated = wrapLines(ctx, clean, maxWidth, 1)[0] || clean;
  return { text: truncated, fontSize: px };
}

function drawPhoneVector(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(22, 16.92);
  ctx.lineTo(22, 19.92);
  ctx.quadraticCurveTo(22, 22, 19.82, 21.92);
  ctx.quadraticCurveTo(10, 21, 3, 14);
  ctx.quadraticCurveTo(2, 11, 2.08, 4.18);
  ctx.quadraticCurveTo(2, 2, 4.08, 2);
  ctx.lineTo(7.08, 2);
  ctx.quadraticCurveTo(8.5, 2, 8.9, 3.3);
  ctx.lineTo(9.8, 6.4);
  ctx.quadraticCurveTo(10.1, 7.6, 9.2, 8.5);
  ctx.lineTo(7.8, 9.9);
  ctx.quadraticCurveTo(9.8, 13.5, 14.1, 16.2);
  ctx.lineTo(15.5, 14.8);
  ctx.quadraticCurveTo(16.4, 13.9, 17.6, 14.2);
  ctx.lineTo(20.7, 15.1);
  ctx.quadraticCurveTo(22, 15.5, 22, 16.92);
  ctx.stroke();
  ctx.restore();
}

function drawPinVector(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.arc(12, 10, 7, Math.PI, 0, false);
  ctx.quadraticCurveTo(19, 15.5, 12, 22);
  ctx.quadraticCurveTo(5, 15.5, 5, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12, 10, 2.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawShieldCheckVector(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(20, 5.5);
  ctx.lineTo(20, 12);
  ctx.quadraticCurveTo(20, 18.5, 12, 22);
  ctx.quadraticCurveTo(4, 18.5, 4, 12);
  ctx.lineTo(4, 5.5);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8.8, 12.2);
  ctx.lineTo(11, 14.5);
  ctx.lineTo(15.5, 9.8);
  ctx.stroke();
  ctx.restore();
}

function drawSinglePhotoRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  transform: FlyerPhotoTransform,
  fallbackBg: string,
  emptyLabelColor: string,
  placeholderText = "Upload a product photo to preview",
  photoFilter: FlyerPhotoFilter = "none"
) {
  const { x, y, w, h, radius } = rect;
  ctx.save();
  ctx.beginPath();
  if (radius > 0) ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = fallbackBg;
  ctx.fillRect(x, y, w, h);

  if (!img) {
    ctx.strokeStyle = hexToRgba(emptyLabelColor, 0.25);
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 14]);
    const inset = Math.min(32, Math.round(Math.min(w, h) * 0.08));
    ctx.beginPath();
    ctx.roundRect(
      x + inset,
      y + inset,
      Math.max(20, w - inset * 2),
      Math.max(20, h - inset * 2),
      Math.max(12, radius - 6)
    );
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = hexToRgba(emptyLabelColor, 0.6);
    const fontSize = Math.max(22, Math.min(34, Math.round(w * 0.036)));
    ctx.font = `600 ${fontSize}px ${resolveFontFamily("modern", false)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(placeholderText, x + w / 2, y + h / 2);
    ctx.restore();
    return;
  }

  const rad = (transform.rotation * Math.PI) / 180;
  const swapped = transform.rotation === 90 || transform.rotation === 270;
  const effW = swapped ? img.naturalHeight : img.naturalWidth;
  const effH = swapped ? img.naturalWidth : img.naturalHeight;

  if (transform.fitMode === "contain") {
    ctx.save();
    ctx.filter = "blur(28px) brightness(0.92)";
    ctx.globalAlpha = 0.22;
    const bgScale = Math.max(w / effW, h / effH) * 1.1;
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(rad);
    ctx.drawImage(
      img,
      (-img.naturalWidth * bgScale) / 2,
      (-img.naturalHeight * bgScale) / 2,
      img.naturalWidth * bgScale,
      img.naturalHeight * bgScale
    );
    ctx.restore();
  }

  const baseScale =
    transform.fitMode === "contain"
      ? Math.min(w / effW, h / effH)
      : Math.max(w / effW, h / effH);
  const scale = baseScale * Math.max(0.5, Math.min(3.5, transform.zoom || 1));

  const panRangeX = Math.max(w * 0.45, Math.abs(effW * scale - w) / 2 + w * 0.18);
  const panRangeY = Math.max(h * 0.45, Math.abs(effH * scale - h) / 2 + h * 0.18);
  const cx = x + w / 2 + (transform.offsetX || 0) * panRangeX;
  const cy = y + h / 2 + (transform.offsetY || 0) * panRangeY;

  ctx.save();
  const b = Math.max(70, Math.min(140, transform.brightness || 100));
  const c = Math.max(70, Math.min(140, transform.contrast || 100));
  const filterParts: string[] = [];
  const presetCss = resolvePhotoFilterCss(photoFilter);
  if (presetCss) filterParts.push(presetCss);
  if (b !== 100) filterParts.push(`brightness(${b}%)`);
  if (c !== 100) filterParts.push(`contrast(${c}%)`);
  if (filterParts.length > 0) {
    ctx.filter = filterParts.join(" ");
  }
  ctx.translate(cx, cy);
  ctx.rotate(rad);
  ctx.drawImage(
    img,
    (-img.naturalWidth * scale) / 2,
    (-img.naturalHeight * scale) / 2,
    img.naturalWidth * scale,
    img.naturalHeight * scale
  );
  ctx.restore();
  ctx.restore();
}

function drawPhotoStage(
  ctx: CanvasRenderingContext2D,
  imgs: Array<HTMLImageElement | null>,
  photoLayout: FlyerPhotoLayout,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  transform: FlyerPhotoTransform,
  slotTransforms: Array<FlyerPhotoTransform | undefined>,
  fallbackBg: string,
  emptyLabelColor: string,
  gutterColor: string,
  photoFilter: FlyerPhotoFilter = "none"
) {
  const { x, y, w, h, radius } = rect;
  const getImg = (idx: number) => imgs[idx] || null;
  const getTransform = (idx: number): FlyerPhotoTransform => {
    const custom = slotTransforms[idx];
    if (custom) return custom;
    if (idx === 0) return transform;
    return {
      ...DEFAULT_PHOTO_TRANSFORM,
      fitMode: transform.fitMode,
      brightness: transform.brightness,
      contrast: transform.contrast,
    };
  };

  if (photoLayout === "single") {
    drawSinglePhotoRect(
      ctx,
      getImg(0),
      rect,
      getTransform(0),
      fallbackBg,
      emptyLabelColor,
      "Upload a product photo to preview",
      photoFilter
    );
    return;
  }

  ctx.save();
  ctx.beginPath();
  if (radius > 0) ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = gutterColor;
  ctx.fillRect(x, y, w, h);

  const gap = 10;

  if (photoLayout === "split2") {
    const colW = Math.floor((w - gap) / 2);
    drawSinglePhotoRect(
      ctx,
      getImg(0),
      { x, y, w: colW, h, radius: 0 },
      getTransform(0),
      fallbackBg,
      emptyLabelColor,
      "Photo 1",
      photoFilter
    );
    drawSinglePhotoRect(
      ctx,
      getImg(1),
      { x: x + colW + gap, y, w: w - colW - gap, h, radius: 0 },
      getTransform(1),
      fallbackBg,
      emptyLabelColor,
      "Add Photo 2",
      photoFilter
    );
  } else if (photoLayout === "grid3") {
    // Hero 59% left + two stacked 41% right cells
    const leftW = Math.round(w * 0.59) - Math.floor(gap / 2);
    const rightX = x + leftW + gap;
    const rightW = w - leftW - gap;
    const topH = Math.floor((h - gap) / 2);
    const botH = h - topH - gap;

    drawSinglePhotoRect(
      ctx,
      getImg(0),
      { x, y, w: leftW, h, radius: 0 },
      getTransform(0),
      fallbackBg,
      emptyLabelColor,
      "Main Photo",
      photoFilter
    );
    drawSinglePhotoRect(
      ctx,
      getImg(1),
      { x: rightX, y, w: rightW, h: topH, radius: 0 },
      getTransform(1),
      fallbackBg,
      emptyLabelColor,
      "Add Photo 2",
      photoFilter
    );
    drawSinglePhotoRect(
      ctx,
      getImg(2),
      { x: rightX, y: y + topH + gap, w: rightW, h: botH, radius: 0 },
      getTransform(2),
      fallbackBg,
      emptyLabelColor,
      "Add Photo 3",
      photoFilter
    );
  } else if (photoLayout === "grid4") {
    // Symmetrical 2x2 boutique grid
    const colW = Math.floor((w - gap) / 2);
    const rightW = w - colW - gap;
    const rowH = Math.floor((h - gap) / 2);
    const botH = h - rowH - gap;

    const cells = [
      { idx: 0, rx: x, ry: y, rw: colW, rh: rowH, label: "Photo 1" },
      { idx: 1, rx: x + colW + gap, ry: y, rw: rightW, rh: rowH, label: "Add Photo 2" },
      { idx: 2, rx: x, ry: y + rowH + gap, rw: colW, rh: botH, label: "Add Photo 3" },
      { idx: 3, rx: x + colW + gap, ry: y + rowH + gap, rw: rightW, rh: botH, label: "Add Photo 4" },
    ];
    for (const c of cells) {
      drawSinglePhotoRect(
        ctx,
        getImg(c.idx),
        { x: c.rx, y: c.ry, w: c.rw, h: c.rh, radius: 0 },
        getTransform(c.idx),
        fallbackBg,
        emptyLabelColor,
        c.label,
        photoFilter
      );
    }
  } else if (photoLayout === "grid5") {
    // Editorial 5-Photo Mosaic: 2 generous hero photos on top + 3 equal showcase photos below
    const topH = Math.round((h - gap) * 0.55);
    const botH = h - topH - gap;
    const topW1 = Math.floor((w - gap) / 2);
    const topW2 = w - topW1 - gap;
    const botW1 = Math.floor((w - gap * 2) / 3);
    const botW2 = Math.floor((w - gap * 2) / 3);
    const botW3 = w - botW1 - botW2 - gap * 2;

    const cells = [
      { idx: 0, rx: x, ry: y, rw: topW1, rh: topH, label: "Photo 1" },
      { idx: 1, rx: x + topW1 + gap, ry: y, rw: topW2, rh: topH, label: "Add Photo 2" },
      { idx: 2, rx: x, ry: y + topH + gap, rw: botW1, rh: botH, label: "Photo 3" },
      { idx: 3, rx: x + botW1 + gap, ry: y + topH + gap, rw: botW2, rh: botH, label: "Photo 4" },
      { idx: 4, rx: x + botW1 + botW2 + gap * 2, ry: y + topH + gap, rw: botW3, rh: botH, label: "Photo 5" },
    ];
    for (const c of cells) {
      drawSinglePhotoRect(
        ctx,
        getImg(c.idx),
        { x: c.rx, y: c.ry, w: c.rw, h: c.rh, radius: 0 },
        getTransform(c.idx),
        fallbackBg,
        emptyLabelColor,
        c.label,
        photoFilter
      );
    }
  } else {
    // grid5hero: 1 Spotlight Hero + 2x2 Mini Grid (adapts automatically to tall vs square/post aspect)
    if (h > w * 1.05) {
      const heroH = Math.round((h - gap) * 0.52);
      const gridY = y + heroH + gap;
      const gridH = h - heroH - gap;
      const colW = Math.floor((w - gap) / 2);
      const rightW = w - colW - gap;
      const rowH = Math.floor((gridH - gap) / 2);
      const botH = gridH - rowH - gap;

      drawSinglePhotoRect(
        ctx,
        getImg(0),
        { x, y, w, h: heroH, radius: 0 },
        getTransform(0),
        fallbackBg,
        emptyLabelColor,
        "Main Hero Photo",
        photoFilter
      );
      const subCells = [
        { idx: 1, rx: x, ry: gridY, rw: colW, rh: rowH, label: "Photo 2" },
        { idx: 2, rx: x + colW + gap, ry: gridY, rw: rightW, rh: rowH, label: "Photo 3" },
        { idx: 3, rx: x, ry: gridY + rowH + gap, rw: colW, rh: botH, label: "Photo 4" },
        { idx: 4, rx: x + colW + gap, ry: gridY + rowH + gap, rw: rightW, rh: botH, label: "Photo 5" },
      ];
      for (const c of subCells) {
        drawSinglePhotoRect(
          ctx,
          getImg(c.idx),
          { x: c.rx, y: c.ry, w: c.rw, h: c.rh, radius: 0 },
          getTransform(c.idx),
          fallbackBg,
          emptyLabelColor,
          c.label,
          photoFilter
        );
      }
    } else {
      const heroW = Math.round((w - gap) * 0.5);
      const gridX = x + heroW + gap;
      const gridW = w - heroW - gap;
      const colW = Math.floor((gridW - gap) / 2);
      const rightW = gridW - colW - gap;
      const rowH = Math.floor((h - gap) / 2);
      const botH = h - rowH - gap;

      drawSinglePhotoRect(
        ctx,
        getImg(0),
        { x, y, w: heroW, h, radius: 0 },
        getTransform(0),
        fallbackBg,
        emptyLabelColor,
        "Main Hero Photo",
        photoFilter
      );
      const subCells = [
        { idx: 1, rx: gridX, ry: y, rw: colW, rh: rowH, label: "Photo 2" },
        { idx: 2, rx: gridX + colW + gap, ry: y, rw: rightW, rh: rowH, label: "Photo 3" },
        { idx: 3, rx: gridX, ry: y + rowH + gap, rw: colW, rh: botH, label: "Photo 4" },
        { idx: 4, rx: gridX + colW + gap, ry: y + rowH + gap, rw: rightW, rh: botH, label: "Photo 5" },
      ];
      for (const c of subCells) {
        drawSinglePhotoRect(
          ctx,
          getImg(c.idx),
          { x: c.rx, y: c.ry, w: c.rw, h: c.rh, radius: 0 },
          getTransform(c.idx),
          fallbackBg,
          emptyLabelColor,
          c.label,
          photoFilter
        );
      }
    }
  }

  ctx.restore();
}

const trimmedLogoCache = new Map<string, HTMLCanvasElement | null>();

function getTrimmedLogoCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === "undefined" || !img.naturalWidth || !img.naturalHeight) return null;
  const key = img.src;
  if (trimmedLogoCache.has(key)) return trimmedLogoCache.get(key) || null;

  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const probe = document.createElement("canvas");
    probe.width = w;
    probe.height = h;
    const pctx = probe.getContext("2d", { willReadFrequently: true });
    if (!pctx) return null;
    pctx.drawImage(img, 0, 0);
    const { data } = pctx.getImageData(0, 0, w, h);

    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;

    for (let py = 0; py < h; py++) {
      const rowOffset = py * w * 4;
      for (let px = 0; px < w; px++) {
        const alpha = data[rowOffset + px * 4 + 3];
        if (alpha > 14) {
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      trimmedLogoCache.set(key, null);
      return null;
    }

    const pad = 2;
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
    const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

    const out = document.createElement("canvas");
    out.width = sw;
    out.height = sh;
    const octx = out.getContext("2d");
    if (!octx) return null;
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    if (trimmedLogoCache.size > 20) {
      const first = trimmedLogoCache.keys().next().value;
      if (first) trimmedLogoCache.delete(first);
    }
    trimmedLogoCache.set(key, out);
    return out;
  } catch {
    trimmedLogoCache.set(key, null);
    return null;
  }
}

function drawBrandLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  align: "left" | "right",
  fallbackName: string,
  inkColor: string,
  accentColor: string,
  contrastBackdrop: string | null = null
): { width: number; height: number } {
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const trimmed = getTrimmedLogoCanvas(img);
    const srcEl: CanvasImageSource = trimmed || img;
    const srcW = trimmed ? trimmed.width : img.naturalWidth;
    const srcH = trimmed ? trimmed.height : img.naturalHeight;

    const padX = contrastBackdrop ? 12 : 0;
    const padY = contrastBackdrop ? 6 : 0;
    const availW = Math.max(20, maxW - padX * 2);
    const availH = Math.max(16, maxH - padY * 2);
    const scale = Math.min(availW / srcW, availH / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    const boxW = dw + padX * 2;
    const boxH = dh + padY * 2;
    const boxX = align === "right" ? x - boxW : x;
    const boxY = y + (maxH - boxH) / 2;

    if (contrastBackdrop) {
      ctx.save();
      ctx.fillStyle = contrastBackdrop;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, Math.min(18, boxH / 2));
      ctx.fill();
      ctx.restore();
    }

    ctx.drawImage(srcEl, boxX + padX, boxY + padY, dw, dh);
    return { width: boxW, height: boxH };
  }

  ctx.save();
  const fontSize = Math.round(maxH * 0.72);
  ctx.font = `900 ${fontSize}px ${resolveFontFamily("modern", false)}`;
  ctx.textBaseline = "middle";
  const label = fallbackName || "Ji.Africa";
  const dotIdx = label.indexOf(".");
  const totalW = ctx.measureText(label).width;
  const startX = align === "right" ? x - totalW : x;
  const midY = y + maxH / 2;

  if (dotIdx > 0) {
    const left = label.slice(0, dotIdx);
    const right = label.slice(dotIdx);
    ctx.textAlign = "left";
    ctx.fillStyle = accentColor;
    ctx.fillText(left, startX, midY);
    const leftW = ctx.measureText(left).width;
    ctx.fillStyle = inkColor;
    ctx.fillText(right, startX + leftW, midY);
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = inkColor;
    ctx.fillText(label, startX, midY);
  }
  ctx.restore();
  return { width: totalW, height: fontSize };
}

function measureSellerBrand(
  ctx: CanvasRenderingContext2D,
  sellerImg: HTMLImageElement | null,
  shape: SellerLogoShape,
  shopName: string,
  size: number,
  textFontSize: number
): { width: number; height: number; imgW: number; textW: number } {
  let imgW = 0;
  if (sellerImg && sellerImg.naturalWidth > 0 && sellerImg.naturalHeight > 0) {
    if (shape === "clean") {
      const maxLogoW = size * 2.5;
      const s = Math.min(maxLogoW / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      imgW = sellerImg.naturalWidth * s;
    } else {
      imgW = size;
    }
  }

  let textW = 0;
  const cleanName = shopName.trim().slice(0, 26);
  if (cleanName) {
    ctx.save();
    ctx.font = `700 ${textFontSize}px ${resolveFontFamily("modern", false)}`;
    textW = ctx.measureText(cleanName).width;
    ctx.restore();
  }

  const gap = imgW > 0 && textW > 0 ? 14 : 0;
  return {
    width: imgW + gap + textW,
    height: Math.max(imgW > 0 ? size : 0, textW > 0 ? textFontSize + 10 : 0),
    imgW,
    textW,
  };
}

function drawSellerIdentityBadge(
  ctx: CanvasRenderingContext2D,
  opts: {
    sellerImg: HTMLImageElement | null;
    shape: SellerLogoShape;
    shopName: string;
    anchorX: number;
    anchorY: number;
    align: "left" | "right";
    size: number;
    textFontSize: number;
    inkColor: string;
    borderColor: string;
    pillBg: string | null;
    pillBorder?: string | null;
  }
): { width: number; height: number } {
  const {
    sellerImg,
    shape,
    shopName,
    anchorX,
    anchorY,
    align,
    size,
    textFontSize,
    inkColor,
    borderColor,
    pillBg,
    pillBorder,
  } = opts;

  const cleanName = shopName.trim().slice(0, 26);
  const measured = measureSellerBrand(ctx, sellerImg, shape, cleanName, size, textFontSize);
  if (measured.width <= 0) return { width: 0, height: 0 };

  const padH = pillBg ? 18 : 0;
  const padV = pillBg ? 10 : 0;
  const totalW = measured.width + padH * 2;
  const totalH = Math.max(size, textFontSize + 10) + padV * 2;

  const boxX = align === "right" ? anchorX - totalW : anchorX;
  const boxY = anchorY;

  if (pillBg) {
    ctx.save();
    ctx.fillStyle = pillBg;
    ctx.shadowColor = "rgba(0,0,0,0.12)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, totalW, totalH, totalH / 2);
    ctx.fill();
    if (pillBorder) {
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  let cursorX = boxX + padH;
  const midY = boxY + totalH / 2;

  if (sellerImg && sellerImg.naturalWidth > 0 && sellerImg.naturalHeight > 0) {
    const imgTopY = midY - size / 2;
    ctx.save();
    if (shape === "circle") {
      ctx.beginPath();
      ctx.arc(cursorX + size / 2, midY, size / 2, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max(size / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      ctx.drawImage(
        sellerImg,
        cursorX + (size - sellerImg.naturalWidth * s) / 2,
        imgTopY + (size - sellerImg.naturalHeight * s) / 2,
        sellerImg.naturalWidth * s,
        sellerImg.naturalHeight * s
      );
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cursorX + size / 2, midY, size / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      cursorX += size + 14;
    } else if (shape === "rounded") {
      const r = Math.max(10, Math.round(size * 0.24));
      ctx.beginPath();
      ctx.roundRect(cursorX, imgTopY, size, size, r);
      ctx.clip();
      const s = Math.max(size / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      ctx.drawImage(
        sellerImg,
        cursorX + (size - sellerImg.naturalWidth * s) / 2,
        imgTopY + (size - sellerImg.naturalHeight * s) / 2,
        sellerImg.naturalWidth * s,
        sellerImg.naturalHeight * s
      );
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cursorX, imgTopY, size, size, r);
      ctx.stroke();
      ctx.restore();
      cursorX += size + 14;
    } else {
      const maxLogoW = size * 2.5;
      const s = Math.min(maxLogoW / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      const dw = sellerImg.naturalWidth * s;
      const dh = sellerImg.naturalHeight * s;
      ctx.drawImage(sellerImg, cursorX, midY - dh / 2, dw, dh);
      ctx.restore();
      cursorX += dw + 14;
    }
  }

  if (cleanName) {
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.font = `700 ${textFontSize}px ${resolveFontFamily("modern", false)}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(cleanName, cursorX, midY + 1);
    ctx.restore();
  }

  return { width: totalW, height: totalH };
}

function drawInlinePill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  bgColor: string,
  borderColor: string | null,
  textColor: string,
  fontSize: number,
  withShield = false
): { width: number; height: number } {
  ctx.save();
  ctx.font = `800 ${fontSize}px ${resolveFontFamily("modern", false)}`;
  const clean = label.trim().slice(0, 30);
  const textW = ctx.measureText(clean).width;
  const iconSpace = withShield ? Math.round(fontSize * 1.25) : 0;
  const padX = Math.round(fontSize * 0.78);
  const pillH = Math.round(fontSize * 1.85);
  const pillW = textW + padX * 2 + iconSpace;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, pillH / 2);
  ctx.fill();

  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (withShield) {
    const iconSize = Math.round(fontSize * 1.0);
    drawShieldCheckVector(ctx, x + padX - 2, y + (pillH - iconSize) / 2, iconSize, textColor);
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, x + padX + iconSpace, y + pillH / 2 + 1);
  ctx.restore();

  return { width: pillW, height: pillH };
}

function drawDiscountSeal(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number,
  percentOff: number,
  bgColor: string,
  textColor: string
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = hexToRgba(textColor, 0.35);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius - 7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(radius * 0.54)}px ${resolveFontFamily("modern", false)}`;
  ctx.fillText(`-${percentOff}%`, centerX, centerY - radius * 0.14);
  ctx.font = `800 ${Math.round(radius * 0.24)}px ${resolveFontFamily("modern", false)}`;
  ctx.fillText("OFF", centerX, centerY + radius * 0.34);
  ctx.restore();
}

// --- Palette Resolution ---

export function resolveActivePalette(config: FlyerRenderConfig): {
  accent: string;
  deepBg: string;
  softBg: string;
} {
  if (config.themePresetId === "custom" && config.customAccentColor) {
    return derivePaletteFromAccent(config.customAccentColor);
  }
  if (config.themePresetId === "auto" && config.extractedPalette) {
    return {
      accent: config.extractedPalette.primary,
      deepBg: config.extractedPalette.deepBg,
      softBg: config.extractedPalette.softBg,
    };
  }
  const found =
    FLYER_COLOR_PRESETS.find((p) => p.id === config.themePresetId) || FLYER_COLOR_PRESETS[0];
  return {
    accent: found.accent,
    deepBg: found.deepBg,
    softBg: found.softBg,
  };
}

function getLogoPixelSize(size: LogoSize, scaleFactor: number): number {
  const base = size === "sm" ? 50 : size === "lg" ? 86 : 66;
  return Math.round(base * scaleFactor);
}

// --- Main High-DPI Renderer ---

// Monotonic per-canvas sequence counter so overlapping async renders never paint stale frames out of order
const canvasRenderSeq = new WeakMap<HTMLCanvasElement, number>();

export async function renderFlyerToCanvas(
  canvas: HTMLCanvasElement,
  config: FlyerRenderConfig
): Promise<void> {
  const renderSeq = (canvasRenderSeq.get(canvas) || 0) + 1;
  canvasRenderSeq.set(canvas, renderSeq);

  const { width: W, height: H } = FLYER_ASPECT_DIMENSIONS[config.aspect];

  const palette = resolveActivePalette(config);
  const isCompactH = H <= 1100;
  const isMediumH = H > 1100 && H <= 1400;
  const scaleFactor = isCompactH ? 0.8 : isMediumH ? 0.9 : 1;
  const padX = isCompactH ? 60 : 70;
  const contentW = W - padX * 2;

  const photoLayout: FlyerPhotoLayout = config.photoLayout || "single";
  const logoPlacement: LogoPlacement = config.logoPlacement || "footer-right";
  const logoSize: LogoSize = config.logoSize || "md";
  const logoBackdrop: LogoBackdrop = config.logoBackdrop || "auto";
  const photoFilter: FlyerPhotoFilter = config.photoFilter || "none";
  const textAlign: FlyerTextAlign = config.textAlign || "left";
  const currencySymbol: FlyerCurrencySymbol = config.currencySymbol || "₦";
  const slotTransforms = config.slotTransforms || [];

  const titleScale = Math.max(0.72, Math.min(1.45, Number(config.titleScale ?? 1) || 1));
  const priceScale = Math.max(0.72, Math.min(1.45, Number(config.priceScale ?? 1) || 1));
  const detailsScale = Math.max(0.75, Math.min(1.35, Number(config.detailsScale ?? 1) || 1));
  const sellerLogoScale = Math.max(0.55, Math.min(1.85, Number(config.sellerLogoScale ?? 1) || 1));
  const platformLogoScale = Math.max(
    0.65,
    Math.min(1.45, Number(config.platformLogoScale ?? 1) || 1)
  );

  // Platform logo is ALWAYS shown prominently in the bottom-right footer (cannot be removed)
  const alwaysShowPlatformLogo = true;

  const surfaceIsDark =
    config.template === "editorial" ||
    config.template === "luxe" ||
    config.template === "split" ||
    ((config.template === "showcase" || config.template === "promo") &&
      !isLightColor(palette.accent));

  // Always use the live site logo (preferring contrast-matched dark/light asset, falling back cleanly if only one exists)
  const preferredPlatformLogo = surfaceIsDark
    ? config.platformLogoDarkUrl || config.platformLogoLightUrl || null
    : config.platformLogoLightUrl || config.platformLogoDarkUrl || null;
  const usedContrastFallbackLogo =
    (surfaceIsDark && !config.platformLogoDarkUrl && Boolean(config.platformLogoLightUrl)) ||
    (!surfaceIsDark && !config.platformLogoLightUrl && Boolean(config.platformLogoDarkUrl));

  const extraUrls = config.extraImageUrls || [];
  const needCount =
    photoLayout === "single"
      ? 1
      : photoLayout === "split2"
      ? 2
      : photoLayout === "grid3"
      ? 3
      : photoLayout === "grid4"
      ? 4
      : 5;

  const [
    productImg1,
    productImg2,
    productImg3,
    productImg4,
    productImg5,
    platformLogoImg,
    sellerLogoImg,
  ] = await Promise.all([
    loadCanvasImage(config.imageUrl),
    needCount >= 2 && extraUrls[0] ? loadCanvasImage(extraUrls[0]) : Promise.resolve(null),
    needCount >= 3 && extraUrls[1] ? loadCanvasImage(extraUrls[1]) : Promise.resolve(null),
    needCount >= 4 && extraUrls[2] ? loadCanvasImage(extraUrls[2]) : Promise.resolve(null),
    needCount >= 5 && extraUrls[3] ? loadCanvasImage(extraUrls[3]) : Promise.resolve(null),
    preferredPlatformLogo ? loadCanvasImage(preferredPlatformLogo) : Promise.resolve(null),
    config.sellerLogoUrl ? loadCanvasImage(config.sellerLogoUrl) : Promise.resolve(null),
  ]);

  // Drop stale async render if a newer frame was requested while images were loading
  if (canvasRenderSeq.get(canvas) !== renderSeq) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const photoImgs = [productImg1, productImg2, productImg3, productImg4, productImg5];

  const formatMoney = (n: number) =>
    `${currencySymbol}${Math.round(n).toLocaleString("en-NG")}`;
  const formattedPrice = config.price > 0 ? formatMoney(config.price) : "";
  const formattedOldPrice =
    config.oldPrice > config.price && config.oldPrice > 0
      ? formatMoney(config.oldPrice)
      : "";
  const discountPercent =
    config.oldPrice > config.price && config.price > 0
      ? Math.round(((config.oldPrice - config.price) / config.oldPrice) * 100)
      : 0;
  const showDiscountPercent = discountPercent >= 5 && discountPercent <= 95;

  const rawDisplayTitle = config.title.trim() || "Your Product Title";
  const displayTitle =
    config.fontStyle === "impact" ? rawDisplayTitle.toUpperCase() : rawDisplayTitle;
  const highlightChips = String(config.highlights || "")
    .split(/[•|,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const hasHighlights = highlightChips.length > 0;

  const cleanSocial =
    config.showSocialHandle && config.socialHandle?.trim()
      ? config.socialHandle.trim().startsWith("@")
        ? config.socialHandle.trim()
        : `@${config.socialHandle.trim()}`
      : "";
  const hasQr = Boolean(config.showQrCode && config.qrUrl?.trim());
  const qrBoxSize = Math.round(112 * scaleFactor);

  const effectiveShopName = config.showSellerShopName ? config.sellerShopName.trim() : "";
  const hasSellerBrand = Boolean(sellerLogoImg || effectiveShopName);
  const baseLogoPx =
    config.sellerLogoScale !== undefined
      ? Math.round(70 * scaleFactor * sellerLogoScale)
      : getLogoPixelSize(logoSize, scaleFactor);
  const logoPx = Math.max(36, Math.min(180, baseLogoPx));
  const shopNameFontPx = Math.round(
    28 * scaleFactor * Math.sqrt(logoPx / Math.max(1, 70 * scaleFactor))
  );

  // Pre-measure typography block so lower panel height fits tightly (eliminates empty voids!)
  const titleSize = Math.round(56 * scaleFactor * titleScale);
  const priceSize = Math.round(64 * scaleFactor * priceScale);
  const phoneFontPx = Math.round(34 * scaleFactor * detailsScale);
  const metaFontPx = Math.round(25 * scaleFactor * detailsScale);
  const socialFontPx = Math.round(23 * scaleFactor * detailsScale);
  // Keep bottom-right Ji.Africa logo tastefully proportional to the phone number font size by default
  const platformLogoMaxH = Math.round(36 * scaleFactor * platformLogoScale);
  const platformLogoMaxW = Math.round(205 * scaleFactor * Math.min(1.25, platformLogoScale));

  ctx.save();
  ctx.font = buildDisplayFont(config.fontStyle, titleSize);
  const measuredTitleLines = wrapLines(ctx, displayTitle, contentW, 2);
  ctx.restore();

  const hasPromoTag = Boolean(config.promoTag.trim());
  const hasTagline = Boolean(config.tagline.trim());
  const hasPrice = Boolean(config.showPrice && formattedPrice);
  const hasCta = Boolean(config.ctaText?.trim());
  const hasPhone = Boolean(config.showPhone && config.phone.trim());
  const metaParts: string[] = [];
  if (config.showLocation && config.location.trim()) metaParts.push(config.location.trim());
  if (config.showCondition && config.condition.trim()) metaParts.push(config.condition.trim());
  const hasMeta = metaParts.length > 0;
  const hasSocial = Boolean(cleanSocial);
  const hasFooterRow =
    hasPhone ||
    hasMeta ||
    hasSocial ||
    alwaysShowPlatformLogo ||
    (hasSellerBrand && logoPlacement === "footer-right");

  const leftFooterEstimatedH =
    (hasPhone ? Math.round(phoneFontPx * 1.28) : 0) +
    (hasMeta ? Math.round(metaFontPx * 1.28) : 0) +
    (hasSocial ? Math.round(socialFontPx * 1.32) : 0);

  const footerContentH = Math.max(
    Math.round(74 * scaleFactor * detailsScale),
    leftFooterEstimatedH + 6,
    platformLogoMaxH + 14
  );

  // Compute exact needed height for the editorial block
  let neededTextH = 0;
  if (hasSellerBrand && logoPlacement === "footer-right" && textAlign === "center") {
    neededTextH += Math.round(logoPx + 18);
  }
  if (hasPromoTag) neededTextH += Math.round(36 * scaleFactor * detailsScale);
  neededTextH += measuredTitleLines.length * Math.round(titleSize * 1.18);
  if (hasTagline) neededTextH += Math.round(42 * scaleFactor * detailsScale);
  if (hasHighlights) neededTextH += Math.round(44 * scaleFactor * detailsScale);
  if (hasPrice) neededTextH += Math.round(priceSize * 1.24);
  if (hasCta || config.showJiTrust) neededTextH += Math.round(52 * scaleFactor * detailsScale);
  if (hasFooterRow) {
    const sellerFooterExtra =
      hasSellerBrand && logoPlacement === "footer-right" && textAlign === "left"
        ? Math.max(0, logoPx - 56) * 0.45
        : 0;
    const qrExtra = hasQr ? Math.max(0, qrBoxSize - 80) * 0.4 : 0;
    neededTextH += Math.round(footerContentH + 28 * scaleFactor + sellerFooterExtra + qrExtra);
  }
  const blockPadTop = Math.round(32 * scaleFactor);
  const blockPadBot = Math.round(36 * scaleFactor);
  const idealLowerPanelH = Math.min(
    Math.round(H * (isCompactH ? 0.56 : 0.53)),
    Math.max(Math.round(H * 0.25), neededTextH + blockPadTop + blockPadBot)
  );

  const needsHeaderBar = hasSellerBrand && logoPlacement === "header-bar";
  const headerBarH = needsHeaderBar ? Math.max(Math.round(84 * scaleFactor), logoPx + 30) : 0;

  // Helper to draw seller logo safely inside any corner of the photo rect
  const drawPhotoCornerLogo = (
    photoRect: { x: number; y: number; w: number; h: number },
    isPhotoDarkHint: boolean
  ) => {
    if (!hasSellerBrand) return;
    if (
      logoPlacement !== "photo-tl" &&
      logoPlacement !== "photo-tr" &&
      logoPlacement !== "photo-bl" &&
      logoPlacement !== "photo-br"
    ) {
      return;
    }

    const insetX = Math.round(36 * scaleFactor);
    const insetY = Math.round(34 * scaleFactor);
    const isRight = logoPlacement === "photo-tr" || logoPlacement === "photo-br";
    const isBottom = logoPlacement === "photo-bl" || logoPlacement === "photo-br";

    const usePill =
      logoBackdrop === "pill" ||
      (logoBackdrop === "auto" && (Boolean(effectiveShopName) || config.sellerLogoShape !== "clean"));

    const pillH = Math.max(logoPx, shopNameFontPx + 10) + (usePill ? 20 : 0);
    const anchorX = isRight ? photoRect.x + photoRect.w - insetX : photoRect.x + insetX;
    const anchorY = isBottom ? photoRect.y + photoRect.h - insetY - pillH : photoRect.y + insetY;

    drawSellerIdentityBadge(ctx, {
      sellerImg: sellerLogoImg,
      shape: config.sellerLogoShape,
      shopName: effectiveShopName,
      anchorX,
      anchorY,
      align: isRight ? "right" : "left",
      size: logoPx,
      textFontSize: shopNameFontPx,
      inkColor: usePill ? "#111827" : isPhotoDarkHint ? "#FFFFFF" : "#111827",
      borderColor: usePill ? "rgba(17,24,39,0.14)" : "rgba(255,255,255,0.65)",
      pillBg: usePill ? "rgba(255,255,255,0.92)" : null,
      pillBorder: usePill ? "rgba(17,24,39,0.08)" : null,
    });
  };

  // Shared modern typography + balanced footer renderer (supports left/center align, highlights, QR & side-by-side Split column!)
  const drawEditorialTypographyBlock = (opts: {
    startY: number;
    maxBottomY: number;
    primaryInk: string;
    secondaryInk: string;
    accentInk: string;
    dividerColor: string;
    pillBg: string;
    pillText: string;
    trustBg: string;
    trustBorder: string;
    trustInk: string;
    bounds?: { x: number; w: number; compact?: boolean };
  }) => {
    const {
      startY,
      maxBottomY,
      primaryInk,
      secondaryInk,
      accentInk,
      dividerColor,
      pillBg,
      pillText,
      trustBg,
      trustBorder,
      trustInk,
      bounds,
    } = opts;

    const bx = bounds ? bounds.x : padX;
    const bw = bounds ? bounds.w : contentW;
    const isNarrow = Boolean(bounds?.compact);
    const localScale = isNarrow ? 0.78 : 1;
    const isCentered = textAlign === "center" && !isNarrow;
    const centerX = bx + bw / 2;

    const showSellerInFooterRight = hasSellerBrand && logoPlacement === "footer-right";
    const showSellerTextPillOnBadgeRow =
      showSellerInFooterRight && !sellerLogoImg && Boolean(effectiveShopName) && !isCentered && !isNarrow;
    const showSellerCenteredTop = showSellerInFooterRight && isCentered;
    const showSellerBesidePrice =
      showSellerInFooterRight && !isCentered && !isNarrow && !showSellerTextPillOnBadgeRow;
    const showSellerNarrowTop = showSellerInFooterRight && isNarrow;

    const effLogoPx = Math.round(logoPx * (isNarrow ? 0.82 : 1));
    const effShopFontPx = Math.round(shopNameFontPx * (isNarrow ? 0.82 : 1));
    const effTitleSize = Math.round(titleSize * localScale);
    const effPriceSize = Math.round(priceSize * localScale);
    const effPhonePx = Math.round(phoneFontPx * (isNarrow ? 0.84 : 1));
    const effMetaPx = Math.round(metaFontPx * (isNarrow ? 0.84 : 1));
    const effPlatformMaxH = Math.round(platformLogoMaxH * (isNarrow ? 0.8 : 1));
    const effPlatformMaxW = Math.min(Math.round(bw * 0.44), Math.round(platformLogoMaxW * (isNarrow ? 0.78 : 1)));
    const effQrSize = Math.round(qrBoxSize * (isNarrow ? 0.8 : 1));

    const sellerMeasured =
      showSellerBesidePrice || showSellerCenteredTop || showSellerNarrowTop
        ? measureSellerBrand(
            ctx,
            sellerLogoImg,
            config.sellerLogoShape,
            effectiveShopName,
            effLogoPx,
            effShopFontPx
          )
        : { width: 0, height: 0, imgW: 0, textW: 0 };

    // Reserve right column for Seller Logo (or QR code when no seller logo sits beside title/price)
    const showQrBesideTitle = hasQr && !isCentered && !isNarrow && !showSellerBesidePrice;
    const showQrInFooter = hasQr && !showQrBesideTitle;

    const reservedRightW = showSellerBesidePrice
      ? Math.min(Math.round(bw * 0.36), Math.round(sellerMeasured.width + 44))
      : showQrBesideTitle
      ? effQrSize + 28
      : 0;

    let y = startY;

    // Optional centered/narrow top seller logo
    if (showSellerCenteredTop || showSellerNarrowTop) {
      const anchorX = showSellerCenteredTop ? Math.round(centerX - sellerMeasured.width / 2) : bx;
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX,
        anchorY: y,
        align: "left",
        size: effLogoPx,
        textFontSize: effShopFontPx,
        inkColor: primaryInk,
        borderColor: dividerColor,
        pillBg: null,
      });
      y += Math.max(effLogoPx, effShopFontPx + 10) + Math.round(14 * scaleFactor);
    }

    // 1. Optional subtle promo eyebrow
    if (hasPromoTag) {
      ctx.save();
      ctx.fillStyle = accentInk;
      ctx.font = `800 ${Math.round(23 * scaleFactor * detailsScale * localScale)}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = isCentered ? "center" : "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        config.promoTag.trim().toUpperCase().slice(0, 34),
        isCentered ? centerX : bx,
        y
      );
      ctx.restore();
      y += Math.round(35 * scaleFactor * detailsScale * localScale);
    }

    // 2. Refined Product Title (up to 2 lines — or 3 in narrow Split Magazine)
    ctx.save();
    ctx.fillStyle = primaryInk;
    ctx.font = buildDisplayFont(config.fontStyle, effTitleSize);
    ctx.textAlign = isCentered ? "center" : "left";
    ctx.textBaseline = "top";
    const titleMaxW = Math.max(180, bw - reservedRightW);
    const titleLines = wrapLines(ctx, displayTitle, titleMaxW, isNarrow ? 3 : 2);
    const titleTopY = y;
    for (const line of titleLines) {
      ctx.fillText(line, isCentered ? centerX : bx, y);
      y += Math.round(effTitleSize * 1.17);
    }
    ctx.restore();

    // 3. Optional Short Tagline / Subtitle
    if (hasTagline) {
      y += 4;
      const tagSize = Math.round(26 * scaleFactor * detailsScale * localScale);
      ctx.save();
      ctx.fillStyle = secondaryInk;
      ctx.font = `500 ${tagSize}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = isCentered ? "center" : "left";
      ctx.textBaseline = "top";
      const tagLines = wrapLines(ctx, config.tagline.trim(), titleMaxW, isNarrow ? 2 : 1);
      for (const tLine of tagLines) {
        ctx.fillText(tLine, isCentered ? centerX : bx, y);
        y += Math.round(tagSize * 1.34);
      }
      ctx.restore();
    }

    // 3b. Optional Quick Specs / Highlights Chips (e.g. Sizes S-XXL • Cotton Silk • Fast Delivery)
    if (hasHighlights) {
      y += Math.round(8 * scaleFactor);
      const specFont = Math.round(18 * scaleFactor * detailsScale * localScale);
      const gap = 10;
      ctx.save();
      ctx.font = `700 ${specFont}px ${resolveFontFamily("modern", false)}`;
      const pillDims = highlightChips.map((chip) => {
        const clean = chip.slice(0, 26);
        const padH = Math.round(specFont * 0.72);
        const h = Math.round(specFont * 1.72);
        const w = ctx.measureText(clean).width + padH * 2;
        return { label: clean, w, h };
      });
      ctx.restore();

      // Fit as many chips cleanly on one row as fit inside titleMaxW
      const fitting: typeof pillDims = [];
      let rowW = 0;
      for (const item of pillDims) {
        const addW = fitting.length > 0 ? gap + item.w : item.w;
        if (rowW + addW <= titleMaxW) {
          fitting.push(item);
          rowW += addW;
        }
      }
      let chipCursorX = isCentered ? Math.round(centerX - rowW / 2) : bx;
      for (const item of fitting) {
        drawInlinePill(
          ctx,
          chipCursorX,
          y,
          item.label,
          pillBg,
          dividerColor,
          pillText,
          specFont,
          false
        );
        chipCursorX += item.w + gap;
      }
      if (fitting.length > 0) {
        y += fitting[0].h + Math.round(8 * scaleFactor);
      }
    }

    // 4. Minimalist Price Row (supports left OR perfectly centered alignment!)
    if (hasPrice) {
      y += Math.round(10 * scaleFactor);
      const priceBaseline = y + Math.round(effPriceSize * 0.85);
      const oldSize = Math.round(32 * scaleFactor * priceScale * localScale);
      const badgeFont = Math.round(19 * scaleFactor * detailsScale * localScale);

      // Measure elements so centered mode aligns the entire price cluster symmetrically
      ctx.save();
      ctx.font = `900 ${effPriceSize}px ${resolveFontFamily("modern", false)}`;
      const mainPriceW = ctx.measureText(formattedPrice).width;
      ctx.font = `600 ${oldSize}px ${resolveFontFamily("modern", false)}`;
      const oldPriceW = formattedOldPrice ? ctx.measureText(formattedOldPrice).width : 0;
      const showInlineSave = showDiscountPercent && config.template !== "promo" && config.template !== "poster";
      ctx.font = `800 ${badgeFont}px ${resolveFontFamily("modern", false)}`;
      const saveW = showInlineSave
        ? ctx.measureText(`SAVE ${discountPercent}%`).width + Math.round(badgeFont * 1.56)
        : 0;
      const negW = config.isNegotiable
        ? ctx.measureText("NEGOTIABLE").width + Math.round(badgeFont * 1.56)
        : 0;
      ctx.restore();

      const maxRowW = Math.max(200, bw - reservedRightW);
      let clusterW = mainPriceW;
      const incOld = Boolean(formattedOldPrice && clusterW + 20 + oldPriceW <= maxRowW);
      if (incOld) clusterW += 20 + oldPriceW;
      const incSave = Boolean(showInlineSave && clusterW + 18 + saveW <= maxRowW);
      if (incSave) clusterW += 18 + saveW;
      const incNeg = Boolean(config.isNegotiable && clusterW + 14 + negW <= maxRowW);
      if (incNeg) clusterW += 14 + negW;

      let cursorX = isCentered ? Math.round(centerX - clusterW / 2) : bx;

      ctx.save();
      ctx.fillStyle = accentInk;
      ctx.font = `900 ${effPriceSize}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(formattedPrice, cursorX, priceBaseline);
      cursorX += mainPriceW + 20;

      if (incOld) {
        ctx.fillStyle = secondaryInk;
        ctx.font = `600 ${oldSize}px ${resolveFontFamily("modern", false)}`;
        ctx.fillText(formattedOldPrice, cursorX, priceBaseline - 4);
        ctx.strokeStyle = secondaryInk;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cursorX - 4, priceBaseline - oldSize * 0.36);
        ctx.lineTo(cursorX + oldPriceW + 4, priceBaseline - oldSize * 0.36);
        ctx.stroke();
        cursorX += oldPriceW + 18;
      }

      if (incSave) {
        const pillRes = drawInlinePill(
          ctx,
          cursorX,
          priceBaseline - Math.round(36 * scaleFactor * detailsScale * localScale),
          `SAVE ${discountPercent}%`,
          accentInk,
          null,
          getReadableTextColor(accentInk),
          badgeFont,
          false
        );
        cursorX += pillRes.width + 14;
      }

      if (incNeg) {
        drawInlinePill(
          ctx,
          cursorX,
          priceBaseline - Math.round(36 * scaleFactor * detailsScale * localScale),
          "NEGOTIABLE",
          pillBg,
          null,
          pillText,
          badgeFont,
          false
        );
      }

      ctx.restore();
      y += Math.round(effPriceSize * 1.1);
    }

    // 5. Optional CTA Chip + Safe Inline JI Trust Badge + Text-Only Seller Shop Pill (never collides with title!)
    if (hasCta || config.showJiTrust || showSellerTextPillOnBadgeRow) {
      y += Math.round(10 * scaleFactor);
      const chipFont = Math.round(20 * scaleFactor * detailsScale * localScale);
      const padXChip = Math.round(chipFont * 0.78);
      ctx.save();
      ctx.font = `800 ${chipFont}px ${resolveFontFamily("modern", false)}`;
      const ctaW =
        hasCta && config.ctaText
          ? ctx.measureText(config.ctaText.trim().slice(0, 30)).width + padXChip * 2
          : 0;
      const trustW = config.showJiTrust
        ? ctx.measureText("JI Trust Protected").width + padXChip * 2 + Math.round(chipFont * 1.25)
        : 0;
      const shopPillLabel = showSellerTextPillOnBadgeRow ? effectiveShopName.slice(0, 26) : "";
      const shopPillW = shopPillLabel
        ? ctx.measureText(shopPillLabel).width + padXChip * 2
        : 0;
      ctx.restore();

      const totalPillsW =
        ctaW +
        (ctaW > 0 && trustW > 0 ? 14 : 0) +
        trustW +
        ((ctaW > 0 || trustW > 0) && shopPillW > 0 ? 14 : 0) +
        shopPillW;
      let chipX = isCentered ? Math.round(centerX - totalPillsW / 2) : bx;

      if (hasCta && config.ctaText) {
        const res = drawInlinePill(
          ctx,
          chipX,
          y,
          config.ctaText.trim(),
          pillBg,
          dividerColor,
          pillText,
          chipFont,
          false
        );
        chipX += res.width + 14;
      }

      if (config.showJiTrust) {
        const res = drawInlinePill(
          ctx,
          chipX,
          y,
          "JI Trust Protected",
          trustBg,
          trustBorder,
          trustInk,
          chipFont,
          true
        );
        chipX += res.width + 14;
      }

      if (shopPillLabel && chipX + shopPillW <= bx + bw) {
        drawInlinePill(
          ctx,
          chipX,
          y,
          shopPillLabel,
          pillBg,
          dividerColor,
          primaryInk,
          chipFont,
          false
        );
      }

      y += Math.round(44 * scaleFactor * detailsScale * localScale);
    }

    // Draw Seller Brand OR Scannable QR cleanly on the right side of the editorial block
    if (showSellerBesidePrice) {
      const sellerY = titleTopY + Math.max(0, Math.round((y - titleTopY - effLogoPx) * 0.32));
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: bx + bw,
        anchorY: sellerY,
        align: "right",
        size: effLogoPx,
        textFontSize: effShopFontPx,
        inkColor: primaryInk,
        borderColor: dividerColor,
        pillBg: null,
      });
    } else if (showQrBesideTitle && config.qrUrl) {
      const qrY = titleTopY + Math.max(0, Math.round((y - titleTopY - effQrSize) * 0.2));
      drawQrBadge(
        ctx,
        config.qrUrl,
        bx + bw,
        qrY,
        "right",
        effQrSize,
        config.qrLabel || "SCAN TO CHAT"
      );
    }

    // 6. Hairline Divider + Contact / Location / Dedicated Social Handle + Optional QR + Balanced Live Ji.Africa Logo
    if (hasFooterRow) {
      const effSocialPx = Math.round(socialFontPx * (isNarrow ? 0.86 : 1));
      const qrFooterH = showQrInFooter ? effQrSize + Math.round(effQrSize * 0.16) : 0;
      const effLeftLinesH =
        (hasPhone ? Math.round(effPhonePx * 1.28) : 0) +
        (hasMeta ? Math.round(effMetaPx * 1.28) : 0) +
        (hasSocial ? Math.round(effSocialPx * 1.32) : 0);
      const footerH = Math.max(footerContentH, effLeftLinesH + 6, qrFooterH);
      const footerY = Math.max(y + Math.round(20 * scaleFactor), maxBottomY - footerH);

      ctx.save();
      ctx.strokeStyle = dividerColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, footerY - 14);
      ctx.lineTo(bx + bw, footerY - 14);
      ctx.stroke();
      ctx.restore();

      // Draw bottom-right Ji.Africa logo (+ optional mini QR) FIRST so we measure exact width and never squeeze left text needlessly
      const contactBlockH = Math.max(footerH - 6, effLeftLinesH);
      const logoTopY = footerY + Math.max(0, Math.round((contactBlockH - effPlatformMaxH) / 2));
      const contrastBackdrop = usedContrastFallbackLogo
        ? surfaceIsDark
          ? "rgba(255,255,255,0.92)"
          : "rgba(17,24,39,0.88)"
        : null;

      const drawnLogo = drawBrandLogo(
        ctx,
        platformLogoImg,
        bx + bw,
        logoTopY,
        effPlatformMaxW,
        effPlatformMaxH,
        "right",
        config.platformSiteName,
        primaryInk,
        accentInk,
        contrastBackdrop
      );

      let rightOccupiedW = Math.max(drawnLogo.width, 60);
      if (showQrInFooter && config.qrUrl) {
        const smallQr = Math.min(effQrSize, Math.round(footerH * 0.86));
        const qrAnchorX = bx + bw - drawnLogo.width - 14;
        const qrAnchorY = footerY + Math.max(0, Math.round((contactBlockH - smallQr * 1.16) / 2));
        drawQrBadge(
          ctx,
          config.qrUrl,
          qrAnchorX,
          qrAnchorY,
          "right",
          smallQr,
          config.qrLabel || "SCAN"
        );
        rightOccupiedW += smallQr + 16;
      }

      const leftMaxW = Math.max(190, bw - rightOccupiedW - 22);
      const modernFont = resolveFontFamily("modern", false);

      let contactY = footerY;
      const phoneIconSize = Math.round(27 * scaleFactor * detailsScale * (isNarrow ? 0.84 : 1));

      if (hasPhone) {
        ctx.save();
        const fittedPhone = fitSingleLineText(
          ctx,
          config.phone.trim(),
          800,
          modernFont,
          effPhonePx,
          Math.max(18, Math.round(effPhonePx * 0.76)),
          leftMaxW - phoneIconSize - 12
        );
        drawPhoneVector(ctx, bx, contactY + Math.round(fittedPhone.fontSize * 0.08), phoneIconSize, accentInk);
        ctx.fillStyle = primaryInk;
        ctx.font = `800 ${fittedPhone.fontSize}px ${modernFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(fittedPhone.text, bx + phoneIconSize + 12, contactY - 1);
        ctx.restore();
        contactY += Math.round(effPhonePx * 1.28);
      }

      if (hasMeta) {
        const pinSize = Math.round(23 * scaleFactor * detailsScale * (isNarrow ? 0.84 : 1));
        ctx.save();
        const fittedMeta = fitSingleLineText(
          ctx,
          metaParts.join("  •  "),
          600,
          modernFont,
          effMetaPx,
          Math.max(15, Math.round(effMetaPx * 0.74)),
          leftMaxW - pinSize - 10
        );
        drawPinVector(ctx, bx, contactY + 2, pinSize, secondaryInk);
        ctx.fillStyle = secondaryInk;
        ctx.font = `600 ${fittedMeta.fontSize}px ${modernFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(fittedMeta.text, bx + pinSize + 10, contactY);
        ctx.restore();
        contactY += Math.round(effMetaPx * 1.28);
      }

      if (hasSocial) {
        ctx.save();
        const fittedSocial = fitSingleLineText(
          ctx,
          cleanSocial,
          700,
          modernFont,
          effSocialPx,
          Math.max(14, Math.round(effSocialPx * 0.7)),
          leftMaxW
        );
        ctx.fillStyle = accentInk;
        ctx.font = `700 ${fittedSocial.fontSize}px ${modernFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(fittedSocial.text, bx, contactY);
        ctx.restore();
      }
    }
  };

  // Optional Clean Safe Header Bar (when user chooses "Above Photo (Header)")
  const drawSafeHeaderBar = (bgHex: string, inkHex: string, borderHex: string) => {
    if (!needsHeaderBar) return;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, headerBarH);
    const badgeH = Math.max(logoPx, shopNameFontPx + 10);
    drawSellerIdentityBadge(ctx, {
      sellerImg: sellerLogoImg,
      shape: config.sellerLogoShape,
      shopName: effectiveShopName,
      anchorX: padX,
      anchorY: Math.round((headerBarH - badgeH) / 2),
      align: "left",
      size: logoPx,
      textFontSize: shopNameFontPx,
      inkColor: inkHex,
      borderColor: borderHex,
      pillBg: null,
    });
  };

  // =========================================================================
  // TEMPLATE 1: EDITORIAL FULL-BLEED (Seamless Photo + Silky Gradient Fade)
  // =========================================================================
  if (config.template === "editorial") {
    ctx.fillStyle = palette.deepBg;
    ctx.fillRect(0, 0, W, H);

    drawSafeHeaderBar(palette.deepBg, "#FFFFFF", "rgba(255,255,255,0.28)");

    const photoRect = { x: 0, y: headerBarH, w: W, h: H - headerBarH, radius: 0 };
    drawPhotoStage(
      ctx,
      photoImgs,
      photoLayout,
      photoRect,
      config.transform,
      slotTransforms,
      palette.deepBg,
      "#FFFFFF",
      palette.deepBg,
      photoFilter
    );

    const textStartY = H - idealLowerPanelH;
    const fadeStart = Math.max(headerBarH + 40, textStartY - Math.round(H * 0.22));
    const botGrad = ctx.createLinearGradient(0, fadeStart, 0, H);
    botGrad.addColorStop(0, hexToRgba(palette.deepBg, 0));
    botGrad.addColorStop(0.36, hexToRgba(palette.deepBg, 0.72));
    botGrad.addColorStop(0.64, hexToRgba(palette.deepBg, 0.94));
    botGrad.addColorStop(1, palette.deepBg);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, fadeStart, W, H - fadeStart);

    // Draw photo-corner logo only inside visible photo area above the text fade
    drawPhotoCornerLogo(
      { x: 0, y: headerBarH, w: W, h: Math.max(240, textStartY - headerBarH) },
      true
    );

    const brightAccent = ensureReadableAccentOnDark(palette.accent, palette.deepBg, 5.4);

    drawEditorialTypographyBlock({
      startY: textStartY + blockPadTop,
      maxBottomY: H - blockPadBot,
      primaryInk: "#FFFFFF",
      secondaryInk: "rgba(255,255,255,0.76)",
      accentInk: brightAccent,
      dividerColor: "rgba(255,255,255,0.22)",
      pillBg: "rgba(255,255,255,0.14)",
      pillText: "#FFFFFF",
      trustBg: "rgba(16, 185, 129, 0.22)",
      trustBorder: "rgba(110, 231, 183, 0.48)",
      trustInk: "#A7F3D0",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 2: CLASSIC BOUTIQUE (Airy Warm Ivory / Auto-Pastel Studio)
  // =========================================================================
  if (config.template === "boutique") {
    ctx.fillStyle = palette.softBg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, W, 10);

    const topOffset = 10;
    if (needsHeaderBar) {
      const badgeH = Math.max(logoPx, shopNameFontPx + 10);
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: padX,
        anchorY: topOffset + Math.round((headerBarH - badgeH) / 2),
        align: "left",
        size: logoPx,
        textFontSize: shopNameFontPx,
        inkColor: "#111827",
        borderColor: hexToRgba(palette.accent, 0.25),
        pillBg: null,
      });
    }

    const imgY = topOffset + (needsHeaderBar ? headerBarH + 8 : Math.round(44 * scaleFactor));
    const imgH = H - imgY - idealLowerPanelH;
    const photoRect = { x: padX, y: imgY, w: contentW, h: imgH, radius: 28 };

    ctx.save();
    ctx.shadowColor = "rgba(17, 24, 39, 0.12)";
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h, photoRect.radius);
    ctx.fill();
    ctx.restore();

    drawPhotoStage(
      ctx,
      photoImgs,
      photoLayout,
      photoRect,
      config.transform,
      slotTransforms,
      "#FFFFFF",
      "#6B7280",
      "#FFFFFF",
      photoFilter
    );

    drawPhotoCornerLogo(photoRect, false);

    const safeAccent = ensureReadableAccentOnLight(palette.accent, palette.softBg, 4.8);

    drawEditorialTypographyBlock({
      startY: imgY + imgH + blockPadTop,
      maxBottomY: H - blockPadBot,
      primaryInk: "#111827",
      secondaryInk: "#6B7280",
      accentInk: safeAccent,
      dividerColor: "rgba(17,24,39,0.12)",
      pillBg: hexToRgba(safeAccent, 0.12),
      pillText: safeAccent,
      trustBg: "rgba(5, 150, 105, 0.12)",
      trustBorder: "rgba(5, 150, 105, 0.34)",
      trustInk: "#047857",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 3: LUXE GLASS (Deep Mood + Ambient Glow + Frosted Glass Card)
  // =========================================================================
  if (config.template === "luxe") {
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, palette.deepBg);
    bgGrad.addColorStop(1, "#07090F");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(
      W * 0.5,
      H * 0.34,
      40,
      W * 0.5,
      H * 0.34,
      W * 0.72
    );
    glow.addColorStop(0, hexToRgba(palette.accent, 0.38));
    glow.addColorStop(1, hexToRgba(palette.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    if (needsHeaderBar) {
      const badgeH = Math.max(logoPx, shopNameFontPx + 10);
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: padX,
        anchorY: Math.round((headerBarH - badgeH) / 2) + 8,
        align: "left",
        size: logoPx,
        textFontSize: shopNameFontPx,
        inkColor: "#FFFFFF",
        borderColor: "rgba(255,255,255,0.28)",
        pillBg: null,
      });
    }

    const imgY = needsHeaderBar ? headerBarH + 14 : Math.round(46 * scaleFactor);
    const glassGap = Math.round(22 * scaleFactor);
    const glassBottomPad = Math.round(34 * scaleFactor);
    const glassH = idealLowerPanelH - 6;
    const imgH = H - imgY - glassH - glassGap - glassBottomPad;
    const photoRect = { x: padX, y: imgY, w: contentW, h: imgH, radius: 30 };

    drawPhotoStage(
      ctx,
      photoImgs,
      photoLayout,
      photoRect,
      config.transform,
      slotTransforms,
      "#111827",
      "#E5E7EB",
      "#0F172A",
      photoFilter
    );

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h, photoRect.radius);
    ctx.stroke();
    ctx.restore();

    drawPhotoCornerLogo(photoRect, true);

    const glassY = imgY + imgH + glassGap;
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(padX - 18, glassY, contentW + 36, glassH, 30);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const brightAccent = ensureReadableAccentOnDark(palette.accent, palette.deepBg, 5.4);

    drawEditorialTypographyBlock({
      startY: glassY + Math.round(28 * scaleFactor),
      maxBottomY: glassY + glassH - Math.round(22 * scaleFactor),
      primaryInk: "#FFFFFF",
      secondaryInk: "rgba(255,255,255,0.72)",
      accentInk: brightAccent,
      dividerColor: "rgba(255,255,255,0.16)",
      pillBg: hexToRgba(brightAccent, 0.18),
      pillText: brightAccent,
      trustBg: "rgba(16, 185, 129, 0.18)",
      trustBorder: "rgba(110, 231, 183, 0.45)",
      trustInk: "#A7F3D0",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 4: GALLERY FRAME (Minimalist Lookbook / Luxury Catalog Card)
  // =========================================================================
  if (config.template === "gallery") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    // Delicate inner museum frame border around whole canvas
    const frameInset = Math.round(24 * scaleFactor);
    ctx.save();
    ctx.strokeStyle = hexToRgba(palette.accent, 0.25);
    ctx.lineWidth = 2;
    ctx.strokeRect(frameInset, frameInset, W - frameInset * 2, H - frameInset * 2);
    ctx.restore();

    if (needsHeaderBar) {
      const badgeH = Math.max(logoPx, shopNameFontPx + 10);
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: padX,
        anchorY: frameInset + Math.round((headerBarH - badgeH) / 2),
        align: "left",
        size: logoPx,
        textFontSize: shopNameFontPx,
        inkColor: "#111827",
        borderColor: "rgba(17,24,39,0.15)",
        pillBg: null,
      });
    }

    const imgY = frameInset + (needsHeaderBar ? headerBarH + 6 : Math.round(32 * scaleFactor));
    const imgH = H - imgY - idealLowerPanelH - frameInset;
    const photoRect = { x: padX, y: imgY, w: contentW, h: imgH, radius: 14 };

    drawPhotoStage(
      ctx,
      photoImgs,
      photoLayout,
      photoRect,
      config.transform,
      slotTransforms,
      "#F9FAFB",
      "#6B7280",
      "#FFFFFF",
      photoFilter
    );

    ctx.save();
    ctx.strokeStyle = "rgba(17,24,39,0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h, photoRect.radius);
    ctx.stroke();
    ctx.restore();

    drawPhotoCornerLogo(photoRect, false);

    const safeAccent = ensureReadableAccentOnLight(palette.accent, "#FFFFFF", 4.8);

    drawEditorialTypographyBlock({
      startY: imgY + imgH + blockPadTop,
      maxBottomY: H - frameInset - Math.round(26 * scaleFactor),
      primaryInk: "#111827",
      secondaryInk: "#6B7280",
      accentInk: safeAccent,
      dividerColor: "rgba(17,24,39,0.12)",
      pillBg: hexToRgba(safeAccent, 0.1),
      pillText: safeAccent,
      trustBg: "rgba(5, 150, 105, 0.1)",
      trustBorder: "rgba(5, 150, 105, 0.3)",
      trustInk: "#047857",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 5: FLASH PROMO (Modern High-Impact Offer + Discount Seal)
  // =========================================================================
  if (config.template === "promo") {
    const baseColor = palette.accent;
    const baseIsLight = isLightColor(baseColor);
    const baseInk = getReadableTextColor(baseColor);

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, baseColor);
    bgGrad.addColorStop(1, mixHex(baseColor, baseIsLight ? "#D1D5DB" : "#07090F", 0.38));
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric accent arc in background
    ctx.save();
    ctx.fillStyle = baseIsLight ? "rgba(17,24,39,0.04)" : "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.arc(W * 0.92, H * 0.12, W * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (needsHeaderBar) {
      const badgeH = Math.max(logoPx, shopNameFontPx + 10);
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: padX,
        anchorY: Math.round((headerBarH - badgeH) / 2) + 8,
        align: "left",
        size: logoPx,
        textFontSize: shopNameFontPx,
        inkColor: baseInk,
        borderColor: baseIsLight ? "rgba(17,24,39,0.22)" : "rgba(255,255,255,0.35)",
        pillBg: null,
      });
    }

    const imgY = needsHeaderBar ? headerBarH + 14 : Math.round(48 * scaleFactor);
    const imgH = H - imgY - idealLowerPanelH;
    const photoRect = { x: padX - 10, y: imgY, w: contentW + 20, h: imgH, radius: 34 };

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.24)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h, photoRect.radius);
    ctx.fill();
    ctx.restore();

    drawPhotoStage(
      ctx,
      photoImgs,
      photoLayout,
      photoRect,
      config.transform,
      slotTransforms,
      "#FFFFFF",
      "#6B7280",
      "#FFFFFF",
      photoFilter
    );

    drawPhotoCornerLogo(photoRect, false);

    // Eye-catching circular discount seal at bottom-right overlap of the photo frame (never covers heads!)
    if (showDiscountPercent) {
      const sealR = Math.round(72 * scaleFactor);
      const sealBg = baseIsLight ? "#111827" : "#FEF08A";
      const sealInk = baseIsLight ? "#FFFFFF" : "#111827";
      drawDiscountSeal(
        ctx,
        photoRect.x + photoRect.w - sealR - 14,
        photoRect.y + photoRect.h - Math.round(sealR * 0.45),
        sealR,
        discountPercent,
        sealBg,
        sealInk
      );
    }

    drawEditorialTypographyBlock({
      startY: imgY + imgH + blockPadTop,
      maxBottomY: H - blockPadBot,
      primaryInk: baseInk,
      secondaryInk: baseIsLight ? "rgba(17,24,39,0.74)" : "rgba(255,255,255,0.8)",
      accentInk: baseIsLight ? "#111827" : "#FEF08A",
      dividerColor: baseIsLight ? "rgba(17,24,39,0.16)" : "rgba(255,255,255,0.24)",
      pillBg: baseIsLight ? "rgba(17,24,39,0.1)" : "rgba(255,255,255,0.18)",
      pillText: baseInk,
      trustBg: baseIsLight ? "rgba(5, 150, 105, 0.14)" : "rgba(16, 185, 129, 0.25)",
      trustBorder: baseIsLight ? "rgba(5, 150, 105, 0.35)" : "rgba(167, 243, 208, 0.55)",
      trustInk: baseIsLight ? "#065F46" : "#ECFDF5",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 7: SPLIT MAGAZINE (Side-by-Side Catalog on 1:1/4:5, Editorial Band on 9:16)
  // =========================================================================
  if (config.template === "split") {
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, palette.deepBg);
    bgGrad.addColorStop(1, mixHex(palette.deepBg, "#000000", 0.35));
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const brightAccent = ensureReadableAccentOnDark(palette.accent, palette.deepBg, 5.4);

    if (H <= 1400) {
      // Side-by-Side Magazine Spread on 1:1 Square & 4:5 Post!
      const leftW = Math.round(W * 0.51);
      const photoRect = { x: 0, y: 0, w: leftW, h: H, radius: 0 };
      drawPhotoStage(
        ctx,
        photoImgs,
        photoLayout,
        photoRect,
        config.transform,
        slotTransforms,
        "#111827",
        "#E5E7EB",
        palette.deepBg,
        photoFilter
      );
      drawPhotoCornerLogo(photoRect, true);

      // Crisp vertical accent divider bar
      ctx.fillStyle = brightAccent;
      ctx.fillRect(leftW, 0, 8, H);

      const rightPad = 42;
      drawEditorialTypographyBlock({
        startY: Math.round(H * 0.08),
        maxBottomY: H - Math.round(H * 0.06),
        primaryInk: "#FFFFFF",
        secondaryInk: "rgba(255,255,255,0.75)",
        accentInk: brightAccent,
        dividerColor: "rgba(255,255,255,0.2)",
        pillBg: "rgba(255,255,255,0.14)",
        pillText: "#FFFFFF",
        trustBg: "rgba(16, 185, 129, 0.22)",
        trustBorder: "rgba(110, 231, 183, 0.48)",
        trustInk: "#A7F3D0",
        bounds: { x: leftW + 8 + rightPad, w: W - leftW - 8 - rightPad * 2, compact: true },
      });
    } else {
      // Tall 9:16 Story: Full-bleed editorial split with bold horizontal accent stripe
      drawSafeHeaderBar(palette.deepBg, "#FFFFFF", "rgba(255,255,255,0.26)");
      const splitY = H - idealLowerPanelH;
      const photoRect = { x: 0, y: headerBarH, w: W, h: splitY - headerBarH, radius: 0 };
      drawPhotoStage(
        ctx,
        photoImgs,
        photoLayout,
        photoRect,
        config.transform,
        slotTransforms,
        "#111827",
        "#E5E7EB",
        palette.deepBg,
        photoFilter
      );
      drawPhotoCornerLogo(photoRect, true);

      ctx.fillStyle = brightAccent;
      ctx.fillRect(0, splitY, W, 10);

      drawEditorialTypographyBlock({
        startY: splitY + 10 + blockPadTop,
        maxBottomY: H - blockPadBot,
        primaryInk: "#FFFFFF",
        secondaryInk: "rgba(255,255,255,0.76)",
        accentInk: brightAccent,
        dividerColor: "rgba(255,255,255,0.2)",
        pillBg: "rgba(255,255,255,0.14)",
        pillText: "#FFFFFF",
        trustBg: "rgba(16, 185, 129, 0.22)",
        trustBorder: "rgba(110, 231, 183, 0.48)",
        trustInk: "#A7F3D0",
      });
    }
    return;
  }

  // =========================================================================
  // TEMPLATE 8: STREET DEAL POSTER (Bold Framed Poster + High-Energy Sale Ribbon)
  // =========================================================================
  if (config.template === "poster") {
    const borderW = Math.round(24 * scaleFactor);
    const frameAccent = ensureReadableAccentOnLight(palette.accent, "#FFFDF9", 4.8);

    ctx.fillStyle = frameAccent;
    ctx.fillRect(0, 0, W, H);

    // Inner bright poster sheet
    const sheetX = borderW;
    const sheetY = borderW;
    const sheetW = W - borderW * 2;
    const sheetH = H - borderW * 2;
    ctx.fillStyle = "#FFFDF9";
    ctx.beginPath();
    ctx.roundRect(sheetX, sheetY, sheetW, sheetH, 26);
    ctx.fill();

    if (needsHeaderBar) {
      const badgeH = Math.max(logoPx, shopNameFontPx + 10);
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: padX,
        anchorY: sheetY + Math.round((headerBarH - badgeH) / 2),
        align: "left",
        size: logoPx,
        textFontSize: shopNameFontPx,
        inkColor: "#111827",
        borderColor: hexToRgba(frameAccent, 0.3),
        pillBg: null,
      });
    }

    const imgPad = Math.round(32 * scaleFactor);
    const imgY = sheetY + (needsHeaderBar ? headerBarH + 6 : imgPad);
    const imgH = H - borderW - imgY - idealLowerPanelH + Math.round(10 * scaleFactor);
    const photoRect = {
      x: sheetX + imgPad,
      y: imgY,
      w: sheetW - imgPad * 2,
      h: Math.max(240, imgH),
      radius: 22,
    };

    drawPhotoStage(
      ctx,
      photoImgs,
      photoLayout,
      photoRect,
      config.transform,
      slotTransforms,
      "#F3F4F6",
      "#6B7280",
      "#FFFDF9",
      photoFilter
    );

    ctx.save();
    ctx.strokeStyle = hexToRgba(frameAccent, 0.25);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h, photoRect.radius);
    ctx.stroke();
    ctx.restore();

    drawPhotoCornerLogo(photoRect, false);

    // High-energy discount seal or promo ribbon badge on lower-right corner of photo frame
    if (showDiscountPercent) {
      const sealR = Math.round(70 * scaleFactor);
      drawDiscountSeal(
        ctx,
        photoRect.x + photoRect.w - sealR - 14,
        photoRect.y + photoRect.h - Math.round(sealR * 0.42),
        sealR,
        discountPercent,
        frameAccent,
        getReadableTextColor(frameAccent)
      );
    }

    drawEditorialTypographyBlock({
      startY: photoRect.y + photoRect.h + Math.round(28 * scaleFactor),
      maxBottomY: H - borderW - Math.round(24 * scaleFactor),
      primaryInk: "#111827",
      secondaryInk: "#52525B",
      accentInk: frameAccent,
      dividerColor: hexToRgba(frameAccent, 0.22),
      pillBg: hexToRgba(frameAccent, 0.12),
      pillText: frameAccent,
      trustBg: "rgba(5, 150, 105, 0.12)",
      trustBorder: "rgba(5, 150, 105, 0.35)",
      trustInk: "#047857",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 6: CLEAN SHOWCASE (Seamless Photo Top + Color-Matched Base)
  // =========================================================================
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  drawSafeHeaderBar("#FFFFFF", "#111827", "rgba(17,24,39,0.14)");

  const splitY = H - idealLowerPanelH;
  const photoRect = { x: 0, y: headerBarH, w: W, h: splitY - headerBarH, radius: 0 };

  drawPhotoStage(
    ctx,
    photoImgs,
    photoLayout,
    photoRect,
    config.transform,
    slotTransforms,
    "#FFFFFF",
    "#6B7280",
    "#FFFFFF",
    photoFilter
  );

  drawPhotoCornerLogo(photoRect, false);

  const lowerBg = palette.accent;
  const lowerInk = getReadableTextColor(lowerBg);
  const lowerIsLight = isLightColor(lowerBg);

  const lowerGrad = ctx.createLinearGradient(0, splitY, 0, H);
  lowerGrad.addColorStop(0, lowerBg);
  lowerGrad.addColorStop(1, mixHex(lowerBg, lowerIsLight ? "#E5E7EB" : "#090D16", 0.28));
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(0, splitY, W, H - splitY);

  // Subtle decorative curve overlap into photo
  ctx.fillStyle = lowerBg;
  ctx.beginPath();
  ctx.moveTo(0, splitY + 8);
  ctx.quadraticCurveTo(W / 2, splitY - 28, W, splitY + 8);
  ctx.lineTo(W, splitY + 28);
  ctx.lineTo(0, splitY + 28);
  ctx.closePath();
  ctx.fill();

  drawEditorialTypographyBlock({
    startY: splitY + Math.round(28 * scaleFactor),
    maxBottomY: H - blockPadBot,
    primaryInk: lowerInk,
    secondaryInk: lowerIsLight ? "rgba(17,24,39,0.72)" : "rgba(255,255,255,0.78)",
    accentInk: lowerIsLight ? "#111827" : "#FEF08A",
    dividerColor: lowerIsLight ? "rgba(17,24,39,0.16)" : "rgba(255,255,255,0.22)",
    pillBg: lowerIsLight ? "rgba(17,24,39,0.1)" : "rgba(255,255,255,0.16)",
    pillText: lowerInk,
    trustBg: lowerIsLight ? "rgba(5, 150, 105, 0.14)" : "rgba(16, 185, 129, 0.24)",
    trustBorder: lowerIsLight ? "rgba(5, 150, 105, 0.34)" : "rgba(167, 243, 208, 0.52)",
    trustInk: lowerIsLight ? "#065F46" : "#ECFDF5",
  });
}
