"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";

const BUILD_TIME_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "").trim();
const TURNSTILE_CALLBACK_NAME = "__jiTurnstileOnLoad";
const TURNSTILE_SCRIPT_SRC = `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=${TURNSTILE_CALLBACK_NAME}`;

export const isTurnstileConfigured = BUILD_TIME_SITE_KEY.length > 0;

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: "auto" | "light" | "dark";
      size?: "normal" | "compact" | "flexible";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: (errorCode?: string) => void;
    }
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __jiTurnstileOnLoad?: () => void;
  }
}

let cachedRuntimeSiteKey: string | null = BUILD_TIME_SITE_KEY || null;
let runtimeSiteKeyPromise: Promise<string> | null = null;

function resolveTurnstileSiteKey(): Promise<string> {
  if (cachedRuntimeSiteKey !== null) return Promise.resolve(cachedRuntimeSiteKey);
  if (runtimeSiteKeyPromise) return runtimeSiteKeyPromise;

  runtimeSiteKeyPromise = fetch("/api/security-config")
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { turnstileSiteKey?: string } | null) => {
      const key = typeof data?.turnstileSiteKey === "string" ? data.turnstileSiteKey.trim() : "";
      cachedRuntimeSiteKey = key;
      return key;
    })
    .catch(() => {
      cachedRuntimeSiteKey = "";
      return "";
    });

  return runtimeSiteKeyPromise;
}

export function useTurnstileSiteKey(): { siteKey: string; configured: boolean } {
  const [siteKey, setSiteKey] = useState<string>(cachedRuntimeSiteKey || BUILD_TIME_SITE_KEY);

  useEffect(() => {
    if (siteKey) return;
    let cancelled = false;
    void resolveTurnstileSiteKey().then((resolved) => {
      if (!cancelled && resolved) {
        setSiteKey(resolved);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [siteKey]);

  return { siteKey, configured: siteKey.length > 0 };
}

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    window.__jiTurnstileOnLoad = () => {
      finish();
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
    );
    if (existing) {
      if (window.turnstile) {
        finish();
        return;
      }
      const poll = setInterval(() => {
        if (window.turnstile) {
          clearInterval(poll);
          finish();
        }
      }, 60);
      setTimeout(() => {
        clearInterval(poll);
        if (!settled) {
          turnstileScriptPromise = null;
          reject(new Error("Turnstile load timeout"));
        }
      }, 8000);
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.turnstile) finish();
    };
    script.onerror = () => {
      if (!settled) {
        settled = true;
        turnstileScriptPromise = null;
        reject(new Error("Turnstile script failed"));
      }
    };
    document.head.appendChild(script);

    setTimeout(() => {
      if (!settled) {
        if (window.turnstile) {
          finish();
        } else {
          settled = true;
          turnstileScriptPromise = null;
          reject(new Error("Turnstile init timeout"));
        }
      }
    }, 8000);
  });

  return turnstileScriptPromise;
}

interface TurnstileWidgetProps {
  action?: string;
  onToken: (token: string) => void;
  resetKey?: number;
  className?: string;
}

export default function TurnstileWidget({
  action,
  onToken,
  resetKey = 0,
  className = "",
}: TurnstileWidgetProps) {
  const { siteKey } = useTurnstileSiteKey();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const [widgetState, setWidgetState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;

    void loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {}
          widgetIdRef.current = null;
        }
        setWidgetState("ready");
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme: "auto",
          size: "flexible",
          callback: (token: string) => {
            onTokenRef.current(token);
          },
          "expired-callback": () => {
            onTokenRef.current("");
          },
          "error-callback": () => {
            setWidgetState("error");
            onTokenRef.current("");
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setWidgetState("error");
          onTokenRef.current("");
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, action]);

  useEffect(() => {
    if (resetKey <= 0 || !widgetIdRef.current || !window.turnstile) return;
    try {
      window.turnstile.reset(widgetIdRef.current);
      onTokenRef.current("");
    } catch {}
  }, [resetKey]);

  if (!siteKey) return null;

  return (
    <div className={`min-h-[65px] space-y-1.5 ${className}`}>
      {widgetState === "loading" && (
        <div className="flex items-center gap-2 text-[11px] font-semibold text-gray-500 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg px-3 py-2.5">
          <ShieldCheck className="w-4 h-4 text-brand-orange animate-pulse shrink-0" />
          <span>Loading Cloudflare security check...</span>
        </div>
      )}
      {widgetState === "error" && (
        <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Security check could not load. Please disable ad-blockers for ji.africa or refresh the page.
        </div>
      )}
      <div ref={containerRef} />
    </div>
  );
}
