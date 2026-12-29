"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, AlertTriangle, X, ArrowRight } from "lucide-react";
import { useSiteCms } from "./SiteCmsProvider";
import { normalizeCmsHref } from "../lib/cms";

export default function AnnouncementBar() {
  const { cms } = useSiteCms();
  const [dismissed, setDismissed] = useState(false);
  const [nowTs, setNowTs] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setNowTs(Date.now()), 0);
    return () => clearTimeout(timer);
  }, []);

  const maintenanceOn = Boolean(cms.global.maintenanceBannerEnabled && cms.global.maintenanceBannerText);

  const ann = cms.announcement;
  let annActive = Boolean(ann.enabled && ann.text && !dismissed);
  if (annActive && ann.startsAt && nowTs !== null) {
    const start = Date.parse(ann.startsAt);
    if (Number.isFinite(start) && start > nowTs) {
      annActive = false;
    }
  }
  if (annActive && ann.expiresAt && nowTs !== null) {
    const exp = Date.parse(ann.expiresAt);
    if (Number.isFinite(exp) && exp < nowTs) {
      annActive = false;
    }
  }

  if (!maintenanceOn && !annActive) return null;

  const themeClass =
    ann.theme === "orange"
      ? "bg-brand-orange text-white"
      : ann.theme === "emerald"
      ? "bg-emerald-700 text-white"
      : "bg-gray-900 text-gray-100";

  const ctaHref = normalizeCmsHref(ann.ctaUrl, "");
  const isExternalCta = /^https?:\/\//i.test(ctaHref);

  return (
    <div className="w-full z-40">
      {maintenanceOn && (
        <div className="bg-amber-500 text-gray-950 text-xs font-bold px-3 py-1.5 text-center flex items-center justify-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{cms.global.maintenanceBannerText}</span>
        </div>
      )}

      {annActive && (
        <div className={`${themeClass} text-[11px] sm:text-xs font-semibold px-3 py-1.5 relative`}>
          <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 pr-6 text-center">
            <Megaphone className="w-3.5 h-3.5 shrink-0 opacity-90 hidden sm:inline" />
            <span className="line-clamp-1">{ann.text}</span>
            {ann.ctaLabel && ctaHref && (
              isExternalCta ? (
                <a
                  href={ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 underline underline-offset-2 font-black hover:opacity-80 shrink-0"
                >
                  <span>{ann.ctaLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </a>
              ) : (
                <Link
                  href={ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 underline underline-offset-2 font-black hover:opacity-80 shrink-0"
                >
                  <span>{ann.ctaLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )
            )}
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
