"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Download, X, Share, PlusSquare } from "lucide-react";

const AUTO_DISMISS_MS = 60_000; // 1 minute
const ENTRANCE_DELAY_MS = 4_500; // Wait 4.5s so users see content first
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const DISMISS_STORAGE_KEY = "ji_pwa_dismissed";
const INSTALLED_STORAGE_KEY = "ji_pwa_installed";
const SESSION_SEEN_KEY = "ji_pwa_session_hidden";

function isQuietRoute(pathname: string): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/ad/") ||
    pathname.startsWith("/sell") ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/profile")
  );
}

export default function PwaInstallBanner() {
  const pathname = usePathname() || "/";
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIos, setIsIos] = useState(false);
  const [isIosChrome, setIsIosChrome] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [entered, setEntered] = useState(false);
  const [progressActive, setProgressActive] = useState(false);
  const [progressDurationMs, setProgressDurationMs] = useState(AUTO_DISMISS_MS);

  const autoDismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingMsRef = useRef<number>(AUTO_DISMISS_MS);
  const timerStartedAtRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearAutoTimer = useCallback(() => {
    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
  }, []);

  const hideBanner = useCallback(
    (persistCooldown: boolean) => {
      clearAutoTimer();
      setIosGuideOpen(false);
      setClosing(true);
      try {
        sessionStorage.setItem(SESSION_SEEN_KEY, "1");
        if (persistCooldown) {
          localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
        }
      } catch {}
      setTimeout(() => {
        setVisible(false);
        setEligible(false);
        setClosing(false);
        setEntered(false);
        setDragOffset({ x: 0, y: 0 });
      }, 240);
    },
    [clearAutoTimer]
  );

  // Register SW & determine PWA install eligibility once
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone) return;

    try {
      if (localStorage.getItem(INSTALLED_STORAGE_KEY) === "1") return;
      if (sessionStorage.getItem(SESSION_SEEN_KEY) === "1") return;
      const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || 0);
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) return;
    } catch {}

    const ua = window.navigator.userAgent || "";
    const iosDevice = /iPad|iPhone|iPod/.test(ua);
    const iosCriOS = iosDevice && /CriOS/i.test(ua);
    if (iosDevice) {
      setIsIos(true);
      setIsIosChrome(iosCriOS);
      setEligible(true);
    }

    const onBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsIos(false);
      setEligible(true);
    };

    const onAppInstalled = () => {
      try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, "1");
      } catch {}
      hideBanner(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [hideBanner]);

  // Gentle delayed entrance only on browsing pages (never interrupts forms, chats, or ad CTAs)
  useEffect(() => {
    if (!eligible || visible || isQuietRoute(pathname)) return;
    const t = setTimeout(() => {
      remainingMsRef.current = AUTO_DISMISS_MS;
      setVisible(true);
    }, ENTRANCE_DELAY_MS);
    return () => clearTimeout(t);
  }, [eligible, visible, pathname]);

  // 60-second auto-dismiss timer (pauses automatically while user reads the iOS guide)
  useEffect(() => {
    if (!visible || closing || isQuietRoute(pathname)) {
      clearAutoTimer();
      setProgressActive(false);
      return;
    }

    if (iosGuideOpen) {
      if (timerStartedAtRef.current > 0) {
        const elapsed = Date.now() - timerStartedAtRef.current;
        remainingMsRef.current = Math.max(5_000, remainingMsRef.current - elapsed);
        timerStartedAtRef.current = 0;
      }
      clearAutoTimer();
      setProgressActive(false);
      return;
    }

    const ms = Math.max(1_000, remainingMsRef.current);
    setProgressDurationMs(ms);
    timerStartedAtRef.current = Date.now();
    // Kick off smooth entrance & progress bar transition on next paint
    const raf = requestAnimationFrame(() => {
      setEntered(true);
      setProgressActive(true);
    });
    autoDismissTimerRef.current = setTimeout(() => {
      // Auto-hide after 1 minute without nagging for the rest of this session
      hideBanner(false);
    }, ms);

    return () => {
      cancelAnimationFrame(raf);
      clearAutoTimer();
    };
  }, [visible, closing, iosGuideOpen, pathname, clearAutoTimer, hideBanner]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      clearAutoTimer();
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        try {
          localStorage.setItem(INSTALLED_STORAGE_KEY, "1");
        } catch {}
        hideBanner(true);
      } else {
        hideBanner(true);
      }
      return;
    }

    if (isIos) {
      setIosGuideOpen((prev) => !prev);
    }
  };

  // Swipe down or sideways to dismiss effortlessly on mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = Math.max(0, t.clientY - touchStartRef.current.y);
    setDragOffset({ x: dx, y: dy });
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current) return;
    touchStartRef.current = null;
    if (Math.abs(dragOffset.x) > 55 || dragOffset.y > 32) {
      hideBanner(true);
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  if (!visible || isQuietRoute(pathname)) return null;

  const dragOpacity = Math.max(
    0.25,
    1 - (Math.abs(dragOffset.x) / 140 + dragOffset.y / 90)
  );

  return (
    <div
      role="region"
      aria-label="Install ji.africa app"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        transform:
          closing || !entered
            ? "translateY(14px)"
            : `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)`,
        opacity: closing || !entered ? 0 : dragOpacity,
      }}
      className="fixed bottom-[calc(82px+env(safe-area-inset-bottom))] md:bottom-5 inset-x-3 sm:inset-x-auto sm:right-5 z-30 flex flex-col items-center sm:items-end pointer-events-none transition-all duration-300 ease-out"
    >
      {/* Compact iOS Install Instructions Popover */}
      {iosGuideOpen && (
        <div className="pointer-events-auto mb-2 w-full max-w-[332px] rounded-2xl bg-white/98 dark:bg-zinc-900/98 backdrop-blur-md border border-gray-200 dark:border-zinc-700 shadow-xl p-3.5 text-gray-900 dark:text-zinc-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black flex items-center gap-1.5">
              <PlusSquare className="w-3.5 h-3.5 text-brand-orange shrink-0" />
              Add ji.africa to Home Screen
            </p>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              aria-label="Close instructions"
              className="p-1 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <ol className="text-[11px] text-gray-600 dark:text-zinc-300 space-y-1.5 leading-snug list-decimal list-inside">
            <li>
              Tap the{" "}
              <span className="inline-flex items-center gap-0.5 font-bold text-gray-900 dark:text-white">
                Share <Share className="w-3 h-3 inline text-brand-orange" />
              </span>{" "}
              icon {isIosChrome ? "at the top of your browser bar" : "at the bottom of Safari"}.
            </li>
            <li>
              Scroll down and tap <strong className="text-gray-900 dark:text-white">&ldquo;Add to Home Screen&rdquo;</strong>.
            </li>
          </ol>

          <div className="flex items-center justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => hideBanner(true)}
              className="px-3 py-1 rounded-full bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 text-[11px] font-bold text-gray-700 dark:text-zinc-200 cursor-pointer"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="px-3.5 py-1 rounded-full bg-brand-orange hover:bg-orange-700 text-white text-[11px] font-black cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Sleek, Unobtrusive Floating Pill */}
      <div className="pointer-events-auto relative overflow-hidden w-full max-w-[332px] sm:w-auto sm:min-w-[300px] rounded-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-gray-200/95 dark:border-zinc-700/90 shadow-[0_8px_28px_rgba(15,23,42,0.14)] px-2.5 py-1.5">
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleInstallClick}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-brand-orange text-white flex items-center justify-center font-black text-sm tracking-tight shrink-0 shadow-xs">
              ji
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[12px] font-black text-gray-900 dark:text-zinc-100 truncate">
                Get ji.africa App
              </p>
              <p className="text-[10.5px] text-gray-500 dark:text-zinc-400 truncate">
                {isIos ? "Add to Home Screen • Free" : "Faster browsing • 1-tap access"}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 rounded-full bg-brand-orange hover:bg-orange-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-xs transition cursor-pointer"
            >
              {isIos ? <Share className="w-3 h-3" /> : <Download className="w-3 h-3" />}
              {isIos ? "Add" : "Install"}
            </button>
            <button
              type="button"
              onClick={() => hideBanner(true)}
              aria-label="Dismiss install prompt"
              className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Subtle 60-second auto-dismiss indicator */}
        {!iosGuideOpen && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-4 right-4 h-[2px] bg-gray-100 dark:bg-zinc-800 overflow-hidden rounded-full"
          >
            <div
              style={{
                width: progressActive ? "0%" : "100%",
                transition: progressActive
                  ? `width ${progressDurationMs}ms linear`
                  : "none",
              }}
              className="h-full bg-brand-orange/65 rounded-full"
            />
          </div>
        )}
      </div>
    </div>
  );
}
