"use client";

export type FlyerTemplate = "editorial" | "boutique" | "luxe" | "showcase";
export type FlyerAspect = "story" | "post" | "square";
export type FlyerFontStyle = "modern" | "classic";
export type FlyerFitMode = "cover" | "contain";
export type SellerLogoShape = "clean" | "rounded" | "circle";

export interface FlyerPhotoTransform {
  fitMode: FlyerFitMode;
  zoom: number; // 0.8 - 3.0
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
    shortLabel: "Status 9:16",
    ratioClass: "aspect-[9/16]",
  },
  post: {
    width: 1080,
    height: 1350,
    label: "WhatsApp Group / Feed Post (4:5)",
    shortLabel: "Post 4:5",
    ratioClass: "aspect-[4/5]",
  },
  square: {
    width: 1080,
    height: 1080,
    label: "Square Catalog (1:1)",
    shortLabel: "Square 1:1",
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
  transform: FlyerPhotoTransform;

  title: string;
  tagline: string;
  promoTag: string;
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

  // Branding
  showPlatformLogo: boolean;
  platformSiteName: string;
  platformLogoLightUrl: string | null;
  platformLogoDarkUrl: string | null;
  platformLinkText: string;

  sellerLogoUrl: string | null;
  sellerLogoShape: SellerLogoShape;
  sellerShopName: string;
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
  const deepBg = mixHex(accent, "#0B0F17", 0.78);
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
      if (loadedImageCache.size > 40) {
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
      // Ignore pure white studio backdrops and pure black margins
      if (brightness > 236 || brightness < 18) continue;

      const sat = getSaturation({ r, g, b });
      // Slight preference for mid-brightness colorful product pixels over flat grey shadows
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
        // Long single word truncation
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

function drawTransformedProductImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  transform: FlyerPhotoTransform,
  fallbackBg: string,
  emptyLabelColor: string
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
    ctx.beginPath();
    ctx.roundRect(x + 36, y + 36, w - 72, h - 72, Math.max(16, radius - 8));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = hexToRgba(emptyLabelColor, 0.65);
    ctx.font = `600 34px ${resolveFontFamily("modern", false)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Upload a product photo to preview", x + w / 2, y + h / 2);
    ctx.restore();
    return;
  }

  const rad = (transform.rotation * Math.PI) / 180;
  const swapped = transform.rotation === 90 || transform.rotation === 270;
  const effW = swapped ? img.naturalHeight : img.naturalWidth;
  const effH = swapped ? img.naturalWidth : img.naturalHeight;

  // In contain mode on dark/colored frames, paint a subtle soft blurred backdrop behind the crisp photo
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
  accentColor: string
): number {
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = align === "right" ? x - dw : x;
    const dy = y + (maxH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    return dw;
  }

  // Clean modern wordmark fallback (never the old orange square)
  ctx.save();
  ctx.font = `800 ${Math.round(maxH * 0.62)}px ${resolveFontFamily("modern", false)}`;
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
  return totalW;
}

function drawSellerIdentity(
  ctx: CanvasRenderingContext2D,
  sellerImg: HTMLImageElement | null,
  shape: SellerLogoShape,
  shopName: string,
  x: number,
  y: number,
  size: number,
  inkColor: string,
  borderColor: string
): number {
  let cursorX = x;
  const midY = y + size / 2;

  if (sellerImg && sellerImg.naturalWidth > 0 && sellerImg.naturalHeight > 0) {
    ctx.save();
    if (shape === "circle") {
      ctx.beginPath();
      ctx.arc(cursorX + size / 2, midY, size / 2, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max(size / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      ctx.drawImage(
        sellerImg,
        cursorX + (size - sellerImg.naturalWidth * s) / 2,
        y + (size - sellerImg.naturalHeight * s) / 2,
        sellerImg.naturalWidth * s,
        sellerImg.naturalHeight * s
      );
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cursorX + size / 2, midY, size / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      cursorX += size + 18;
    } else if (shape === "rounded") {
      ctx.beginPath();
      ctx.roundRect(cursorX, y, size, size, 18);
      ctx.clip();
      const s = Math.max(size / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      ctx.drawImage(
        sellerImg,
        cursorX + (size - sellerImg.naturalWidth * s) / 2,
        y + (size - sellerImg.naturalHeight * s) / 2,
        sellerImg.naturalWidth * s,
        sellerImg.naturalHeight * s
      );
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cursorX, y, size, size, 18);
      ctx.stroke();
      ctx.restore();
      cursorX += size + 18;
    } else {
      // Clean original aspect ratio (ideal for transparent PNG logos)
      const maxLogoW = size * 2.4;
      const s = Math.min(maxLogoW / sellerImg.naturalWidth, size / sellerImg.naturalHeight);
      const dw = sellerImg.naturalWidth * s;
      const dh = sellerImg.naturalHeight * s;
      ctx.drawImage(sellerImg, cursorX, y + (size - dh) / 2, dw, dh);
      ctx.restore();
      cursorX += dw + 18;
    }
  }

  if (shopName.trim()) {
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.font = `700 30px ${resolveFontFamily("modern", false)}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const label = shopName.trim().slice(0, 28);
    ctx.fillText(label, cursorX, midY);
    cursorX += ctx.measureText(label).width;
    ctx.restore();
  }

  return cursorX - x;
}

