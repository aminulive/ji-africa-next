"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_BRANDING,
  SiteBranding,
  getResolvedFaviconHref,
  normalizeBranding,
} from '../lib/branding';

function isSameBranding(a: SiteBranding, b: SiteBranding): boolean {
  return (
    a.siteName === b.siteName &&
    a.logoLightUrl === b.logoLightUrl &&
    a.logoDarkUrl === b.logoDarkUrl &&
    a.faviconUrl === b.faviconUrl &&
    a.faviconMime === b.faviconMime &&
    a.logoMaxHeight === b.logoMaxHeight &&
    a.version === b.version &&
    a.updatedAt === b.updatedAt
  );
}

interface SiteBrandingContextValue {
  branding: SiteBranding;
  setBranding: (next: SiteBranding) => void;
}

const SiteBrandingContext = createContext<SiteBrandingContextValue>({
  branding: DEFAULT_BRANDING,
  setBranding: () => {},
});

function syncFaviconLinks(branding: SiteBranding) {
  if (typeof document === 'undefined') return;
  const href = getResolvedFaviconHref(branding);
  const cleanPath = href.split('?')[0].split('#')[0].toLowerCase();
  const type =
    branding.faviconMime ||
    (cleanPath.endsWith('.ico') ? 'image/x-icon' : 'image/png');

  const rels = ['icon', 'shortcut icon', 'apple-touch-icon'];
  for (const rel of rels) {
    const existing = Array.from(
      document.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`)
    );
    if (existing.length === 0) {
      const link = document.createElement('link');
      link.rel = rel;
      link.href = href;
      if (rel !== 'apple-touch-icon') {
        link.type = type;
      }
      document.head.appendChild(link);
      continue;
    }

    for (const link of existing) {
      link.href = href;
      if (rel !== 'apple-touch-icon') {
        link.type = type;
      }
      if (branding.faviconUrl) {
        link.removeAttribute('sizes');
      }
    }
  }
}

export function SiteBrandingProvider({
  initialBranding,
  children,
}: {
  initialBranding?: SiteBranding | null;
  children: React.ReactNode;
}) {
  const [branding, setBrandingState] = useState<SiteBranding>(() =>
    initialBranding ? normalizeBranding(initialBranding) : DEFAULT_BRANDING
  );
  const brandingRef = useRef<SiteBranding>(branding);

  useEffect(() => {
    brandingRef.current = branding;
  }, [branding]);

  useEffect(() => {
    if (initialBranding) {
      const normalized = normalizeBranding(initialBranding);
      if (!isSameBranding(brandingRef.current, normalized)) {
        brandingRef.current = normalized;
        setBrandingState(normalized);
        syncFaviconLinks(normalized);
      }
    }
  }, [initialBranding]);

  useEffect(() => {
    const handleBrandingEvent = (ev: Event) => {
      const custom = ev as CustomEvent<SiteBranding>;
      if (!custom?.detail) return;
      const normalized = normalizeBranding(custom.detail);
      if (isSameBranding(brandingRef.current, normalized)) return;
      brandingRef.current = normalized;
      setBrandingState(normalized);
      syncFaviconLinks(normalized);
    };

    window.addEventListener('ji_branding_updated', handleBrandingEvent);
    return () => window.removeEventListener('ji_branding_updated', handleBrandingEvent);
  }, []);

  const setBranding = useCallback((next: SiteBranding) => {
    const normalized = normalizeBranding(next);
    if (isSameBranding(brandingRef.current, normalized)) {
      return;
    }
    brandingRef.current = normalized;
    setBrandingState(normalized);
    syncFaviconLinks(normalized);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ji_branding_updated', { detail: normalized }));
    }
  }, []);

  const contextValue = useMemo(
    () => ({ branding, setBranding }),
    [branding, setBranding]
  );

  return (
    <SiteBrandingContext.Provider value={contextValue}>
      {children}
    </SiteBrandingContext.Provider>
  );
}

export function useSiteBranding() {
  return useContext(SiteBrandingContext);
}