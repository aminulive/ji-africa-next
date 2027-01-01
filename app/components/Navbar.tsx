"use client";

import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  Search,
  MapPin,
  Moon,
  Sun,
  BookOpen,
  Heart,
  MessageSquare,
  Bell,
  User,
  LayoutDashboard,
  Shield,
  LogOut,
  X,
  CheckCheck,
} from 'lucide-react';
import { useEffect, useState, useRef, useCallback, Suspense } from 'react';
import dynamic from 'next/dynamic';
import BrandLogo from './BrandLogo';
import { getCategoryPath } from '../lib/categoryUrl';
import { recordSearchBehavior, saveUserLocation } from '../utils/activity';
import { getCategoryVisualMeta } from '../lib/categoryThumbs';
import { API_URL } from '../lib/api';

let lastRemoteWishlistSync = 0;
let lastRemoteWishlistToken = "";

const LocationModal = dynamic(() => import('./LocationModal'), { ssr: false });

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [user, setUser] = useState<any>(null);
  const [isDark, setIsDark] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [locationLabel, setLocationLabel] = useState(
    searchParams.get('location') || 'All Nigeria'
  );
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const suggestAbortRef = useRef<AbortController | null>(null);

  const [wishlistCount, setWishlistCount] = useState(0);

  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let rafId: number | null = null;
    const evaluateScroll = () => {
      rafId = null;
      const heroEl = document.getElementById('ji-hero-section');
      if (heroEl) {
        const bottom = heroEl.getBoundingClientRect().bottom;
        setIsScrolled((prev) => {
          if (!prev && bottom <= 72) return true;
          if (prev && bottom >= 150) return false;
          return prev;
        });
      } else {
        const y = window.scrollY;
        setIsScrolled((prev) => {
          if (!prev && y > 240) return true;
          if (prev && y < 145) return false;
          return prev;
        });
      }
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluateScroll);
    };

    evaluateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('ji_theme');
    const darkActive =
      savedTheme === 'dark' || document.documentElement.classList.contains('dark');
    setIsDark(darkActive);
    if (darkActive) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('ji_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('ji_theme', 'light');
    }
  };

  useEffect(() => {
    setSearchQuery(searchParams.get('search') || '');
    setLocationLabel(searchParams.get('location') || 'All Nigeria');
  }, [searchParams]);

  useEffect(() => {
    const token = localStorage.getItem("ji_token");
    const pendingRedirect = localStorage.getItem("ji_redirect_after_login");
    if (token && pendingRedirect && pathname !== "/login") {
      localStorage.removeItem("ji_redirect_after_login");
      router.push(pendingRedirect);
    }
  }, [pathname, router]);

  const syncWishlistState = useCallback(async (fetchRemote = false) => {
    try {
      const localList = JSON.parse(localStorage.getItem("ji_wishlist") || "[]");
      setWishlistCount(Array.isArray(localList) ? localList.length : 0);
    } catch {
      setWishlistCount(0);
    }

    const token = localStorage.getItem("ji_token");
    if (!token || !fetchRemote) return;
    if (
      lastRemoteWishlistToken === token &&
      Date.now() - lastRemoteWishlistSync < 60_000
    ) {
      return;
    }
    lastRemoteWishlistToken = token;
    lastRemoteWishlistSync = Date.now();
    try {
      const res = await fetch(`${API_URL}/users/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const ads = await res.json();
        if (Array.isArray(ads)) {
          const ids = ads.map((a: any) => String(a.id));
          localStorage.setItem("ji_wishlist", JSON.stringify(ids));
          setWishlistCount(ids.length);
          window.dispatchEvent(new Event("ji_wishlist_updated"));
        }
      }
    } catch {}
  }, []);

  const fetchChatUnread = useCallback(async () => {
    const token = localStorage.getItem('ji_token');
    if (!token) {
      setChatUnreadCount(0);
      try { sessionStorage.removeItem('ji_chat_unread_count'); } catch {}
      window.dispatchEvent(new CustomEvent('ji_chat_unread_synced', { detail: 0 }));
      return;
    }
    try {
      const res = await fetch(`${API_URL}/chat/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const count = Number(data.unreadTotal) || 0;
        setChatUnreadCount(count);
        try { sessionStorage.setItem('ji_chat_unread_count', String(count)); } catch {}
        window.dispatchEvent(new CustomEvent('ji_chat_unread_synced', { detail: count }));
      }
    } catch {}
  }, []);

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('ji_token');
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/users/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(Number(data.unreadCount) || 0);
      }
    } catch {
    }
  }, []);

  const fetchHeaderSummary = useCallback(async () => {
    const token = localStorage.getItem('ji_token');
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setChatUnreadCount(0);
      try { sessionStorage.removeItem('ji_chat_unread_count'); } catch {}
      window.dispatchEvent(new CustomEvent('ji_chat_unread_synced', { detail: 0 }));
      syncWishlistState(false);
      return;
    }

    // Read local wishlist immediately for instant badge paint
    syncWishlistState(false);

    try {
      const res = await fetch(`${API_URL}/users/header-summary`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.wishlistIds)) {
          const ids = data.wishlistIds.map(String);
          lastRemoteWishlistToken = token;
          lastRemoteWishlistSync = Date.now();
          localStorage.setItem('ji_wishlist', JSON.stringify(ids));
          setWishlistCount(ids.length);
          window.dispatchEvent(new Event('ji_wishlist_updated'));
        }
        const unreadChat = Number(data.chatUnreadCount) || 0;
        setChatUnreadCount(unreadChat);
        try { sessionStorage.setItem('ji_chat_unread_count', String(unreadChat)); } catch {}
        window.dispatchEvent(new CustomEvent('ji_chat_unread_synced', { detail: unreadChat }));
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(Number(data.unreadNotificationsCount) || 0);
        return;
      }
    } catch {}

    // Fallback to legacy individual endpoints if backend hasn't rolled out /header-summary yet
    fetchNotifications();
    fetchChatUnread();
    syncWishlistState(true);
  }, [fetchNotifications, fetchChatUnread, syncWishlistState]);

  useEffect(() => {
    const syncUser = () => {
      const storedUser = localStorage.getItem('ji_user');
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
          void fetchHeaderSummary();
        } catch {
          console.error('Failed to parse user session');
        }
      } else {
        setUser(null);
        setNotifications([]);
        setUnreadCount(0);
        setChatUnreadCount(0);
        try { sessionStorage.removeItem('ji_chat_unread_count'); } catch {}
        window.dispatchEvent(new CustomEvent('ji_chat_unread_synced', { detail: 0 }));
        syncWishlistState(false);
      }
    };

    const onWishlistUpdated = () => syncWishlistState(false);

    syncUser();
    window.addEventListener('ji_user_updated', syncUser);
    window.addEventListener('ji_wishlist_updated', onWishlistUpdated);
    window.addEventListener('ji_notifications_updated', fetchNotifications);
    window.addEventListener('ji_chat_updated', fetchChatUnread);
    return () => {
      window.removeEventListener('ji_user_updated', syncUser);
      window.removeEventListener('ji_wishlist_updated', onWishlistUpdated);
      window.removeEventListener('ji_notifications_updated', fetchNotifications);
      window.removeEventListener('ji_chat_updated', fetchChatUnread);
    };
  }, [fetchHeaderSummary, fetchNotifications, fetchChatUnread, syncWishlistState]);

  const handleMarkNotificationsRead = async (notifId?: number) => {
    const token = localStorage.getItem('ji_token');
    if (!token) return;
    try {
      await fetch(`${API_URL}/users/notifications/read`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(notifId ? { id: notifId } : {}),
      });
      if (notifId) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } else {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setUnreadCount(0);
      }
    } catch {
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ji_user');
    localStorage.removeItem('ji_token');
    localStorage.removeItem('ji_wishlist');
    window.dispatchEvent(new Event('ji_wishlist_updated'));
    window.dispatchEvent(new Event('ji_user_updated'));
    setUser(null);
    window.location.href = '/';
  };

  const applyFilterNavigation = useCallback(
    (
      updates: {
        search?: string;
        regionId?: string;
        subRegionId?: string;
        location?: string;
      },
      useReplace = false
    ) => {
      const params = new URLSearchParams(searchParams.toString());

      if (updates.search !== undefined) {
        if (updates.search.trim()) params.set('search', updates.search.trim());
        else params.delete('search');
      }

      if (updates.regionId !== undefined) {
        if (updates.regionId) params.set('region_id', updates.regionId);
        else params.delete('region_id');
      }

      if (updates.subRegionId !== undefined) {
        if (updates.subRegionId) params.set('sub_region_id', updates.subRegionId);
        else params.delete('sub_region_id');
      }

      if (updates.location !== undefined) {
        if (updates.location && updates.location !== 'All Nigeria') {
          params.set('location', updates.location);
        } else {
          params.delete('location');
          params.delete('region_id');
          params.delete('sub_region_id');
        }
      }

      const qs = params.toString();
      const basePath = pathname?.startsWith('/category/') ? pathname : '/';
      const target = qs ? `${basePath}?${qs}` : basePath;
      if (useReplace) router.replace(target);
      else router.push(target);
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      if (suggestAbortRef.current) suggestAbortRef.current.abort();
      const ctrl = new AbortController();
      suggestAbortRef.current = ctrl;
      setLoadingSuggestions(true);
      try {
        const res = await fetch(
          `${API_URL}/ads/suggest?q=${encodeURIComponent(q)}`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') setSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectSuggestion = (item: any) => {
    setShowSuggestions(false);
    const chosenQuery = (item.query || searchQuery || '').trim();
    setSearchQuery(chosenQuery);
    recordSearchBehavior({
      query: chosenQuery,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      subcategory: item.subcategory,
      location: locationLabel,
    });
    if (item.categoryName) {
      const dest = getCategoryPath(
        { id: item.categoryId, name: item.categoryName },
        item.subcategory || undefined,
        {
          search: item.query,
          location: locationLabel !== 'All Nigeria' ? locationLabel : undefined,
        }
      );
      router.push(dest);
      return;
    }
    applyFilterNavigation({ search: chosenQuery }, false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    const trimmed = searchQuery.trim();
    if (trimmed) {
      recordSearchBehavior({ query: trimmed, location: locationLabel });
    }
    if (pathname?.startsWith('/category/')) {
      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) params.set('search', trimmed);
      else params.delete('search');
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
      return;
    }
    applyFilterNavigation({ search: searchQuery }, false);
  };

  const avatarSrc = user?.profile_image
    ? user.profile_image.startsWith('http') || user.profile_image.startsWith('data:')
      ? user.profile_image
      : `https://ji-africa-backend.onrender.com${user.profile_image}`
    : null;

  const adminRoles = ['super_admin', 'admin', 'moderator', 'country_manager'];
  const isAdmin = user && adminRoles.includes(user.role);

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-200 ${
          isScrolled
            ? 'bg-brand-orange border-b border-orange-900/30 text-white shadow-lg'
            : 'bg-white border-b border-gray-200/90 text-gray-900 shadow-xs'
        }`}
      >
        <div
          className={`mx-auto px-3 sm:px-5 lg:px-6 transition-all duration-200 ${
            isScrolled ? 'max-w-7xl' : 'max-w-6xl'
          }`}
        >
          <div
            className={`flex flex-wrap lg:flex-nowrap items-center justify-between lg:gap-x-3.5 transition-all duration-200 ${
              isScrolled
                ? 'gap-y-2.5 pt-3 pb-4 sm:pt-3.5 sm:pb-4 lg:py-4'
                : 'gap-y-2 py-2 lg:py-2.5'
            }`}
          >
            {/* Logo (switches to dark-mode / custom scrolled logo when navbar turns brand orange) */}
            <div className="order-1 flex items-center shrink-0 min-w-0">
              <Link
                href="/"
                className="flex items-center shrink-0 origin-left scale-[0.82] sm:scale-100"
                aria-label="Home"
              >
                <BrandLogo
                  placement="navbar"
                  surface={isScrolled ? 'scrolled' : 'auto'}
                  priority
                />
              </Link>
            </div>

            {/* Live Search & Location Filter Box (wider & slightly taller when scrolled for easy reach) */}
            <div
              className={`order-3 lg:order-2 w-full lg:w-auto lg:flex-1 flex items-center gap-1.5 sm:gap-2 transition-all duration-200 ${
                isScrolled ? 'lg:max-w-2xl' : 'lg:max-w-xl'
              }`}
            >
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className={`flex items-center gap-1 text-xs font-semibold px-2.5 sm:px-3 rounded-lg transition whitespace-nowrap max-w-[125px] sm:max-w-[148px] shrink-0 cursor-pointer ${
                  isScrolled
                    ? 'py-2.5 sm:py-3 bg-white/15 hover:bg-white/25 text-white border border-white/25'
                    : 'py-2 text-gray-600 bg-gray-100 hover:bg-gray-200'
                }`}
              >
                <MapPin
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isScrolled ? 'text-amber-300' : 'text-brand-orange'
                  }`}
                />
                <span className="truncate">{locationLabel}</span>
              </button>

              <div ref={searchBoxRef} className="flex-1 min-w-0 relative">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => {
                      if (searchQuery.trim()) setShowSuggestions(true);
                    }}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Search phones, cars, fashion..."
                    className={`w-full pl-8 sm:pl-9 ${
                      searchQuery ? 'pr-24 sm:pr-28' : 'pr-[4.5rem] sm:pr-20'
                    } rounded-lg focus:outline-none transition ${
                      isScrolled
                        ? 'py-2.5 sm:py-3 text-xs sm:text-sm ji-scrolled-search border-[1.5px] shadow-md focus:ring-2 focus:ring-white/40'
                        : 'py-2 text-xs sm:text-[13px] bg-white border-[1.5px] border-brand-orange focus:ring-2 focus:ring-brand-orange/20'
                    }`}
                  />
                  <Search
                    className={`w-3.5 h-3.5 text-brand-orange absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSuggestions([]);
                        setShowSuggestions(false);
                        if (pathname === '/') applyFilterNavigation({ search: '' }, true);
                      }}
                      aria-label="Clear search"
                      className="absolute right-[4.4rem] sm:right-[4.9rem] top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className={`absolute right-1 top-1 bottom-1 px-3 sm:px-4 rounded text-xs font-bold transition cursor-pointer ${
                      isScrolled
                        ? 'bg-gray-900 hover:bg-black text-white shadow-xs'
                        : 'bg-brand-orange hover:bg-orange-700 text-white'
                    }`}
                  >
                    Search
                  </button>
                </form>

                {showSuggestions && searchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-2xl z-50 overflow-hidden divide-y divide-gray-100 dark:divide-neutral-800">
                    {suggestions.length > 0 ? (
                      suggestions.map((item: any, idx: number) => {
                        const visual = item.categoryName
                          ? getCategoryVisualMeta(item.categoryName)
                          : null;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectSuggestion(item)}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-orange-50/70 dark:hover:bg-neutral-800 flex items-center justify-between gap-3 transition"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="text-xs text-gray-800 dark:text-neutral-200 truncate">
                                <strong className="font-extrabold text-gray-900 dark:text-white">
                                  {item.query}
                                </strong>
                                {item.categoryName && (
                                  <>
                                    {" "}in{" "}
                                    <span className="font-extrabold text-brand-orange">
                                      {item.subcategory || item.categoryName}
                                    </span>
                                  </>
                                )}
                              </span>
                            </div>
                            {visual && (
                              <img
                                src={visual.image}
                                alt={item.categoryName}
                                className="w-7 h-7 rounded-md object-cover border border-gray-200 shrink-0"
                              />
                            )}
                          </button>
                        );
                      })
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion({ query: searchQuery.trim() })}
                        className="w-full px-3.5 py-2.5 text-left text-xs text-gray-700 hover:bg-orange-50 flex items-center gap-2"
                      >
                        <Search className="w-3.5 h-3.5 text-brand-orange" />
                        <span>
                          {loadingSuggestions ? "Searching categories..." : "Search for "}
                          <strong>&ldquo;{searchQuery.trim()}&rdquo;</strong>
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Icons & Actions (stays aligned right beside logo on Row 1 on mobile) */}
            <div className="order-2 lg:order-3 flex items-center gap-1.5 sm:gap-3 lg:gap-3.5 shrink-0 relative">
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className={`p-2 -m-1 transition flex items-center justify-center rounded-lg cursor-pointer ${
                  isScrolled
                    ? 'text-white/90 hover:text-white hover:bg-white/15'
                    : 'text-gray-500 hover:text-brand-orange'
                }`}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? (
                  <Sun className="w-[1.05rem] h-[1.05rem] sm:w-[1.15rem] sm:h-[1.15rem] text-amber-300" />
                ) : (
                  <Moon className="w-[1.05rem] h-[1.05rem] sm:w-[1.15rem] sm:h-[1.15rem]" />
                )}
              </button>

              <Link
                href="/blog"
                className={`hidden md:flex transition items-center gap-1 text-xs font-bold ${
                  isScrolled
                    ? 'text-white/90 hover:text-white'
                    : 'text-gray-500 hover:text-brand-orange'
                }`}
                title="ji.africa Blog"
              >
                <BookOpen className="w-[1.05rem] h-[1.05rem] sm:w-[1.15rem] sm:h-[1.15rem]" />
                <span className="hidden xl:inline">Blog</span>
              </Link>

              <Link
                href="/wishlist"
                className={`hidden md:flex transition relative items-center ${
                  isScrolled
                    ? 'text-white/90 hover:text-white'
                    : 'text-gray-500 hover:text-brand-orange'
                }`}
                title="Saved Ads"
              >
                <Heart className="w-[1.05rem] h-[1.05rem] sm:w-[1.15rem] sm:h-[1.15rem]" />
                {wishlistCount > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-1.5 text-[8px] font-bold min-w-[14px] h-3.5 px-1 rounded-full flex items-center justify-center border ${
                      isScrolled
                        ? 'bg-amber-400 text-gray-950 border-brand-orange'
                        : 'bg-brand-orange text-white border-white'
                    }`}
                  >
                    {wishlistCount > 9 ? "9+" : wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                href="/messages"
                className={`hidden md:flex transition relative items-center ${
                  isScrolled
                    ? 'text-white/90 hover:text-white'
                    : 'text-gray-500 hover:text-brand-orange'
                }`}
                title="Messages & Custom Order Quotes"
              >
                <MessageSquare className="w-[1.05rem] h-[1.05rem] sm:w-[1.15rem] sm:h-[1.15rem]" />
                {chatUnreadCount > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-1.5 text-[8px] font-bold min-w-[14px] h-3.5 px-1 rounded-full flex items-center justify-center border ${
                      isScrolled
                        ? 'bg-amber-400 text-gray-950 border-brand-orange'
                        : 'bg-brand-orange text-white border-white'
                    }`}
                  >
                    {chatUnreadCount > 9 ? "9+" : chatUnreadCount}
                  </span>
                )}
              </Link>

              {/* Live Notifications Bell & Popover */}
              <div ref={notifMenuRef} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      const currentUrl =
                        typeof window !== 'undefined'
                          ? `${window.location.pathname}${window.location.search}`
                          : '/';
                      router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
                      return;
                    }
                    setNotifOpen((prev) => {
                      const next = !prev;
                      if (next) fetchNotifications();
                      return next;
                    });
                    setMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  className={`p-2 -m-1 transition relative flex items-center justify-center rounded-lg cursor-pointer ${
                    isScrolled
                      ? 'text-white/90 hover:text-white hover:bg-white/15'
                      : 'text-gray-500 hover:text-brand-orange'
                  }`}
                  title="Notifications"
                >
                  <Bell className="w-[1.05rem] h-[1.05rem] sm:w-[1.15rem] sm:h-[1.15rem]" />
                  {unreadCount > 0 && (
                    <span
                      className={`absolute top-0.5 right-0.5 text-[8px] font-bold min-w-[14px] h-3.5 px-1 rounded-full flex items-center justify-center border ${
                        isScrolled
                          ? 'bg-gray-950 text-white border-white/80'
                          : 'bg-red-500 text-white border-white'
                      }`}
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && user && (
                  <div className="absolute right-0 top-full mt-2 w-[calc(100vw-24px)] max-w-xs sm:w-80 z-50 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden text-gray-900">
                    <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                      <span className="font-bold text-xs text-gray-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleMarkNotificationsRead()}
                          className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                      {notifications.length > 0 ? (
                        notifications.map((n: any) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.is_read) handleMarkNotificationsRead(n.id);
                              setNotifOpen(false);
                              if (n.link) router.push(n.link);
                            }}
                            className={`w-full text-left px-4 py-3 text-xs cursor-pointer transition hover:bg-orange-50/60 ${
                              !n.is_read ? 'bg-orange-50/40' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-gray-900">{n.title}</p>
                              {!n.is_read && (
                                <span className="w-2 h-2 rounded-full bg-brand-orange shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-gray-600 mt-0.5 leading-relaxed">{n.message}</p>
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-8 text-center text-xs text-gray-400">
                          No notifications yet.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Tap & Click Profile Dropdown */}
              <div
                ref={profileMenuRef}
                className={`relative pl-1.5 sm:pl-2 border-l flex items-center ${
                  isScrolled ? 'border-white/25' : 'border-gray-200'
                }`}
              >
                {user ? (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen((prev) => !prev);
                        setNotifOpen(false);
                      }}
                      aria-expanded={menuOpen}
                      className="flex items-center gap-2 transition cursor-pointer py-0.5 focus:outline-none"
                    >
                      <div
                        className={`w-7 h-7 rounded-full bg-orange-100 text-orange-700 font-bold flex items-center justify-center text-xs overflow-hidden border shrink-0 ${
                          isScrolled ? 'border-white/60 ring-1 ring-white/25' : 'border-orange-200'
                        }`}
                      >
                        {avatarSrc ? (
                          <img
                            src={avatarSrc}
                            alt={user.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          user.full_name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <span
                        className={`text-xs font-bold hidden lg:block transition-colors ${
                          isScrolled
                            ? 'text-white hover:text-amber-200'
                            : 'text-gray-700 hover:text-brand-orange'
                        }`}
                      >
                        {user.full_name.split(' ')[0]}
                      </span>
                    </button>

                    {menuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-60 sm:w-56 z-50">
                        <div className="bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden text-gray-900">
                          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 relative overflow-hidden">
                            {user.is_verified && (
                              <div className="absolute -right-6 top-2 bg-blue-500 text-white text-[8px] font-bold px-6 py-0.5 rotate-45 shadow-sm">
                                VERIFIED
                              </div>
                            )}
                            <p className="font-bold text-sm text-gray-900">{user.full_name}</p>
                            <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
                          </div>

                          <div className="py-1 bg-white">
                            <Link
                              href="/profile"
                              onClick={() => setMenuOpen(false)}
                              className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-orange-50 hover:text-brand-orange flex items-center gap-2 transition"
                            >
                              <User className="w-4 h-4 text-gray-400" /> My Profile &amp; Shop
                            </Link>
                            <Link
                              href="/messages"
                              onClick={() => setMenuOpen(false)}
                              className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-orange-50 hover:text-brand-orange flex items-center justify-between transition"
                            >
                              <span className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-brand-orange" /> Messages &amp; Quotes
                              </span>
                              {chatUnreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-brand-orange text-white text-[9px] font-black">
                                  {chatUnreadCount}
                                </span>
                              )}
                            </Link>
                            <Link
                              href="/dashboard/seller"
                              onClick={() => setMenuOpen(false)}
                              className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-orange-50 hover:text-brand-orange flex items-center gap-2 transition"
                            >
                              <LayoutDashboard className="w-4 h-4 text-gray-400" /> Seller Dashboard
                            </Link>
                            {isAdmin && (
                              <Link
                                href="/dashboard/admin"
                                onClick={() => setMenuOpen(false)}
                                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-900 bg-gray-100 hover:bg-gray-200 flex items-center gap-2 transition"
                              >
                                <Shield className="w-4 h-4 text-brand-orange" /> Admin Center
                              </Link>
                            )}
                          </div>

                          <div className="border-t border-gray-100 py-1 bg-white">
                            <button
                              type="button"
                              onClick={() => {
                                setMenuOpen(false);
                                handleLogout();
                              }}
                              className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition"
                            >
                              <LogOut className="w-4 h-4" /> Log Out
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className={`inline-flex items-center justify-center px-2.5 sm:px-3 py-1.5 rounded-lg border text-[10.5px] sm:text-xs font-extrabold whitespace-nowrap tracking-tight transition ${
                      isScrolled
                        ? 'ji-scrolled-signin shadow-xs'
                        : 'border-orange-200 bg-orange-50 hover:bg-orange-100 text-brand-orange'
                    }`}
                  >
                    <span className="sm:hidden">Sign In</span>
                    <span className="hidden sm:inline">Sign In / Sign Up</span>
                  </Link>
                )}
              </div>

              <Link
                href="/sell"
                className="hidden md:inline-flex items-center justify-center bg-amber-400 hover:bg-amber-500 text-gray-950 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-black tracking-wide shadow-sm transition shrink-0 ji-sell-cta"
              >
                SELL
              </Link>
            </div>
          </div>
        </div>
      </header>

      <LocationModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelectLocation={({ regionId, subRegionId, label }) => {
          setLocationLabel(label);
          saveUserLocation(label);
          applyFilterNavigation({ regionId, subRegionId, location: label });
        }}
      />
    </>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<div className="h-16 bg-white border-b border-gray-200" />}>
      <NavbarContent />
    </Suspense>
  );
}