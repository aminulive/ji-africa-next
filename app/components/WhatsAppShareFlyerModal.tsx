"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { getAdUrl } from "../lib/adUrl";
import { normalizeBranding, withAssetVersion } from "../lib/branding";
import { useSiteBranding } from "./SiteBrandingProvider";
import {
  DEFAULT_PHOTO_TRANSFORM,
  extractImagePalette,
  renderFlyerToCanvas,
  type ExtractedPalette,
  type FlyerTemplate,
} from "../lib/flyerRenderer";

const API_BASE = "https://ji-africa-backend.onrender.com";

function resolveImg(path: string): string {
  if (!path) return "";
  return path.startsWith("http") || path.startsWith("data:")
    ? path
    : `${API_BASE}${path}`;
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

interface ModalAdLike {
  id: number | string;
  slug?: string;
  title?: string;
  price?: number | string;
  shop_address?: string;
  condition?: string;
  seller_phone?: string;
  seller_shop_name?: string;
  seller_shop_image?: string;
  seller_image?: string;
  is_negotiable?: boolean;
  ji_trust_enabled?: boolean;
  image?: unknown;
}

export default function WhatsAppShareFlyerModal({
  ad,
  sellerPhoneFallback,
  onClose,
}: {
  ad: ModalAdLike;
  sellerPhoneFallback?: string;
  onClose: () => void;
}) {
  const { branding, setBranding } = useSiteBranding();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [template, setTemplate] = useState<FlyerTemplate>("showcase");
  const [includeSellerLogo, setIncludeSellerLogo] = useState(true);
  const [extractedPalette, setExtractedPalette] = useState<ExtractedPalette | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync live site branding once on modal open so any recent logo change is reflected without re-triggering renders
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/branding`, { cache: "no-store" })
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

  const adUrl = getAdUrl(ad);
  const numericPrice = Number(ad.price || 0);
  const formattedPrice = "₦" + Math.round(numericPrice).toLocaleString("en-NG");
  const locationText = ad.shop_address || "Nigeria";
  const sellerPhone = String(ad.seller_phone || sellerPhoneFallback || "").trim();
  const productImageUrl = useMemo(() => getFirstImage(ad.image), [ad.image]);

  // Strictly use seller_image (profile avatar/logo), never seller_shop_image (wide banner)
  const sellerLogoUrl = useMemo(() => {
    const raw = ad.seller_image || "";
    return raw ? resolveImg(raw) : null;
  }, [ad.seller_image]);

  const whatsappGroupCaption = [
    `🔥 *${ad.title || "Item for Sale"}*`,
    `💰 *Price:* ${formattedPrice}${ad.is_negotiable ? " (Negotiable)" : ""}`,
    `📍 *Location:* ${locationText}`,
    sellerPhone ? `📞 *Call / WhatsApp:* ${sellerPhone}` : "",
    ad.ji_trust_enabled ? "🛡️ *JI Trust Escrow Protected* (Pay safely on delivery)" : "",
    `🔗 *View Photos & Order Here:* ${adUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappDirectShareUrl = `https://wa.me/?text=${encodeURIComponent(whatsappGroupCaption)}`;

  useEffect(() => {
    if (!productImageUrl) return;
    let cancelled = false;
    void extractImagePalette(productImageUrl).then((pal) => {
      if (!cancelled && pal) setExtractedPalette(pal);
    });
    return () => {
      cancelled = true;
    };
  }, [productImageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (cancelled) return;
      void renderFlyerToCanvas(canvas, {
        template,
        aspect: "story",
        fontStyle: "modern",
        themePresetId: "auto",
        customAccentColor: "#C2410C",
        extractedPalette,
        imageUrl: productImageUrl,
        photoLayout: "single",
        transform: DEFAULT_PHOTO_TRANSFORM,
        title: String(ad.title || "Item for Sale"),
        tagline: "",
        promoTag: "",
        price: numericPrice,
        oldPrice: 0,
        showPrice: numericPrice > 0,
        isNegotiable: Boolean(ad.is_negotiable),
        location: locationText,
        showLocation: Boolean(locationText),
        condition: String(ad.condition || "Available"),
        showCondition: Boolean(ad.condition),
        phone: sellerPhone,
        showPhone: Boolean(sellerPhone),
        showJiTrust: Boolean(ad.ji_trust_enabled),
        showPlatformLogo: true,
        platformLogoScale: 1.12,
        platformSiteName: branding.siteName || "Ji.Africa",
        platformLogoLightUrl: withAssetVersion(branding.logoLightUrl, branding.version),
        platformLogoDarkUrl: withAssetVersion(branding.logoDarkUrl, branding.version),
        platformLinkText: "",
        sellerLogoUrl: includeSellerLogo ? sellerLogoUrl : null,
        sellerLogoShape: "circle",
        sellerShopName: String(ad.seller_shop_name || ""),
        showSellerShopName: false,
        logoPlacement: "footer-right",
        logoSize: "md",
        logoBackdrop: "auto",
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [
    ad,
    branding,
    extractedPalette,
    includeSellerLogo,
    locationText,
    numericPrice,
    productImageUrl,
    sellerLogoUrl,
    sellerPhone,
    template,
  ]);

  const handleDownloadFlyer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `flyer-status-${ad.id}.png`;
      a.click();
    } catch {}
  };

  const handleCopyCaption = () => {
    navigator.clipboard?.writeText(whatsappGroupCaption);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(adUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl border border-gray-200 text-gray-900">
        <div className="p-4 bg-gray-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-black text-sm">WhatsApp Status &amp; Group Flyer Kit</h3>
              <p className="text-[11px] text-gray-300">
                Auto-styled to match your photo — download or open in Flyer Studio
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-300 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-center max-h-[84vh] overflow-y-auto">
          <div className="flex flex-col items-center space-y-2.5">
            <div className="w-52 aspect-[9/16] rounded-2xl overflow-hidden border border-gray-200 shadow-lg bg-gray-950">
              <canvas ref={canvasRef} className="w-full h-full block" />
            </div>

            {/* Quick 6-Template Switcher */}
            <div className="flex flex-wrap justify-center gap-1">
              {(
                [
                  { id: "showcase", label: "Showcase" },
                  { id: "editorial", label: "Editorial" },
                  { id: "boutique", label: "Boutique" },
                  { id: "luxe", label: "Luxe" },
                  { id: "gallery", label: "Gallery" },
                  { id: "promo", label: "Promo" },
                  { id: "split", label: "Split" },
                  { id: "poster", label: "Poster" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition cursor-pointer ${
                    template === t.id
                      ? "bg-brand-orange text-white border-brand-orange"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:border-brand-orange"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {sellerLogoUrl && (
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSellerLogo}
                    onChange={(e) => setIncludeSellerLogo(e.target.checked)}
                    className="accent-brand-orange"
                  />
                  <span>Profile logo</span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadFlyer}
              className="w-full max-w-[220px] py-2.5 px-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download High-Res Flyer
            </button>

            <Link
              href={`/flyer?ad=${ad.id}`}
              onClick={onClose}
              className="text-[11px] font-extrabold text-gray-700 hover:text-brand-orange inline-flex items-center gap-1"
            >
              <span>Crop, Collage &amp; Customize in Studio</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Ready-to-Post WhatsApp Group / Status Caption
              </label>
              <textarea
                readOnly
                rows={7}
                value={whatsappGroupCaption}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 font-medium leading-relaxed outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyCaption}
                className="py-2.5 px-3 bg-gray-900 hover:bg-black text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copiedText ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedText ? "Copied!" : "Copy Caption"}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? "Link Copied!" : "Copy Ad Link"}
              </button>
            </div>

            <a
              href={whatsappDirectShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl font-black flex items-center justify-center gap-2 shadow transition"
            >
              <MessageCircle className="w-4 h-4" /> Share Directly to WhatsApp
            </a>

            {ad.ji_trust_enabled && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>JI Trust Escrow badge is featured safely in the flyer panel.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
