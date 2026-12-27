"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const [showPill, setShowPill] = useState(false);

  const pillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (pillTimerRef.current) {
      clearTimeout(pillTimerRef.current);
      pillTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  // Clear loading indicator whenever route navigation completes
  const routeKey = `${pathname}?${searchParams.toString()}`;
  useEffect(() => {
    clearTimers();
    const t = setTimeout(() => {
      setNavigating(false);
      setShowPill(false);
    }, 0);
    return () => clearTimeout(t);
  }, [routeKey]);

  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.origin);
        if (dest.origin !== window.location.origin) return;
        const currentFull = `${window.location.pathname}${window.location.search}`;
        const destFull = `${dest.pathname}${dest.search}`;
        if (destFull === currentFull) return;

        clearTimers();
        setNavigating(true);

        // On /ad/... routes, AdLoadingPreview paints immediately at 0ms so delay the floating pill longer
        const pillDelayMs = dest.pathname.startsWith("/ad/") ? 650 : 180;
        pillTimerRef.current = setTimeout(() => {
          setShowPill(true);
        }, pillDelayMs);

        safetyTimerRef.current = setTimeout(() => {
          setNavigating(false);
          setShowPill(false);
        }, 15000);
      } catch {}
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      clearTimers();
    };
  }, []);

  if (!navigating) return null;

  return (
    <>
      {/* Crisp top orange progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 z-[100] bg-orange-100/60 overflow-hidden pointer-events-none">
        <div className="h-full w-2/3 bg-gradient-to-r from-brand-orange via-amber-400 to-brand-orange animate-pulse rounded-r-full" />
      </div>

      {/* Clear orange loading circle indicator for uncached pages */}
      {showPill && (
        <div
          className="fixed inset-0 z-[95] pointer-events-none flex items-center justify-center"
          aria-live="polite"
        >
          <div className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border border-orange-200 dark:border-orange-500/30 shadow-xl rounded-2xl px-4 py-3 flex items-center gap-2.5">
            <Loader2 className="w-5 h-5 animate-spin text-brand-orange shrink-0" />
            <span className="text-xs font-extrabold text-gray-800 dark:text-neutral-100">
              Loading page...
            </span>
          </div>
        </div>
      )}
    </>
  );
}
