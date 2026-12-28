"use client";

export type FlyerTemplate =
  | "editorial"
  | "boutique"
  | "luxe"
  | "showcase"
  | "gallery"
  | "promo";

export type FlyerAspect = "story" | "post" | "square";
export type FlyerFontStyle = "modern" | "classic";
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
  sellerLogoScale?: number; // 0.6 - 1.8 (default 1)
  platformLogoScale?: number; // 0.85 - 1.45 (default 1.1)

  title: string;
  tagline: string;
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
  showJiTrust: boolean;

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
  if (style === "classic" && isDisplay) {
    return 'Georgia, "Times New Roman", Cambria, serif';
  }
  return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = String(text || "").trim().replace(/\s+/g, " ");
  if (!clean) return [];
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
  placeholderText = "Upload a product photo to preview"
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
  if (b !== 100 || c !== 100) {
    ctx.filter = `brightness(${b}%) contrast(${c}%)`;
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
  gutterColor: string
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
    drawSinglePhotoRect(ctx, getImg(0), rect, getTransform(0), fallbackBg, emptyLabelColor);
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
      "Photo 1"
    );
    drawSinglePhotoRect(
      ctx,
      getImg(1),
      { x: x + colW + gap, y, w: w - colW - gap, h, radius: 0 },
      getTransform(1),
      fallbackBg,
      emptyLabelColor,
      "Add Photo 2"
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
      "Main Photo"
    );
    drawSinglePhotoRect(
      ctx,
      getImg(1),
      { x: rightX, y, w: rightW, h: topH, radius: 0 },
      getTransform(1),
      fallbackBg,
      emptyLabelColor,
      "Add Photo 2"
    );
    drawSinglePhotoRect(
      ctx,
      getImg(2),
      { x: rightX, y: y + topH + gap, w: rightW, h: botH, radius: 0 },
      getTransform(2),
      fallbackBg,
      emptyLabelColor,
      "Add Photo 3"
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
        c.label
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
        c.label
      );
    }
  } else {
    // grid5hero: 1 Spotlight Hero + 2x2 Mini Grid (adapts automatically to tall vs square/post aspect)
    if (h > w * 1.05) {
      // Tall 9:16 canvas: Hero top (52%) + 2x2 grid below (48%)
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
        "Main Hero Photo"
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
          c.label
        );
      }
    } else {
      // Square / 4:5 canvas: Hero left (50%) + 2x2 grid right (50%)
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
        "Main Hero Photo"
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
          c.label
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

    const padX = contrastBackdrop ? 18 : 0;
    const padY = contrastBackdrop ? 10 : 0;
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

export async function renderFlyerToCanvas(
  canvas: HTMLCanvasElement,
  config: FlyerRenderConfig
): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { width: W, height: H } = FLYER_ASPECT_DIMENSIONS[config.aspect];
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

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
  const slotTransforms = config.slotTransforms || [];

  const titleScale = Math.max(0.72, Math.min(1.45, Number(config.titleScale ?? 1) || 1));
  const priceScale = Math.max(0.72, Math.min(1.45, Number(config.priceScale ?? 1) || 1));
  const detailsScale = Math.max(0.75, Math.min(1.35, Number(config.detailsScale ?? 1) || 1));
  const sellerLogoScale = Math.max(0.55, Math.min(1.85, Number(config.sellerLogoScale ?? 1) || 1));
  const platformLogoScale = Math.max(
    0.85,
    Math.min(1.45, Number(config.platformLogoScale ?? 1.1) || 1.1)
  );

  // Platform logo is ALWAYS shown prominently in the bottom-right footer (cannot be removed)
  const alwaysShowPlatformLogo = true;

  const surfaceIsDark =
    config.template === "editorial" ||
    config.template === "luxe" ||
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

  const photoImgs = [productImg1, productImg2, productImg3, productImg4, productImg5];

  const formattedPrice =
    config.price > 0 ? `₦${Math.round(config.price).toLocaleString("en-NG")}` : "";
  const formattedOldPrice =
    config.oldPrice > config.price && config.oldPrice > 0
      ? `₦${Math.round(config.oldPrice).toLocaleString("en-NG")}`
      : "";
  const discountPercent =
    config.oldPrice > config.price && config.price > 0
      ? Math.round(((config.oldPrice - config.price) / config.oldPrice) * 100)
      : 0;
  const showDiscountPercent = discountPercent >= 5 && discountPercent <= 95;

  const displayTitle = config.title.trim() || "Your Product Title";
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
  const platformLogoMaxH = Math.round(68 * scaleFactor * platformLogoScale);
  const platformLogoMaxW = Math.round(340 * scaleFactor * Math.min(1.25, platformLogoScale));

  ctx.save();
  ctx.font = `${config.fontStyle === "classic" ? "700" : "800"} ${titleSize}px ${resolveFontFamily(
    config.fontStyle,
    true
  )}`;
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
  const hasFooterRow =
    hasPhone ||
    hasMeta ||
    alwaysShowPlatformLogo ||
    (hasSellerBrand && logoPlacement === "footer-right");

  const footerContentH = Math.max(
    Math.round(86 * scaleFactor * detailsScale),
    platformLogoMaxH + 14
  );

  // Compute exact needed height for the editorial block
  let neededTextH = 0;
  if (hasPromoTag) neededTextH += Math.round(36 * scaleFactor * detailsScale);
  neededTextH += measuredTitleLines.length * Math.round(titleSize * 1.18);
  if (hasTagline) neededTextH += Math.round(42 * scaleFactor * detailsScale);
  if (hasPrice) neededTextH += Math.round(priceSize * 1.24);
  if (hasCta || config.showJiTrust) neededTextH += Math.round(52 * scaleFactor * detailsScale);
  if (hasFooterRow) {
    const sellerFooterExtra =
      hasSellerBrand && logoPlacement === "footer-right" && alwaysShowPlatformLogo
        ? Math.max(0, logoPx - 56) * 0.45
        : 0;
    neededTextH += Math.round(footerContentH + 28 * scaleFactor + sellerFooterExtra);
  }
  const blockPadTop = Math.round(32 * scaleFactor);
  const blockPadBot = Math.round(36 * scaleFactor);
  const idealLowerPanelH = Math.min(
    Math.round(H * (isCompactH ? 0.5 : 0.48)),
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

  // Shared modern typography + balanced footer renderer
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
    } = opts;

    const showSellerInFooterRight = hasSellerBrand && logoPlacement === "footer-right";
    // Platform logo always anchors bottom-right footer, so seller logo in "Bottom Panel" sits cleanly
    // in the upper-right of the editorial panel (opposite Title/Price).
    const showSellerBesidePrice = showSellerInFooterRight;

    const sellerMeasured = showSellerBesidePrice
      ? measureSellerBrand(
          ctx,
          sellerLogoImg,
          config.sellerLogoShape,
          effectiveShopName,
          logoPx,
          shopNameFontPx
        )
      : { width: 0, height: 0, imgW: 0, textW: 0 };

    const reservedRightW = showSellerBesidePrice
      ? Math.min(Math.round(contentW * 0.4), Math.round(sellerMeasured.width + 26))
      : 0;

    let y = startY;

    // 1. Optional subtle promo eyebrow
    if (hasPromoTag) {
      ctx.save();
      ctx.fillStyle = accentInk;
      ctx.font = `800 ${Math.round(23 * scaleFactor * detailsScale)}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(config.promoTag.trim().toUpperCase().slice(0, 34), padX, y);
      ctx.restore();
      y += Math.round(36 * scaleFactor * detailsScale);
    }

    // 2. Refined Product Title (up to 2 lines, full width for grand presence)
    ctx.save();
    ctx.fillStyle = primaryInk;
    ctx.font = `${config.fontStyle === "classic" ? "700" : "800"} ${titleSize}px ${resolveFontFamily(
      config.fontStyle,
      true
    )}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const titleMaxW = showSellerBesidePrice ? contentW - reservedRightW : contentW;
    const titleLines = wrapLines(ctx, displayTitle, titleMaxW, 2);
    const titleTopY = y;
    for (const line of titleLines) {
      ctx.fillText(line, padX, y);
      y += Math.round(titleSize * 1.17);
    }
    ctx.restore();

    // 3. Optional Short Tagline / Subtitle
    if (hasTagline) {
      y += 4;
      const tagSize = Math.round(26 * scaleFactor * detailsScale);
      ctx.save();
      ctx.fillStyle = secondaryInk;
      ctx.font = `500 ${tagSize}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const tagLines = wrapLines(ctx, config.tagline.trim(), titleMaxW, 1);
      if (tagLines[0]) {
        ctx.fillText(tagLines[0], padX, y);
        y += Math.round(tagSize * 1.38);
      }
      ctx.restore();
    }

    // 4. Minimalist Price Row (with optional slash price, auto % OFF badge, and Negotiable pill)
    if (hasPrice) {
      y += Math.round(10 * scaleFactor);
      ctx.save();
      ctx.fillStyle = accentInk;
      ctx.font = `900 ${priceSize}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const priceBaseline = y + Math.round(priceSize * 0.85);
      ctx.fillText(formattedPrice, padX, priceBaseline);
      let nextX = padX + ctx.measureText(formattedPrice).width + 20;
      const maxRowX = W - padX - reservedRightW;

      if (formattedOldPrice && nextX + 90 < maxRowX) {
        const oldSize = Math.round(32 * scaleFactor * priceScale);
        ctx.fillStyle = secondaryInk;
        ctx.font = `600 ${oldSize}px ${resolveFontFamily("modern", false)}`;
        ctx.fillText(formattedOldPrice, nextX, priceBaseline - 4);
        const oldW = ctx.measureText(formattedOldPrice).width;
        ctx.strokeStyle = secondaryInk;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nextX - 4, priceBaseline - oldSize * 0.36);
        ctx.lineTo(nextX + oldW + 4, priceBaseline - oldSize * 0.36);
        ctx.stroke();
        nextX += oldW + 18;
      }

      if (showDiscountPercent && config.template !== "promo" && nextX + 110 < maxRowX) {
        const pctLabel = `SAVE ${discountPercent}%`;
        const pillRes = drawInlinePill(
          ctx,
          nextX,
          priceBaseline - Math.round(36 * scaleFactor * detailsScale),
          pctLabel,
          accentInk,
          null,
          getReadableTextColor(accentInk),
          Math.round(19 * scaleFactor * detailsScale),
          false
        );
        nextX += pillRes.width + 14;
      }

      if (config.isNegotiable && nextX + 125 < maxRowX) {
        drawInlinePill(
          ctx,
          nextX,
          priceBaseline - Math.round(36 * scaleFactor * detailsScale),
          "NEGOTIABLE",
          pillBg,
          null,
          pillText,
          Math.round(19 * scaleFactor * detailsScale),
          false
        );
      }

      ctx.restore();
      y += Math.round(priceSize * 1.1);
    }

    // 5. Optional CTA Chip + Safe Inline JI Trust Badge (never covers photo!)
    if (hasCta || config.showJiTrust) {
      y += Math.round(10 * scaleFactor);
      let chipX = padX;
      const chipFont = Math.round(20 * scaleFactor * detailsScale);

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
        drawInlinePill(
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
      }

      y += Math.round(44 * scaleFactor * detailsScale);
    }

    // Draw Seller Brand cleanly on the right side of the editorial block
    if (showSellerBesidePrice) {
      const sellerY = titleTopY + Math.max(0, Math.round((y - titleTopY - logoPx) * 0.32));
      drawSellerIdentityBadge(ctx, {
        sellerImg: sellerLogoImg,
        shape: config.sellerLogoShape,
        shopName: effectiveShopName,
        anchorX: W - padX,
        anchorY: sellerY,
        align: "right",
        size: logoPx,
        textFontSize: shopNameFontPx,
        inkColor: primaryInk,
        borderColor: dividerColor,
        pillBg: null,
      });
    }

    // 6. Hairline Divider + Contact / Location / Prominent Mandatory Live Ji.Africa Logo (NO URL underneath)
    if (hasFooterRow) {
      const footerH = footerContentH;
      const footerY = Math.max(y + Math.round(24 * scaleFactor), maxBottomY - footerH);

      ctx.save();
      ctx.strokeStyle = dividerColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, footerY - 16);
      ctx.lineTo(W - padX, footerY - 16);
      ctx.stroke();
      ctx.restore();

      let contactY = footerY;
      const phoneIconSize = Math.round(28 * scaleFactor * detailsScale);

      if (hasPhone) {
        drawPhoneVector(ctx, padX, contactY + Math.round(phoneFontPx * 0.1), phoneIconSize, accentInk);
        ctx.save();
        ctx.fillStyle = primaryInk;
        ctx.font = `800 ${phoneFontPx}px ${resolveFontFamily("modern", false)}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(config.phone.trim(), padX + phoneIconSize + 14, contactY - 1);
        ctx.restore();
        contactY += Math.round(phoneFontPx * 1.32);
      }

      if (hasMeta) {
        const pinSize = Math.round(24 * scaleFactor * detailsScale);
        drawPinVector(ctx, padX, contactY + 2, pinSize, secondaryInk);
        ctx.save();
        ctx.fillStyle = secondaryInk;
        ctx.font = `600 ${metaFontPx}px ${resolveFontFamily("modern", false)}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        const metaMaxW = Math.max(240, contentW - platformLogoMaxW - 36);
        const metaText = wrapLines(ctx, metaParts.join("  •  "), metaMaxW, 1)[0] || "";
        ctx.fillText(metaText, padX + pinSize + 12, contactY);
        ctx.restore();
      }

      // Bottom-right slot: Prominent, vertically centered live Ji.Africa brand logo (zero URL clutter)
      const contactBlockH = Math.max(
        footerH - 8,
        (hasPhone ? Math.round(phoneFontPx * 1.32) : 0) + (hasMeta ? Math.round(metaFontPx * 1.25) : 0)
      );
      const logoTopY = footerY + Math.max(0, Math.round((contactBlockH - platformLogoMaxH) / 2));
      const contrastBackdrop = usedContrastFallbackLogo
        ? surfaceIsDark
          ? "rgba(255,255,255,0.92)"
          : "rgba(17,24,39,0.88)"
        : null;

      drawBrandLogo(
        ctx,
        platformLogoImg,
        W - padX,
        logoTopY,
        platformLogoMaxW,
        platformLogoMaxH,
        "right",
        config.platformSiteName,
        primaryInk,
        accentInk,
        contrastBackdrop
      );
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
      palette.deepBg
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

    const brightAccent = isLightColor(palette.accent)
      ? palette.accent
      : mixHex(palette.accent, "#FFFFFF", 0.38);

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
      "#FFFFFF"
    );

    drawPhotoCornerLogo(photoRect, false);

    const safeAccent = isLightColor(palette.accent)
      ? mixHex(palette.accent, "#111827", 0.45)
      : palette.accent;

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
      "#0F172A"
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

    const brightAccent = isLightColor(palette.accent)
      ? palette.accent
      : mixHex(palette.accent, "#FFFFFF", 0.42);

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
      "#FFFFFF"
    );

    ctx.save();
    ctx.strokeStyle = "rgba(17,24,39,0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(photoRect.x, photoRect.y, photoRect.w, photoRect.h, photoRect.radius);
    ctx.stroke();
    ctx.restore();

    drawPhotoCornerLogo(photoRect, false);

    const safeAccent = isLightColor(palette.accent)
      ? mixHex(palette.accent, "#111827", 0.45)
      : palette.accent;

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
      "#FFFFFF"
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
    "#FFFFFF"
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
