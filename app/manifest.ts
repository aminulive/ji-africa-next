import type { MetadataRoute } from "next";
import { getResolvedFaviconHref } from "./lib/branding";
import { getCachedSiteBranding } from "./lib/brandingServer";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const branding = await getCachedSiteBranding();
  const siteName = branding.siteName || "ji.africa";
  const hasCustomFavicon = Boolean(branding.faviconUrl);
  const faviconHref = getResolvedFaviconHref(branding);
  const cleanPath = faviconHref.split("?")[0].split("#")[0].toLowerCase();
  const faviconType =
    branding.faviconMime ||
    (cleanPath.endsWith(".ico") ? "image/x-icon" : "image/png");

  const icons: MetadataRoute.Manifest["icons"] = hasCustomFavicon
    ? [
        {
          src: faviconHref,
          sizes: "any",
          type: faviconType,
        },
      ]
    : [
        {
          src: "/icon?v=3",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/icon?v=3",
          sizes: "512x512",
          type: "image/png",
        },
      ];

  return {
    name: `${siteName} - Nigeria's Fast Classifieds`,
    short_name: siteName,
    description: "Buy & Sell Clean Items Safely in Nigeria with JI Trust Escrow",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#C2410C",
    icons,
  };
}