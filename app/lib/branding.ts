export interface SiteBranding {
  siteName: string;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  logoScrolledUrl: string | null;
  faviconUrl: string | null;
  faviconMime: string | null;
  logoMaxHeight: number;
  footerLogoMaxHeight: number;
  version: string;
  updatedAt: string | null;
}

export const BRANDING_TAG = 'site-branding';

export const BRANDING_API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://ji-africa-backend.onrender.com/api'
).replace(/\/+$/, '');

export const DEFAULT_BRANDING: SiteBranding = {
  siteName: 'ji.africa',
  logoLightUrl: null,
  logoDarkUrl: null,
  logoScrolledUrl: null,
  faviconUrl: null,
  faviconMime: null,
  logoMaxHeight: 32,
  footerLogoMaxHeight: 44,
  version: '0',
  updatedAt: null,
};

export function clampLogoHeight(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 32;
  return Math.max(20, Math.min(64, Math.round(n)));
}

export function clampFooterLogoHeight(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 44;
  return Math.max(24, Math.min(96, Math.round(n)));
}

export function normalizeBranding(raw: unknown): SiteBranding {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const siteName =
    typeof src.siteName === 'string' && src.siteName.trim()
      ? src.siteName.trim().slice(0, 60)
      : 'ji.africa';

  const cleanUrl = (v: unknown) =>
    typeof v === 'string' && (v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/'))
      ? v.trim()
      : null;

  return {
    siteName,
    logoLightUrl: cleanUrl(src.logoLightUrl),
    logoDarkUrl: cleanUrl(src.logoDarkUrl),
    logoScrolledUrl: cleanUrl(src.logoScrolledUrl),
    faviconUrl: cleanUrl(src.faviconUrl),
    faviconMime: typeof src.faviconMime === 'string' && src.faviconMime.trim() ? src.faviconMime.trim() : null,
    logoMaxHeight: clampLogoHeight(src.logoMaxHeight),
    footerLogoMaxHeight: clampFooterLogoHeight(src.footerLogoMaxHeight),
    version: typeof src.version === 'string' && src.version.trim() ? src.version.trim() : '0',
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : null,
  };
}

export function withAssetVersion(url: string | null, version: string): string | null {
  if (!url) return null;
  if (!version || version === '0') return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${encodeURIComponent(version)}`;
}

export function getResolvedFaviconHref(branding: SiteBranding): string {
  return withAssetVersion(branding.faviconUrl, branding.version) || '/icon?v=3';
}

export async function fetchSiteBranding(): Promise<SiteBranding> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(`${BRANDING_API_URL}/branding`, {
        next: { revalidate: 3600, tags: [BRANDING_TAG] },
        signal: controller.signal,
      });
      if (!res.ok) return DEFAULT_BRANDING;
      const data = await res.json();
      return normalizeBranding(data);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return DEFAULT_BRANDING;
  }
}