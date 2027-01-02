"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Heart, PlusCircle, MessageSquare, User } from "lucide-react";
import { API_URL } from "../lib/api";

export default function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const [loggedIn, setLoggedIn] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);

  const syncWishlist = useCallback(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("ji_wishlist") || "[]");
      setWishlistCount(Array.isArray(raw) ? raw.length : 0);
    } catch {
      setWishlistCount(0);
    }
  }, []);

  const readCachedChatUnread = useCallback(() => {
    try {
      const cached = sessionStorage.getItem("ji_chat_unread_count");
      if (cached !== null) {
        setChatUnread(Number(cached) || 0);
        return true;
      }
    } catch {}
    return false;
  }, []);

  const syncChatUnread = useCallback(async () => {
    const token = localStorage.getItem("ji_token");
    if (!token) {
      setChatUnread(0);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/chat/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { unreadTotal?: number };
        const count = Number(data.unreadTotal) || 0;
        setChatUnread(count);
        try {
          sessionStorage.setItem("ji_chat_unread_count", String(count));
        } catch {}
      }
    } catch {}
  }, []);

  useEffect(() => {
    const syncAuth = () => {
      const hasSession = Boolean(
        localStorage.getItem("ji_token") && localStorage.getItem("ji_user")
      );
      setLoggedIn(hasSession);
      syncWishlist();
      if (hasSession) {
        // Prefer count already fetched by Navbar's /users/header-summary to avoid duplicate API calls
        readCachedChatUnread();
      } else {
        setChatUnread(0);
      }
    };

    const onUnreadSynced = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number" && Number.isFinite(detail)) {
        setChatUnread(detail);
      } else {
        readCachedChatUnread();
      }
    };

    const initTimer = setTimeout(syncAuth, 0);
    window.addEventListener("ji_user_updated", syncAuth);
    window.addEventListener("ji_wishlist_updated", syncWishlist);
    window.addEventListener("ji_chat_unread_synced", onUnreadSynced);
    window.addEventListener("ji_chat_updated", syncChatUnread);
    return () => {
      clearTimeout(initTimer);
      window.removeEventListener("ji_user_updated", syncAuth);
      window.removeEventListener("ji_wishlist_updated", syncWishlist);
      window.removeEventListener("ji_chat_unread_synced", onUnreadSynced);
      window.removeEventListener("ji_chat_updated", syncChatUnread);
    };
  }, [syncWishlist, syncChatUnread, readCachedChatUnread]);

  // Auto-hide only on /ad/* where the dedicated fixed buyer CTA bar sits
  if (pathname.startsWith("/ad/")) {
    return null;
  }

  const isHome = pathname === "/" || pathname.startsWith("/category/");
  const isSaved = pathname === "/wishlist";
  const isSell = pathname === "/sell";
  const isChats = pathname.startsWith("/messages");
  const isAccount =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/login");

  const accountHref = loggedIn ? "/dashboard/seller" : "/login";

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-t border-gray-200 dark:border-neutral-800 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 items-end h-[58px] px-1">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition ${
            isHome
              ? "text-brand-orange"
              : "text-gray-500 dark:text-neutral-400 hover:text-brand-orange"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-bold leading-none">Home</span>
        </Link>

        <Link
          href="/wishlist"
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition relative ${
            isSaved
              ? "text-brand-orange"
              : "text-gray-500 dark:text-neutral-400 hover:text-brand-orange"
          }`}
        >
          <span className="relative">
            <Heart className="w-5 h-5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-brand-orange text-white text-[9px] font-black min-w-[15px] h-[15px] px-1 rounded-full flex items-center justify-center border border-white dark:border-neutral-950">
                {wishlistCount > 9 ? "9+" : wishlistCount}
              </span>
            )}
          </span>
          <span className="text-[10px] font-bold leading-none">Saved</span>
        </Link>

        <Link
          href="/sell"
          className="flex flex-col items-center justify-end pb-[13px] h-full group"
          aria-label="Sell an item"
        >
          <span
            className={`-mt-6 mb-1 w-11 h-11 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-neutral-950 transition ${
              isSell
                ? "bg-orange-700 text-white"
                : "bg-brand-orange group-hover:bg-orange-700 text-white"
            }`}
          >
            <PlusCircle className="w-5 h-5" />
          </span>
          <span className="text-[10px] font-black text-brand-orange leading-none">
            Sell
          </span>
        </Link>

        <Link
          href="/messages"
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition relative ${
            isChats
              ? "text-brand-orange"
              : "text-gray-500 dark:text-neutral-400 hover:text-brand-orange"
          }`}
        >
          <span className="relative">
            <MessageSquare className="w-5 h-5" />
            {chatUnread > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-brand-orange text-white text-[9px] font-black min-w-[15px] h-[15px] px-1 rounded-full flex items-center justify-center border border-white dark:border-neutral-950">
                {chatUnread > 9 ? "9+" : chatUnread}
              </span>
            )}
          </span>
          <span className="text-[10px] font-bold leading-none">Chats</span>
        </Link>

        <Link
          href={accountHref}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition ${
            isAccount
              ? "text-brand-orange"
              : "text-gray-500 dark:text-neutral-400 hover:text-brand-orange"
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-bold leading-none">
            {loggedIn ? "Account" : "Sign In"}
          </span>
        </Link>
      </div>
    </nav>
  );
}
