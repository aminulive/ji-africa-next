import { cacheLife, cacheTag } from 'next/cache';
import { DEFAULT_BRANDING, SiteBranding, normalizeBranding } from './branding';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://ji-africa-backend.onrender.com/api';

export async function getCachedSiteBranding(): Promise<SiteBranding> {
  'use cache';
  cacheLife('hours');
  cacheTag('site-branding');

  try {
    const res = await fetch(`${API_URL}/branding`);
    if (!res.ok) return DEFAULT_BRANDING;
    const data = await res.json();
    const payload =
      data && typeof data === 'object' && 'branding' in data ? data.branding : data;
    return normalizeBranding(payload);
  } catch {
    return DEFAULT_BRANDING;
  }
}