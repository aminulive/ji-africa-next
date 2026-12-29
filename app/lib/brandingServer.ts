import { cacheLife, cacheTag } from 'next/cache';
import { DEFAULT_BRANDING, SiteBranding, normalizeBranding } from './branding';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://ji-africa-backend.onrender.com/api';

export async function getCachedSiteBranding(): Promise<SiteBranding> {
  'use cache';
  cacheTag('site-branding');

  try {
    const res = await fetch(`${API_URL}/branding`, {
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const data = await res.json();
      const payload =
        data && typeof data === 'object' && 'branding' in data ? data.branding : data;
      cacheLife('hours');
      return normalizeBranding(payload);
    }
  } catch {}

  // Never poison the cache for hours if backend briefly times out or returns 502
  cacheLife({ stale: 30, revalidate: 120, expire: 300 });
  return DEFAULT_BRANDING;
}
