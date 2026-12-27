"use client";

import { createContext, useContext, useEffect, useState } from "react";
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

  useEffect(() => {
    const onCmsUpdated = (ev: Event) => {
      const custom = ev as CustomEvent<SiteCmsConfig>;
      if (!custom?.detail) return;
      setCmsState(normalizeSiteCms(custom.detail));
    };
    window.addEventListener("ji_cms_updated", onCmsUpdated);
    return () => window.removeEventListener("ji_cms_updated", onCmsUpdated);
  }, []);

  const setCms = (next: SiteCmsConfig) => {
    const normalized = normalizeSiteCms(next);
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