function drawTopPill(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  centerY: number,
  label: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
  withShield = false
) {
  ctx.save();
  ctx.font = `700 23px ${resolveFontFamily("modern", false)}`;
  const clean = label.trim().toUpperCase().slice(0, 24);
  const textW = ctx.measureText(clean).width;
  const iconSpace = withShield ? 30 : 0;
  const padX = 24;
  const pillW = textW + padX * 2 + iconSpace;
  const pillH = 52;
  const px = rightX - pillW;
  const py = centerY - pillH / 2;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, pillH / 2);
  ctx.fill();

  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (withShield) {
    drawShieldCheckVector(ctx, px + padX - 2, centerY - 12, 24, textColor);
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, px + padX + iconSpace, centerY + 1);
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
  const padX = 72;
  const contentW = W - padX * 2;

  // Choose dark or light site logo depending on surface contrast
  const surfaceIsDark =
    config.template === "editorial" ||
    config.template === "luxe" ||
    (config.template === "showcase" && !isLightColor(palette.accent));

  const preferredPlatformLogo = surfaceIsDark
    ? config.platformLogoDarkUrl || config.platformLogoLightUrl
    : config.platformLogoLightUrl || config.platformLogoDarkUrl;

  const [productImg, platformLogoImg, sellerLogoImg] = await Promise.all([
    loadCanvasImage(config.imageUrl),
    config.showPlatformLogo && preferredPlatformLogo
      ? loadCanvasImage(preferredPlatformLogo)
      : Promise.resolve(null),
    config.sellerLogoUrl ? loadCanvasImage(config.sellerLogoUrl) : Promise.resolve(null),
  ]);

  const formattedPrice =
    config.price > 0 ? `₦${Math.round(config.price).toLocaleString("en-NG")}` : "";
  const formattedOldPrice =
    config.oldPrice > config.price && config.oldPrice > 0
      ? `₦${Math.round(config.oldPrice).toLocaleString("en-NG")}`
      : "";
  const displayTitle = config.title.trim() || "Your Product Title";
  const hasSellerBrand = Boolean(sellerLogoImg || config.sellerShopName.trim());

  const drawEditorialTypographyBlock = (opts: {
    startY: number;
    maxBottomY: number;
    primaryInk: string;
    secondaryInk: string;
    accentInk: string;
    dividerColor: string;
    pillBg: string;
    pillText: string;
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
    } = opts;

    let y = startY;
    const scaleFactor = isCompactH ? 0.8 : isMediumH ? 0.9 : 1;

    // 1. Optional subtle promo eyebrow (modern uppercase tracking, no heavy box)
    if (config.promoTag.trim()) {
      ctx.save();
      ctx.fillStyle = accentInk;
      ctx.font = `800 ${Math.round(24 * scaleFactor)}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(config.promoTag.trim().toUpperCase().slice(0, 32), padX, y);
      ctx.restore();
      y += Math.round(38 * scaleFactor);
    }

    // 2. Refined Product Title (up to 2 lines)
    const titleSize = Math.round(58 * scaleFactor);
    ctx.save();
    ctx.fillStyle = primaryInk;
    ctx.font = `${config.fontStyle === "classic" ? "700" : "800"} ${titleSize}px ${resolveFontFamily(
      config.fontStyle,
      true
    )}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const titleLines = wrapLines(ctx, displayTitle, contentW, 2);
    for (const line of titleLines) {
      ctx.fillText(line, padX, y);
      y += Math.round(titleSize * 1.18);
    }
    ctx.restore();

    // 3. Optional Short Tagline / Subtitle
    if (config.tagline.trim()) {
      y += 4;
      const tagSize = Math.round(28 * scaleFactor);
      ctx.save();
      ctx.fillStyle = secondaryInk;
      ctx.font = `500 ${tagSize}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const tagLines = wrapLines(ctx, config.tagline.trim(), contentW, 1);
      if (tagLines[0]) {
        ctx.fillText(tagLines[0], padX, y);
        y += Math.round(tagSize * 1.35);
      }
      ctx.restore();
    }

    // 4. Minimalist Price Row (no big solid orange slab!)
    if (config.showPrice && formattedPrice) {
      y += Math.round(14 * scaleFactor);
      const priceSize = Math.round(66 * scaleFactor);
      ctx.save();
      ctx.fillStyle = accentInk;
      ctx.font = `900 ${priceSize}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const priceBaseline = y + Math.round(priceSize * 0.85);
      ctx.fillText(formattedPrice, padX, priceBaseline);
      let nextX = padX + ctx.measureText(formattedPrice).width + 22;

      if (formattedOldPrice) {
        const oldSize = Math.round(34 * scaleFactor);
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
        nextX += oldW + 22;
      }

      if (config.isNegotiable && nextX < W - padX - 150) {
        const negText = "NEGOTIABLE";
        ctx.font = `700 ${Math.round(20 * scaleFactor)}px ${resolveFontFamily("modern", false)}`;
        const nw = ctx.measureText(negText).width;
        const ph = Math.round(38 * scaleFactor);
        const pw = nw + 26;
        const py = priceBaseline - ph + 4;
        ctx.fillStyle = pillBg;
        ctx.beginPath();
        ctx.roundRect(nextX, py, pw, ph, ph / 2);
        ctx.fill();
        ctx.fillStyle = pillText;
        ctx.textBaseline = "middle";
        ctx.fillText(negText, nextX + 13, py + ph / 2 + 1);
      }

      ctx.restore();
      y += Math.round(priceSize * 1.12);
    }

    // 5. Hairline Divider + Contact / Location / Branding Footer anchored cleanly at bottom
    const footerY = Math.max(y + 18, maxBottomY - Math.round(108 * scaleFactor));

    ctx.save();
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, footerY - 22);
    ctx.lineTo(W - padX, footerY - 22);
    ctx.stroke();
    ctx.restore();

    let contactY = footerY;
    const metaSize = Math.round(28 * scaleFactor);

    if (config.showPhone && config.phone.trim()) {
      drawPhoneVector(ctx, padX, contactY + 2, metaSize, accentInk);
      ctx.save();
      ctx.fillStyle = primaryInk;
      ctx.font = `800 ${Math.round(34 * scaleFactor)}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(config.phone.trim(), padX + metaSize + 14, contactY - 2);
      ctx.restore();
      contactY += Math.round(46 * scaleFactor);
    }

    const metaParts: string[] = [];
    if (config.showLocation && config.location.trim()) metaParts.push(config.location.trim());
    if (config.showCondition && config.condition.trim()) metaParts.push(config.condition.trim());

    if (metaParts.length > 0) {
      drawPinVector(ctx, padX, contactY + 2, Math.round(24 * scaleFactor), secondaryInk);
      ctx.save();
      ctx.fillStyle = secondaryInk;
      ctx.font = `600 ${Math.round(25 * scaleFactor)}px ${resolveFontFamily("modern", false)}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(metaParts.join("  •  "), padX + Math.round(24 * scaleFactor) + 12, contactY);
      ctx.restore();
    }

    // Optional unobtrusive ji.africa branding on bottom right
    if (config.showPlatformLogo) {
      const logoH = Math.round(44 * scaleFactor);
      drawBrandLogo(
        ctx,
        platformLogoImg,
        W - padX,
        footerY - 2,
        220,
        logoH,
        "right",
        config.platformSiteName,
        primaryInk,
        accentInk
      );
      if (config.platformLinkText.trim()) {
        ctx.save();
        ctx.fillStyle = secondaryInk;
        ctx.font = `600 ${Math.round(21 * scaleFactor)}px ${resolveFontFamily("modern", false)}`;
        ctx.textAlign = "right";
        ctx.textBaseline = "top";
        ctx.fillText(config.platformLinkText.trim().slice(0, 34), W - padX, footerY + logoH + 6);
        ctx.restore();
      }
    }
  };

  // =========================================================================
  // TEMPLATE 1: EDITORIAL FULL-BLEED (Seamless Photo + Silky Gradient Fade)
  // =========================================================================
  if (config.template === "editorial") {
    drawTransformedProductImage(
      ctx,
      productImg,
      { x: 0, y: 0, w: W, h: H, radius: 0 },
      config.transform,
      palette.deepBg,
      "#FFFFFF"
    );

    // Soft top vignette so header logo/badge stays crisp
    const topGrad = ctx.createLinearGradient(0, 0, 0, Math.round(H * 0.2));
    topGrad.addColorStop(0, hexToRgba(palette.deepBg, 0.72));
    topGrad.addColorStop(1, hexToRgba(palette.deepBg, 0));
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, Math.round(H * 0.2));

    // Silky editorial bottom gradient fade (no boxy bars!)
    const fadeStart = Math.round(H * (isCompactH ? 0.36 : 0.44));
    const botGrad = ctx.createLinearGradient(0, fadeStart, 0, H);
    botGrad.addColorStop(0, hexToRgba(palette.deepBg, 0));
    botGrad.addColorStop(0.35, hexToRgba(palette.deepBg, 0.72));
    botGrad.addColorStop(0.62, hexToRgba(palette.deepBg, 0.94));
    botGrad.addColorStop(1, palette.deepBg);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, fadeStart, W, H - fadeStart);

    // Top Header
    const headerY = isCompactH ? 44 : 62;
    if (hasSellerBrand) {
      drawSellerIdentity(
        ctx,
        sellerLogoImg,
        config.sellerLogoShape,
        config.sellerShopName,
        padX,
        headerY,
        66,
        "#FFFFFF",
        "rgba(255,255,255,0.45)"
      );
    } else if (config.showPlatformLogo) {
      drawBrandLogo(
        ctx,
        platformLogoImg,
        padX,
        headerY + 6,
        240,
        54,
        "left",
        config.platformSiteName,
        "#FFFFFF",
        mixHex(palette.accent, "#FFFFFF", 0.35)
      );
    }

    if (config.showJiTrust) {
      drawTopPill(
        ctx,
        W - padX,
        headerY + 33,
        "JI Trust Protected",
        "rgba(5, 150, 105, 0.88)",
        "rgba(167, 243, 208, 0.45)",
        "#FFFFFF",
        true
      );
    }

    const brightAccent = isLightColor(palette.accent)
      ? palette.accent
      : mixHex(palette.accent, "#FFFFFF", 0.38);

    drawEditorialTypographyBlock({
      startY: Math.round(H * (isCompactH ? 0.56 : isMediumH ? 0.61 : 0.65)),
      maxBottomY: H - (isCompactH ? 44 : 64),
      primaryInk: "#FFFFFF",
      secondaryInk: "rgba(255,255,255,0.74)",
      accentInk: brightAccent,
      dividerColor: "rgba(255,255,255,0.22)",
      pillBg: "rgba(255,255,255,0.14)",
      pillText: "#FFFFFF",
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 2: CLASSIC BOUTIQUE (Airy Ivory / Auto-Pastel Editorial Studio)
  // =========================================================================
  if (config.template === "boutique") {
    ctx.fillStyle = palette.softBg;
    ctx.fillRect(0, 0, W, H);

    // Subtle delicate editorial top hairline accent bar
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, W, 10);

    const headerY = isCompactH ? 38 : 54;
    if (hasSellerBrand) {
      drawSellerIdentity(
        ctx,
        sellerLogoImg,
        config.sellerLogoShape,
        config.sellerShopName,
        padX,
        headerY,
        62,
        "#111827",
        hexToRgba(palette.accent, 0.3)
      );
    } else if (config.showPlatformLogo) {
      drawBrandLogo(
        ctx,
        platformLogoImg,
        padX,
        headerY + 5,
        240,
        52,
        "left",
        config.platformSiteName,
        "#111827",
        palette.accent
      );
    }

    if (config.showJiTrust) {
      drawTopPill(
        ctx,
        W - padX,
        headerY + 31,
        "JI Trust Protected",
        "rgba(5, 150, 105, 0.12)",
        "rgba(5, 150, 105, 0.35)",
        "#047857",
        true
      );
    }

    // Floating Hero Image Stage with subtle editorial shadow (no harsh box border)
    const imgY = headerY + 86;
    const imgH = Math.round(H * (isCompactH ? 0.48 : isMediumH ? 0.51 : 0.52));

    ctx.save();
    ctx.shadowColor = "rgba(17, 24, 39, 0.12)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(padX, imgY, contentW, imgH, 28);
    ctx.fill();
    ctx.restore();

    drawTransformedProductImage(
      ctx,
      productImg,
      { x: padX, y: imgY, w: contentW, h: imgH, radius: 28 },
      config.transform,
      "#FFFFFF",
      "#6B7280"
    );

    const safeAccent = isLightColor(palette.accent)
      ? mixHex(palette.accent, "#111827", 0.45)
      : palette.accent;

    drawEditorialTypographyBlock({
      startY: imgY + imgH + (isCompactH ? 28 : 42),
      maxBottomY: H - (isCompactH ? 38 : 56),
      primaryInk: "#111827",
      secondaryInk: "#6B7280",
      accentInk: safeAccent,
      dividerColor: "rgba(17,24,39,0.12)",
      pillBg: hexToRgba(safeAccent, 0.12),
      pillText: safeAccent,
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 3: GLASSMORPHIC LUXE (Deep Mood + Ambient Glow + Frosted Glass)
  // =========================================================================
  if (config.template === "luxe") {
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, palette.deepBg);
    bgGrad.addColorStop(1, "#07090F");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Soft ambient radial glow matching product color
    const glow = ctx.createRadialGradient(
      W * 0.5,
      H * 0.34,
      40,
      W * 0.5,
      H * 0.34,
      W * 0.72
    );
    glow.addColorStop(0, hexToRgba(palette.accent, 0.36));
    glow.addColorStop(1, hexToRgba(palette.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const headerY = isCompactH ? 36 : 54;
    if (hasSellerBrand) {
      drawSellerIdentity(
        ctx,
        sellerLogoImg,
        config.sellerLogoShape,
        config.sellerShopName,
        padX,
        headerY,
        62,
        "#FFFFFF",
        "rgba(255,255,255,0.28)"
      );
    } else if (config.showPlatformLogo) {
      drawBrandLogo(
        ctx,
        platformLogoImg,
        padX,
        headerY + 5,
        240,
        52,
        "left",
        config.platformSiteName,
        "#FFFFFF",
        mixHex(palette.accent, "#FFFFFF", 0.35)
      );
    }

    if (config.showJiTrust) {
      drawTopPill(
        ctx,
        W - padX,
        headerY + 31,
        "JI Trust Protected",
        "rgba(16, 185, 129, 0.18)",
        "rgba(110, 231, 183, 0.45)",
        "#A7F3D0",
        true
      );
    }

    const imgY = headerY + 86;
    const imgH = Math.round(H * (isCompactH ? 0.47 : isMediumH ? 0.5 : 0.51));

    drawTransformedProductImage(
      ctx,
      productImg,
      { x: padX, y: imgY, w: contentW, h: imgH, radius: 32 },
      config.transform,
      "#111827",
      "#E5E7EB"
    );

    // Subtle glass hairline around photo
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, imgY, contentW, imgH, 32);
    ctx.stroke();
    ctx.restore();

    // Frosted Glass Bottom Panel (soft translucent overlay)
    const glassY = imgY + imgH + (isCompactH ? 20 : 32);
    const glassH = H - glassY - (isCompactH ? 32 : 48);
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
      startY: glassY + (isCompactH ? 24 : 34),
      maxBottomY: glassY + glassH - (isCompactH ? 18 : 26),
      primaryInk: "#FFFFFF",
      secondaryInk: "rgba(255,255,255,0.72)",
      accentInk: brightAccent,
      dividerColor: "rgba(255,255,255,0.16)",
      pillBg: hexToRgba(brightAccent, 0.18),
      pillText: brightAccent,
    });
    return;
  }

  // =========================================================================
  // TEMPLATE 4: CLEAN SHOWCASE (Seamless Photo Top + Color-Matched Editorial Base)
  // =========================================================================
  const splitY = Math.round(H * (isCompactH ? 0.56 : isMediumH ? 0.6 : 0.62));

  // Crisp pure white seamless top showcase (ideal for white-bg items & collages)
  drawTransformedProductImage(
    ctx,
    productImg,
    { x: 0, y: 0, w: W, h: splitY, radius: 0 },
    config.transform,
    "#FFFFFF",
    "#6B7280"
  );

  // Subtle floating header pills on top of photo
  const headerY = isCompactH ? 36 : 52;
  if (hasSellerBrand) {
    // Subtle translucent white backing behind seller brand for guaranteed legibility
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.shadowColor = "rgba(0,0,0,0.08)";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect(padX - 14, headerY - 8, 360, 76, 38);
    ctx.fill();
    ctx.restore();
    drawSellerIdentity(
      ctx,
      sellerLogoImg,
      config.sellerLogoShape,
      config.sellerShopName,
      padX,
      headerY,
      60,
      "#111827",
      "rgba(17,24,39,0.12)"
    );
  } else if (config.showPlatformLogo) {
    const lightLogoImg = config.platformLogoLightUrl
      ? await loadCanvasImage(config.platformLogoLightUrl)
      : platformLogoImg;
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.roundRect(padX - 16, headerY - 6, 250, 66, 33);
    ctx.fill();
    ctx.restore();
    drawBrandLogo(
      ctx,
      lightLogoImg,
      padX,
      headerY + 3,
      215,
      48,
      "left",
      config.platformSiteName,
      "#111827",
      palette.accent
    );
  }

  if (config.showJiTrust) {
    drawTopPill(
      ctx,
      W - padX,
      headerY + 28,
      "JI Trust Protected",
      "rgba(5, 150, 105, 0.92)",
      "rgba(255, 255, 255, 0.4)",
      "#FFFFFF",
      true
    );
  }

  // Rich color-matched editorial lower section
  const lowerBg = palette.accent;
  const lowerInk = getReadableTextColor(lowerBg);
  const lowerIsLight = isLightColor(lowerBg);

  const lowerGrad = ctx.createLinearGradient(0, splitY, 0, H);
  lowerGrad.addColorStop(0, lowerBg);
  lowerGrad.addColorStop(1, mixHex(lowerBg, lowerIsLight ? "#E5E7EB" : "#090D16", 0.25));
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(0, splitY, W, H - splitY);

  // Subtle decorative curve overlap into photo
  ctx.fillStyle = lowerBg;
  ctx.beginPath();
  ctx.moveTo(0, splitY + 10);
  ctx.quadraticCurveTo(W / 2, splitY - 34, W, splitY + 10);
  ctx.lineTo(W, splitY + 30);
  ctx.lineTo(0, splitY + 30);
  ctx.closePath();
  ctx.fill();

  drawEditorialTypographyBlock({
    startY: splitY + (isCompactH ? 30 : 48),
    maxBottomY: H - (isCompactH ? 36 : 54),
    primaryInk: lowerInk,
    secondaryInk: lowerIsLight ? "rgba(17,24,39,0.72)" : "rgba(255,255,255,0.78)",
    accentInk: lowerIsLight ? "#111827" : "#FEF08A",
    dividerColor: lowerIsLight ? "rgba(17,24,39,0.16)" : "rgba(255,255,255,0.22)",
    pillBg: lowerIsLight ? "rgba(17,24,39,0.1)" : "rgba(255,255,255,0.16)",
    pillText: lowerInk,
  });
}
