"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, AlertTriangle, X, ArrowRight } from "lucide-react";
import { useSiteCms } from "./SiteCmsProvider";
import { getAnnouncementScheduleState, normalizeCmsHref } from "../lib/cms";

export default function AnnouncementBar() {
  const { cms } = useSiteCms();
  const [dismissedSig, setDismissedSig] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setNowTs(Date.now()), 0);
    return () => clearTimeout(timer);
  }, []);

  const maintenanceOn = Boolean(
    cms.global.maintenanceBannerEnabled && cms.global.maintenanceBannerText?.trim()
  );

  const ann = cms.announcement;
  const annSignature = `${ann.text}|${ann.ctaLabel}|${ann.ctaUrl}|${ann.theme}|${ann.startsAt || ""}|${ann.expiresAt || ""}`;
  const isDismissed = dismissedSig === annSignature;
  const schedule = getAnnouncementScheduleState(ann, nowTs);
  const annActive = schedule.isVisible && !isDismissed;

  if (!maintenanceOn && !annActive) return null;

  const themeClass =
    ann.theme === "orange"
      ? "bg-brand-orange text-white border-b border-white/25"
      : ann.theme === "emerald"
      ? "bg-emerald-700 text-white border-b border-emerald-900/30"
      : "bg-gray-900 text-gray-100 border-b border-white/15";

  const ctaHref = normalizeCmsHref(ann.ctaUrl, "");
  const isExternalCta = /^https?:\/\//i.test(ctaHref);

  return (
    <div className="w-full">
      {maintenanceOn && (
        <div
          role="status"
          className="bg-amber-400 text-gray-950 text-[11px] sm:text-xs font-extrabold px-3 py-1.5 text-center flex items-center justify-center gap-2 border-b border-amber-600/35"
        >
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
            onClick={() => setDismissedSig(annSignature)}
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
