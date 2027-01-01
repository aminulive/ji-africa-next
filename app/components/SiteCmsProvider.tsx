"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { API_URL } from "../lib/api";
import { DEFAULT_SITE_CMS, SiteCmsConfig, normalizeSiteCms } from "../lib/cms";

interface SiteCmsContextValue {
  cms: SiteCmsConfig;
  setCms: (next: SiteCmsConfig) => void;
}

const SiteCmsContext = createContext<SiteCmsContextValue>({
  cms: DEFAULT_SITE_CMS,
  setCms: () => {},
});

export function SiteCmsProvider({
  initialCms,
  children,
}: {
  initialCms?: SiteCmsConfig | null;
  children: React.ReactNode;
}) {
  const [cms, setCmsState] = useState<SiteCmsConfig>(() =>
    initialCms ? normalizeSiteCms(initialCms) : DEFAULT_SITE_CMS
  );
  const initialVersionRef = useRef<string>(initialCms?.version || "0");

  useEffect(() => {
    if (!initialCms) return;
    const nextVersion = initialCms.version || "0";
    if (nextVersion !== initialVersionRef.current) {
      initialVersionRef.current = nextVersion;
      setCmsState(normalizeSiteCms(initialCms));
    }
  }, [initialCms]);

  useEffect(() => {
    const onCmsUpdated = (ev: Event) => {
      const custom = ev as CustomEvent<SiteCmsConfig>;
      if (!custom?.detail) return;
      const norm = normalizeSiteCms(custom.detail);
      initialVersionRef.current = norm.version || initialVersionRef.current;
      setCmsState(norm);
    };
    window.addEventListener("ji_cms_updated", onCmsUpdated);
    return () => window.removeEventListener("ji_cms_updated", onCmsUpdated);
  }, []);

  // One-shot lightweight browser sync so live Maintenance & Promo toggles appear immediately
  // even on pre-rendered pages, without adding Vercel Runtime Cache Writes.
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/cms/site`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || typeof data !== "object") return;
        const fresh = normalizeSiteCms(data);
        setCmsState((prev) => {
          const sameVersion = fresh.version && prev.version && fresh.version === prev.version;
          const sameBanners =
            fresh.global.maintenanceBannerEnabled === prev.global.maintenanceBannerEnabled &&
            fresh.global.maintenanceBannerText === prev.global.maintenanceBannerText &&
            fresh.announcement.enabled === prev.announcement.enabled &&
            fresh.announcement.text === prev.announcement.text &&
            fresh.announcement.expiresAt === prev.announcement.expiresAt &&
            fresh.announcement.startsAt === prev.announcement.startsAt;
          if (sameVersion && sameBanners) return prev;
          initialVersionRef.current = fresh.version || initialVersionRef.current;
          return fresh;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const setCms = (next: SiteCmsConfig) => {
    const normalized = normalizeSiteCms(next);
    initialVersionRef.current = normalized.version || initialVersionRef.current;
    setCmsState(normalized);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("ji_cms_updated", { detail: normalized }));
    }
  };

  return (
    <SiteCmsContext.Provider value={{ cms, setCms }}>
      {children}
    </SiteCmsContext.Provider>
  );
}

export function useSiteCms() {
  return useContext(SiteCmsContext);
}
