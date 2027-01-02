"use client";
import { API_BASE, API_URL } from "@/app/lib/api";

import { getAdPath, getAdUrl } from '../lib/adUrl';
import { getCategoryPath } from '../lib/categoryUrl';
import { flattenImageUrls } from '../lib/imageUrls';
import { cleanAdDescription } from '../lib/textSanitize';
import {
  formatSellerPresence,
  formatAvgResponseTime,
  type SellerEngagementMetrics,
} from '../lib/sellerPresence';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  BadgeCheck,
  PhoneCall,
  Phone,
  MessageCircle,
  Heart,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Layers,
  Slash,
  CheckCircle2,
  Flag,
  X,
  Loader2,
  Star,
  Eye,
  Tag,
  PlusCircle,
  Sparkles,
  Truck,
  Building2,
  Clock,
  Globe,
  Pencil,
  LayoutDashboard,
} from 'lucide-react';
import ProductCard from './ProductCard';
import { useSiteCms } from './SiteCmsProvider';


type PendingAdActionType =
  | 'chat'
  | 'save'
  | 'review'
  | 'trust'
  | 'contact'
  | 'whatsapp'
  | 'offer';

function formatPhoneNG(phone: string) {
  if (!phone) return '';
  const cleaned = phone.toString().trim();
  if (cleaned.startsWith('0')) return '+234' + cleaned.substring(1);
  if (!cleaned.startsWith('+')) return '+' + cleaned;
  return cleaned;
}

function buildHeroImgSrcSet(resolvedUrl: string): string | undefined {
  if (!resolvedUrl || !resolvedUrl.includes('res.cloudinary.com/') || !resolvedUrl.includes('/upload/w_1200,')) {
    return undefined;
  }
  const mobileUrl = resolvedUrl.replace('/upload/w_1200,', '/upload/w_640,');
  return `${mobileUrl} 640w, ${resolvedUrl} 1200w`;
}

function cleanDisplayDescription(raw: unknown): string {
  return cleanAdDescription(raw);
}

function resolveImg(path: string, width = 1200) {
  if (!path) return '';
  const safeWidth = typeof width === 'number' && width >= 60 ? width : 1200;
  const full =
    path.startsWith('http') || path.startsWith('data:')
      ? path
      : `${API_BASE}${path}`;
  if (
    full.includes('res.cloudinary.com') &&
    full.includes('/upload/') &&
    !full.includes('/upload/w_')
  ) {
    return full.replace('/upload/', `/upload/w_${safeWidth},c_limit,q_auto:good,f_auto/`);
  }
  return full;
}

function resolveThumbImg(url: string) {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/w_1200,')) {
    return url.replace('/upload/w_1200,c_limit,q_auto:good,f_auto/', '/upload/w_180,h_180,c_fill,q_auto,f_auto/');
  }
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/w_')) {
    return url.replace('/upload/', '/upload/w_180,h_180,c_fill,q_auto,f_auto/');
  }
  return url;
}

export default function AdDetailsClient({
  ad: initialAd,
  similarAds: initialSimilarAds,
}: {
  ad: any;
  similarAds: any[];
}) {
  const router = useRouter();
  const { cms } = useSiteCms();
  const resumedActionRef = useRef(false);
  const reviewTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [similarAds, setSimilarAds] = useState<any[]>(initialSimilarAds || []);
  const ad = initialAd;

  // Load similar ads non-blockingly after hero paint so product pages open immediately
  useEffect(() => {
    if (Array.isArray(initialSimilarAds) && initialSimilarAds.length > 0) {
      setSimilarAds(initialSimilarAds);
      return;
    }
    if (!initialAd?.id) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      const catQuery = initialAd.category_id ? `&category=${initialAd.category_id}` : '';
      fetch(`${API_URL}/ads?page=1&limit=16${catQuery}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (cancelled || !Array.isArray(json?.ads)) return;
          const ranked = json.ads
            .filter(
              (a: any) =>
                String(a.id) !== String(initialAd.id) &&
                a.status !== 'Unavailable' &&
                a.status !== 'unavailable' &&
                Number(a.price || 0) >= 500
            )
            .map((a: any) => {
              let score = 1;
              if (String(a.category_id) === String(initialAd.category_id)) score += 10;
              if (a.subcategory && initialAd.subcategory && a.subcategory === initialAd.subcategory) score += 5;
              if (a.brand && initialAd.brand && String(a.brand).toLowerCase() === String(initialAd.brand).toLowerCase()) score += 4;
              if (String(a.region_id) === String(initialAd.region_id)) score += 4;
              return { ...a, score };
            })
            .sort((a: any, b: any) => b.score - a.score)
            .slice(0, 4);
          setSimilarAds(ranked);
        })
        .catch(() => {});
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [initialAd?.id, initialAd?.category_id, initialAd?.subcategory, initialAd?.brand, initialAd?.region_id, initialSimilarAds]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const [showPhone, setShowPhone] = useState(false);
  const [revealedPhone, setRevealedPhone] = useState('');
  const [loadingContact, setLoadingContact] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [toast, setToast] = useState('');
  const [adPageUrl, setAdPageUrl] = useState(getAdUrl(initialAd));
  const [viewsCount, setViewsCount] = useState<number>(Number(initialAd.views_count) || 0);
  const [sellerMetrics, setSellerMetrics] = useState<SellerEngagementMetrics | null>(
    initialAd?.seller_metrics || null
  );

  // Reviews State
  const [reviews, setReviews] = useState<any[]>([]);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Offer Modal State
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerName, setOfferName] = useState('');
  const [offerPhone, setOfferPhone] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  // JI Trust Escrow Modal State
  const [showTrustModal, setShowTrustModal] = useState(false);
  const [showTrustInfoModal, setShowTrustInfoModal] = useState(false);
  const [trustBuyerName, setTrustBuyerName] = useState('');
  const [trustBuyerPhone, setTrustBuyerPhone] = useState('');
  const [trustAddress, setTrustAddress] = useState('');
  const [trustDeliveryState, setTrustDeliveryState] = useState('Lagos');
  const [stateDeliveryRates, setStateDeliveryRates] = useState<Record<string, number>>({
    Lagos: 3000,
    'Abuja (FCT)': 4500,
    Rivers: 4800,
    Kano: 5200,
    Kaduna: 5000,
    Oyo: 4000,
    Ogun: 3800,
    Enugu: 4500,
    Anambra: 4500,
    Delta: 4500,
    Edo: 4500,
  });
  const [nigeriaStatesList, setNigeriaStatesList] = useState<string[]>([
    'Abia', 'Abuja (FCT)', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa',
    'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
    'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
    'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers',
    'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
  ]);
  const [defaultStateDeliveryFee, setDefaultStateDeliveryFee] = useState(4500);
  const [freeDeliveryEnabled, setFreeDeliveryEnabled] = useState(false);
  const [startingTrust, setStartingTrust] = useState(false);
  const [trustCheckoutStep, setTrustCheckoutStep] = useState<'details' | 'receipt'>('details');
  const [trustOrderData, setTrustOrderData] = useState<any>(null);

  // Callback Modal State
  const [showCallbackModal, setShowCallbackModal] = useState(false);
  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbMessage, setCbMessage] = useState('');
  const [sendingCallback, setSendingCallback] = useState(false);

  // Report & Share Modals
  const [showReportModal, setShowReportModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [reportReason, setReportReason] = useState('Suspected scam or fraud');
  const [reportDetails, setReportDetails] = useState('');
  const [sendingReport, setSendingReport] = useState(false);
  const [startingChat, setStartingChat] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const persistPendingAuthIntent = (
    action: PendingAdActionType,
    extra?: Record<string, any>
  ) => {
    const adPath = getAdPath(ad);
    try {
      localStorage.setItem('ji_redirect_after_login', adPath);
      localStorage.setItem(
        'ji_pending_ad_action',
        JSON.stringify({
          adId: Number(ad.id),
          action,
          ...(extra || {}),
        })
      );
    } catch {}
    return adPath;
  };

  const redirectToLoginWithAction = (
    action: PendingAdActionType,
    extra?: Record<string, any>
  ) => {
    const adPath = persistPendingAuthIntent(action, extra);
    router.push(`/login?redirect=${encodeURIComponent(adPath)}`);
  };

  const fetchSellerContactWithToken = async (
    token: string,
    fallbackAction: PendingAdActionType = 'contact'
  ): Promise<string | null> => {
    const existing = formatPhoneNG(revealedPhone || ad.seller_phone || '');
    if (existing) {
      setRevealedPhone(existing);
      return existing;
    }

    setLoadingContact(true);
    try {
      const res = await fetch(`${API_URL}/ads/${encodeURIComponent(String(ad.id))}/contact`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        notify('Please sign in again to view seller contact details.');
        redirectToLoginWithAction(fallbackAction);
        return null;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || 'Could not load seller contact right now.');
        return null;
      }
      const phone = formatPhoneNG(data.seller_phone || '');
      if (phone) {
        setRevealedPhone(phone);
        return phone;
      }
      notify('Seller has not provided a phone number yet.');
      return '';
    } catch {
      notify('Network error loading seller contact.');
      return null;
    } finally {
      setLoadingContact(false);
    }
  };

  const handleShowContact = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('ji_token') : null;
    if (!token || !currentUser) {
      redirectToLoginWithAction('contact');
      return;
    }
    const phone = await fetchSellerContactWithToken(token, 'contact');
    if (phone) setShowPhone(true);
  };

  const handleOpenWhatsApp = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('ji_token') : null;
    if (!token || !currentUser) {
      redirectToLoginWithAction('whatsapp');
      return;
    }
    const phone = await fetchSellerContactWithToken(token, 'whatsapp');
    if (!phone) return;
    const msg = `Hello, I saw your ad on ji.africa:\n*${ad.title}* (${formatNaira(ad.price)})\n${adPageUrl}`;
    const url = `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleOpenOfferModal = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('ji_token') : null;
    if (!token || !currentUser) {
      redirectToLoginWithAction('offer');
      return;
    }
    const suggested = Math.round(Number(ad.price || 0) * 0.9);
    if (!offerPrice && suggested > 0) setOfferPrice(String(suggested));
    setShowOfferModal(true);
  };

  const openTrustCheckout = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('ji_token') : null;
    if (!token || !currentUser) {
      redirectToLoginWithAction('trust');
      return;
    }
    setTrustCheckoutStep('details');
    setShowTrustModal(true);
  };

  const startInAppChatWithToken = async (token: string) => {
    setStartingChat(true);
    try {
      const res = await fetch(`${API_URL}/chat/threads/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ad_id: Number(ad.id) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.thread?.id) {
        router.push(`/messages?thread=${data.thread.id}`);
      } else {
        notify(data.error || 'Could not open chat with seller');
      }
    } catch {
      notify('Network error opening chat');
    } finally {
      setStartingChat(false);
    }
  };

  const flattenedAdImages = flattenImageUrls(ad.image)
    .map((item) => resolveImg(item))
    .filter(Boolean);
  let images =
    flattenedAdImages.length > 0
      ? flattenedAdImages
      : ['https://placehold.co/800x600/f8fafc/94a3b8?text=No+Image'];

  const rawImages = images;
  const healthyImages = rawImages.filter((url) => !brokenImages[url]);
  images = healthyImages.length > 0 ? healthyImages : ['https://placehold.co/800x600/f8fafc/94a3b8?text=Photo+Unavailable'];
  const safeImageIndex = currentImageIndex < images.length ? currentImageIndex : 0;

  const markImageBroken = (url: string) => {
    if (!url || url.includes('placehold.co')) return;
    setBrokenImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowRight' && images.length > 1) {
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, images.length]);

  // Trust SSR/ISR payload (already purged on every edit via /api/revalidate) so viral traffic
  // stays 100% on Vercel Edge instead of firing an uncached Render refetch on every view.

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setAdPageUrl(window.location.href);
    }
    if (!ad?.id || typeof window === 'undefined') return;
    const viewKey = `ji_viewed_ad_${ad.id}`;
    if (!sessionStorage.getItem(viewKey)) {
      sessionStorage.setItem(viewKey, '1');
      fetch(`${API_URL}/ads/${ad.id}/view`, { method: 'POST' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.views_count) setViewsCount(Number(data.views_count));
        })
        .catch(() => {});
    }
  }, [ad?.id]);

  useEffect(() => {
    let parsedUser: any = null;
    let token: string | null = null;
    try {
      const storedUser = localStorage.getItem('ji_user');
      token = localStorage.getItem('ji_token');
      if (storedUser) {
        parsedUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
        if (parsedUser.full_name) {
          setCbName(parsedUser.full_name);
          setOfferName(parsedUser.full_name);
          setTrustBuyerName(parsedUser.full_name);
        }
        if (parsedUser.phone) {
          setCbPhone(parsedUser.phone);
          setOfferPhone(parsedUser.phone);
          setTrustBuyerPhone(parsedUser.phone);
        }
      }
    } catch {}

    const syncSaved = () => {
      try {
        const list = JSON.parse(localStorage.getItem('ji_wishlist') || '[]').map(String);
        setIsSaved(list.includes(String(ad.id)));
      } catch {}
    };

    syncSaved();
    window.addEventListener('ji_wishlist_updated', syncSaved);

    const reviewsTimer = setTimeout(() => {
      fetch(`${API_URL}/ads/${ad.id}/reviews`, { signal: AbortSignal.timeout(8000) })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.reviews) {
            setReviews(data.reviews);
          } else {
            const allReviews = JSON.parse(localStorage.getItem('ji_reviews') || '{}');
            setReviews(allReviews[String(ad.id)] || []);
          }
        })
        .catch(() => {
          try {
            const allReviews = JSON.parse(localStorage.getItem('ji_reviews') || '{}');
            setReviews(allReviews[String(ad.id)] || []);
          } catch {}
        });

      const sellerUid = ad.user_id || ad.seller_id;
      if (sellerUid) {
        fetch(`${API_URL}/users/${encodeURIComponent(String(sellerUid))}/metrics`, {
          signal: AbortSignal.timeout(8000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.sellerMetrics) {
              setSellerMetrics(data.sellerMetrics);
            }
          })
          .catch(() => {});
      }
    }, 400);

    // Resume any pending guest action once redirected back after login
    if (token && parsedUser && !resumedActionRef.current) {
      let rawPending: string | null = null;
      try {
        rawPending = localStorage.getItem('ji_pending_ad_action');
      } catch {}

      if (rawPending) {
        let pending: { adId?: number; action?: string; delivery_address?: string } | null = null;
        try {
          const parsedPending = JSON.parse(rawPending);
          if (parsedPending && typeof parsedPending === 'object') {
            pending = parsedPending;
          }
        } catch {
          pending = { action: rawPending };
        }

        const matchesAd =
          !pending?.adId || Number(pending.adId) === Number(ad.id);

        if (pending?.action && matchesAd) {
          resumedActionRef.current = true;
          try {
            localStorage.removeItem('ji_pending_ad_action');
            localStorage.removeItem('ji_redirect_after_login');
          } catch {}

          const adOwnerId = Number(
            ad.user_id || ad.seller_id || ad.user?.id || ad.seller?.id || 0
          );
          const signedInId = Number(parsedUser.id || parsedUser.userId || 0);
          const isSameOwner = signedInId > 0 && adOwnerId > 0 && signedInId === adOwnerId;
          const adUnavailable =
            ad.status === 'Unavailable' ||
            ad.status === 'unavailable' ||
            ad.status === 'Sold';

          if (pending.action === 'chat') {
            if (isSameOwner) {
              notify('You are signed in as the owner of this listing.');
            } else if (!adUnavailable) {
              startInAppChatWithToken(token);
            }
          } else if (pending.action === 'contact') {
            fetchSellerContactWithToken(token, 'contact').then((phone) => {
              if (phone) setShowPhone(true);
            });
          } else if (pending.action === 'whatsapp') {
            fetchSellerContactWithToken(token, 'whatsapp').then((phone) => {
              if (phone) {
                setShowPhone(true);
                notify('Welcome back! Tap WhatsApp to chat with the seller.');
              }
            });
          } else if (pending.action === 'offer') {
            if (isSameOwner) {
              notify('You are signed in as the owner of this listing.');
            } else if (!adUnavailable) {
              const suggested = Math.round(Number(ad.price || 0) * 0.9);
              if (suggested > 0) setOfferPrice(String(suggested));
              setShowOfferModal(true);
            }
          } else if (pending.action === 'save') {
            try {
              const list: string[] = JSON.parse(
                localStorage.getItem('ji_wishlist') || '[]'
              ).map(String);
              const strId = String(ad.id);
              if (!list.includes(strId)) {
                list.push(strId);
                localStorage.setItem('ji_wishlist', JSON.stringify(list));
                setIsSaved(true);
                window.dispatchEvent(new Event('ji_wishlist_updated'));
                fetch(`${API_URL}/users/wishlist/toggle`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ ad_id: Number(ad.id) }),
                }).catch(() => {});
                notify('Added to saved ads!');
              } else {
                setIsSaved(true);
              }
            } catch {}
          } else if (pending.action === 'trust') {
            if (isSameOwner) {
              notify('You are signed in as the owner of this listing.');
            } else if (!adUnavailable && ad.ji_trust_enabled) {
              if (pending.delivery_address) {
                setTrustAddress(String(pending.delivery_address));
              }
              setTrustCheckoutStep('details');
              setShowTrustModal(true);
              notify('Welcome back! Complete your JI Trust checkout.');
            }
          } else if (pending.action === 'review') {
            if (isSameOwner) {
              notify('Self-reviews are disabled on your own listing.');
            } else {
              setTimeout(() => {
                document
                  .getElementById('buyer-reviews')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                reviewTextareaRef.current?.focus();
              }, 250);
              notify('Welcome back! You can now leave your review.');
            }
          }
        }
      }
    }

    return () => {
      clearTimeout(reviewsTimer);
      window.removeEventListener('ji_wishlist_updated', syncSaved);
    };
  }, [ad.id]);

  const handleStartInAppChat = async () => {
    const token = localStorage.getItem('ji_token');
    if (!token || !currentUser) {
      redirectToLoginWithAction('chat');
      return;
    }
    await startInAppChatWithToken(token);
  };

  const handleToggleSave = () => {
    const token = localStorage.getItem('ji_token');
    if (!token || !currentUser) {
      redirectToLoginWithAction('save');
      return;
    }
    try {
      const list: string[] = JSON.parse(localStorage.getItem('ji_wishlist') || '[]').map(String);
      const strId = String(ad.id);
      const idx = list.indexOf(strId);
      if (idx > -1) {
        list.splice(idx, 1);
        notify('Removed from saved ads');
      } else {
        list.push(strId);
        notify('Added to saved ads!');
      }
      localStorage.setItem('ji_wishlist', JSON.stringify(list));
      setIsSaved(idx === -1);
      window.dispatchEvent(new Event('ji_wishlist_updated'));

      fetch(`${API_URL}/users/wishlist/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ad_id: Number(ad.id) }),
      }).catch(() => {});
    } catch {}
  };

  const handleTriggerShare = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? window.location.href
        : getAdUrl(ad);
    const shareTitle = ad?.title || 'Listing on ji.africa';
    const shareText = `${shareTitle} — ₦${Number(ad?.price || 0).toLocaleString('en-NG')} on ji.africa`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 3000);
    } catch {}
    setShowShareModal(true);
  };

  const handleRequestCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cbName.trim() || !cbPhone.trim()) return;
    setSendingCallback(true);

    try {
      const res = await fetch(`${API_URL}/ads/${ad.id}/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyer_name: cbName.trim(),
          buyer_phone: cbPhone.trim(),
          message: cbMessage.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        notify('Callback request sent to seller!');
        setShowCallbackModal(false);
        setCbMessage('');
      } else {
        notify(data.error || 'Could not send callback request');
      }
    } catch {
      notify('Network error sending callback');
    } finally {
      setSendingCallback(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingReport(true);
    try {
      const token = localStorage.getItem('ji_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/ads/${ad.id}/report`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim(),
        }),
      });
      if (res.ok) {
        notify('Report submitted to ji.africa moderators.');
        setShowReportModal(false);
        setReportDetails('');
      } else {
        notify('Could not submit report');
      }
    } catch {
      notify('Network error submitting report');
    } finally {
      setSendingReport(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !comment.trim()) return;
    setSubmittingReview(true);

    try {
      const token = localStorage.getItem('ji_token');
      const res = await fetch(`${API_URL}/ads/${ad.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data?.flagged) {
          setComment('');
          setRating(5);
          notify(data.message || 'Review submitted for moderator approval.');
        } else if (data?.review) {
          setReviews((prev) => [
            data.review,
            ...prev.filter((r) => r.name !== currentUser.full_name),
          ]);
          setComment('');
          setRating(5);
          notify(data.updated ? 'Your previous review was updated!' : 'Review published!');
        }
      } else {
        notify(data?.error || 'You cannot review your own listing.');
      }
    } catch {
      notify('Network error submitting review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericOffer = Number(String(offerPrice).replace(/[^0-9.]/g, ''));
    if (!numericOffer || numericOffer <= 0) {
      notify('Enter a valid offer amount in Naira');
      return;
    }
    if (!offerName.trim() || !offerPhone.trim()) {
      notify('Please enter your name and phone number');
      return;
    }
    setSubmittingOffer(true);
    try {
      const res = await fetch(`${API_URL}/ads/${ad.id}/offers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offered_price: numericOffer,
          buyer_name: offerName.trim(),
          buyer_phone: offerPhone.trim(),
          message: offerNote.trim(),
          buyer_id: currentUser?.id || currentUser?.userId || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || 'Offer sent to seller!');
        setShowOfferModal(false);
        setOfferNote('');
      } else {
        notify(data.error || 'Could not send offer');
      }
    } catch {
      notify('Network error sending offer');
    } finally {
      setSubmittingOffer(false);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const trustRef = params.get('trust_ref') || params.get('reference') || params.get('trxref');
    if (!trustRef || !trustRef.startsWith('JITRUST_')) return;

    const token = localStorage.getItem('ji_token');
    fetch(`${API_URL}/payments/trust/verify/${encodeURIComponent(trustRef)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.status === 'funded' && data?.order) {
          setTrustOrderData({
            reference: data.order.reference,
            amount: Number(data.order.item_amount || ad.price || 0),
            buyer_name: data.order.buyer_name || '',
            buyer_phone: data.order.buyer_phone || '',
            delivery_address: data.order.delivery_address || '',
            demo_mode: false,
          });
          setTrustCheckoutStep('receipt');
          setShowTrustModal(true);
          window.dispatchEvent(new Event('ji_notifications_updated'));
          window.history.replaceState({}, '', window.location.pathname);
        }
      })
      .catch(() => {});
  }, [ad.id, ad.price]);

  const fulfillmentType = String(
    ad.fulfillment_type || ad.attributes?.fulfillment_type || 'local'
  );
  const isDropshipIntl = fulfillmentType === 'dropship_international';
  const isAffiliateDeal = fulfillmentType === 'affiliate_external';
  const affiliateUrl = String(
    ad.external_affiliate_url || ad.attributes?.external_affiliate_url || ''
  ).trim();
  const affiliatePartner = String(
    ad.affiliate_partner || ad.attributes?.affiliate_partner || 'Partner Store'
  );
  const deliveryEtaLabel = String(
    ad.estimated_delivery_label ||
      ad.attributes?.estimated_delivery_label ||
      'Ships from Abroad • Est. 7–14 Working Days'
  );
  const extraBulkyDeliveryFee = isDropshipIntl
    ? Math.max(
        0,
        Math.round(
          Number(ad.extra_delivery_fee_ngn ?? ad.attributes?.extra_delivery_fee_ngn ?? 0)
        )
      )
    : 0;
  const baseStateDeliveryFee = isDropshipIntl
    ? freeDeliveryEnabled
      ? 0
      : Number(stateDeliveryRates[trustDeliveryState] ?? defaultStateDeliveryFee)
    : 0;
  const activeStateDeliveryFee = baseStateDeliveryFee + extraBulkyDeliveryFee;
  const escrowCheckoutTotal = Math.round(Number(ad.price || 0) + activeStateDeliveryFee);

  useEffect(() => {
    if (!isDropshipIntl) return;
    fetch(`${API_URL}/dropship/delivery-rates`, { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.stateDeliveryRates && typeof data.stateDeliveryRates === 'object') {
          setStateDeliveryRates(data.stateDeliveryRates);
        }
        if (Array.isArray(data?.states) && data.states.length > 0) {
          setNigeriaStatesList(data.states);
        }
        if (typeof data?.defaultDeliveryFeeNgn === 'number') {
          setDefaultStateDeliveryFee(data.defaultDeliveryFeeNgn);
        }
        if (typeof data?.freeDeliveryEnabled === 'boolean') {
          setFreeDeliveryEnabled(data.freeDeliveryEnabled);
        }
      })
      .catch(() => {});
  }, [isDropshipIntl, showTrustModal]);

  const handleStartJiTrustCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('ji_token');
    if (!token || !currentUser) {
      notify('Please log in to use JI Trust Escrow Protection');
      redirectToLoginWithAction('trust', {
        delivery_address: trustAddress.trim() || undefined,
      });
      return;
    }
    if (!trustBuyerName.trim() || !trustBuyerPhone.trim()) {
      notify('Please enter your name and phone number');
      return;
    }
    if (isDropshipIntl && !trustDeliveryState) {
      notify('Please select your delivery state in Nigeria.');
      return;
    }
    setStartingTrust(true);
    try {
      const res = await fetch(`${API_URL}/payments/trust/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ad_id: ad.id,
          buyer_name: trustBuyerName.trim(),
          buyer_phone: trustBuyerPhone.trim(),
          delivery_address: trustAddress.trim(),
          ...(isDropshipIntl ? { delivery_state: trustDeliveryState } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.authorization_url && !data.demo_mode && !String(data.authorization_url).includes('demo=1')) {
        window.location.href = data.authorization_url;
        return;
      }
      notify(data.error || 'JI Trust Paystack checkout is currently unavailable. Please try again shortly.');
      setStartingTrust(false);
    } catch {
      notify('Network error initializing JI Trust');
      setStartingTrust(false);
    }
  };

  const formatNaira = (amount: number) => '₦' + Number(amount).toLocaleString('en-NG');
  const formattedPhone = currentUser ? formatPhoneNG(revealedPhone || ad.seller_phone || '') : '';
  const hasSellerContact = Boolean(
    formattedPhone || ad.has_seller_contact || ad.seller_phone || ad.whatsapp_link
  );
  const whatsappMessage = `Hello, I saw your ad on ji.africa:\n*${ad.title}* (${formatNaira(ad.price)})\n${adPageUrl}`;
  const whatsappLink = formattedPhone
    ? `https://wa.me/${formattedPhone.replace('+', '')}?text=${encodeURIComponent(whatsappMessage)}`
    : '#';
  const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(
    `Check out *${ad.title}* for *${formatNaira(ad.price)}* in ${
      ad.shop_address || 'Nigeria'
    } on ji.africa:\n${adPageUrl}`
  )}`;

  const isUnavailable =
    ad.status === 'Unavailable' || ad.status === 'unavailable' || ad.status === 'Sold';

  const isOwner = Boolean(
    currentUser &&
      Number(currentUser.id || currentUser.userId || 0) > 0 &&
      Number(currentUser.id || currentUser.userId) ===
        Number(ad.user_id || ad.seller_id || ad.user?.id || ad.seller?.id || 0)
  );

  const prevImage = () =>
    setCurrentImageIndex((i) => (i - 1 + images.length) % images.length);
  const nextImage = () =>
    setCurrentImageIndex((i) => (i + 1) % images.length);

  const extraLocations: Array<{ region_id?: number; sub_region_id?: number | null; label: string }> = (
    Array.isArray(ad.extra_locations)
      ? ad.extra_locations
      : Array.isArray(ad.attributes?.extra_locations)
      ? ad.attributes.extra_locations
      : []
  ).filter((loc: any) => loc && String(loc.label || '').trim());

  const hasNationwideDelivery = Boolean(
    ad.nationwide_delivery ||
      ad.attributes?.nationwide_delivery ||
      /nationwide/i.test(String(ad.delivery_option || ''))
  );

  const deliverySpecLabel =
    ad.delivery_option || (hasNationwideDelivery ? 'Nationwide Delivery' : '');

  const specItems = [
    { label: 'Condition', value: ad.condition || 'Used' },
    ad.brand ? { label: 'Brand', value: ad.brand } : null,
    ad.attributes?.model ? { label: 'Model', value: ad.attributes.model } : null,
    ad.type ? { label: 'Type', value: ad.type } : null,
    ad.subcategory ? { label: 'Subcategory', value: ad.subcategory } : null,
    ad.sub_subcategory ? { label: 'Category Detail', value: ad.sub_subcategory } : null,
    deliverySpecLabel ? { label: 'Delivery', value: deliverySpecLabel } : null,
    {
      label: 'Pricing',
      value: !isDropshipIntl && ad.is_negotiable ? 'Negotiable (Open to offers)' : 'Fixed price',
    },
  ].filter(Boolean) as { label: string; value: string }[];

  const adPath = getAdPath(ad);
  const flyerHref = `/flyer?ad=${encodeURIComponent(String(ad.slug || ad.id || ''))}`;
  const stashAdForFlyer = () => {
    try {
      sessionStorage.setItem('ji_flyer_preload_ad', JSON.stringify(ad));
    } catch {}
  };

  return (
    <div className="max-w-6xl mx-auto pb-16 md:pb-12">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-brand-orange" />
          <span>{toast}</span>
        </div>
      )}

      {/* Pending Moderation / Rejected Banner (Visible only to Ad Owner or Admin) */}
      {['Flagged', 'Pending', 'Pending Review', 'Rejected'].includes(String(ad.status || '')) && (
        <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-black">
              {ad.status === 'Rejected'
                ? 'Listing Rejected by Moderation — Hidden from Public'
                : 'Listing Pending Admin Approval — Hidden from Public'}
            </p>
            <p className="text-amber-800 mt-0.5">
              {ad.moderation_reason
                ? ad.moderation_reason
                : 'This advert is only visible to you and administrators until approved.'}
            </p>
          </div>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="text-[11px] text-gray-500 font-semibold mb-4 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-brand-orange">
          Home
        </Link>
        {ad.category_name && (
          <>
            <ChevronRight className="w-3 h-3" />
            <Link
              href={getCategoryPath({ id: ad.category_id, name: ad.category_name })}
              className="hover:text-brand-orange"
            >
              {ad.category_name}
            </Link>
          </>
        )}
        {ad.subcategory && (
          <>
            <ChevronRight className="w-3 h-3" />
            <Link
              href={getCategoryPath(
                { id: ad.category_id, name: ad.category_name },
                ad.subcategory
              )}
              className="hover:text-brand-orange"
            >
              {ad.subcategory}
            </Link>
          </>
        )}
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-900 dark:text-gray-100 font-bold truncate max-w-[240px] sm:max-w-md">
          {ad.title}
        </span>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT COLUMN: Gallery -> Title & Specs -> Description -> Buyer Reviews */}
        <div className="flex-1 space-y-5 min-w-0 w-full">
          {/* Image Gallery (touch swipe + tap-to-zoom lightbox) */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
            <div
              className="relative bg-slate-50 dark:bg-zinc-900 aspect-[4/3] flex items-center justify-center group select-none touch-pan-y"
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartXRef.current === null || images.length <= 1) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                const delta = touchStartXRef.current - endX;
                touchStartXRef.current = null;
                if (Math.abs(delta) >= 40) {
                  if (delta > 0) nextImage();
                  else prevImage();
                }
              }}
            >
              <img
                src={images[safeImageIndex]}
                srcSet={buildHeroImgSrcSet(images[safeImageIndex])}
                sizes="(max-width: 1024px) 100vw, 66vw"
                alt={ad.title}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onError={() => markImageBroken(images[safeImageIndex])}
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full object-contain cursor-zoom-in"
              />
              {ad.is_vip && (
                <span className="absolute top-3 left-3 bg-amber-400 text-gray-950 font-black text-[10px] uppercase px-2.5 py-1 rounded shadow">
                  {ad.vip_type || 'TOP'}
                </span>
              )}
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute bottom-3 right-3 bg-black/65 hover:bg-black/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-md transition cursor-pointer"
              >
                Tap to zoom
              </button>
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImage}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 w-9 h-9 rounded-full flex items-center justify-center shadow-md opacity-90 md:opacity-0 md:group-hover:opacity-100 transition cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 w-9 h-9 rounded-full flex items-center justify-center shadow-md opacity-90 md:opacity-0 md:group-hover:opacity-100 transition cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <span className="absolute bottom-3 left-3 bg-black/65 text-white text-[11px] font-bold px-2.5 py-1 rounded-md">
                    {safeImageIndex + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto bg-gray-50 border-t border-gray-100">
                {images.map((img: string, idx: number) => (
                  <img
                    key={img}
                    src={resolveThumbImg(img)}
                    alt={`${ad.title} ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    onError={() => markImageBroken(img)}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-16 h-16 object-cover rounded-lg bg-gray-100 dark:bg-neutral-800 cursor-pointer border-2 transition shrink-0 ${
                      idx === safeImageIndex
                        ? 'border-brand-orange'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Mobile Price & Clean Contact Card (inline — never slides under 2-row Navbar) */}
          <div className="lg:hidden bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 p-3.5 shadow-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <span className="text-xl sm:text-2xl font-black text-brand-orange dark:text-orange-400 tracking-tight whitespace-nowrap">
                  {formatNaira(ad.price)}
                </span>
                <span className="text-[11px] font-semibold text-gray-500 whitespace-nowrap">
                  {!isDropshipIntl && ad.is_negotiable ? 'Negotiable' : 'Fixed price'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                <Link
                  href={flyerHref}
                  onClick={stashAdForFlyer}
                  aria-label="Create Flyer"
                  title="Create WhatsApp Flyer for this item"
                  className="px-2.5 py-2 bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 rounded-lg text-[11px] font-black inline-flex items-center gap-1 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Flyer</span>
                </Link>
                {!isOwner && (
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    aria-label="Save Ad"
                    className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isSaved ? 'fill-brand-orange text-brand-orange' : ''
                      }`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleTriggerShare}
                  aria-label="Share Ad"
                  className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isDropshipIntl && (
              <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700/60 px-3 py-2 text-[11px] text-indigo-950 dark:text-indigo-100 space-y-0.5">
                <p className="font-black flex items-center gap-1.5 text-indigo-800 dark:text-indigo-200">
                  <Globe className="w-3.5 h-3.5 shrink-0" /> {deliveryEtaLabel}
                </p>
                <p className="text-indigo-700/90 dark:text-indigo-200/90 leading-snug">
                  International air cargo &amp; customs included.{' '}
                  {freeDeliveryEnabled && extraBulkyDeliveryFee === 0
                    ? 'Free local delivery nationwide!'
                    : 'Select your Nigerian state at JI Trust checkout for local delivery.'}
                </p>
              </div>
            )}

            {isAffiliateDeal && affiliateUrl && (
              <a
                href={affiliateUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="w-full py-3 px-4 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition"
              >
                <ExternalLink className="w-4 h-4 shrink-0" /> Shop on {affiliatePartner}
              </a>
            )}

            {!isAffiliateDeal && isOwner && (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={`/sell?edit=${ad.id}`}
                  className="min-h-[42px] py-2.5 px-3 rounded-xl text-xs font-black bg-brand-orange hover:bg-orange-700 text-white flex items-center justify-center gap-1.5 shadow-xs transition"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>Edit Listing</span>
                </Link>
                <Link
                  href="/dashboard/seller"
                  className="min-h-[42px] py-2.5 px-3 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 flex items-center justify-center gap-1.5 transition"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  <span>Seller Dashboard</span>
                </Link>
              </div>
            )}

            {!isAffiliateDeal && !isOwner && (
            <div className="grid grid-cols-2 gap-2">
              {showPhone && formattedPhone ? (
                <a
                  href={`tel:${formattedPhone}`}
                  className="min-h-[42px] py-2.5 px-3 rounded-xl text-xs font-bold bg-brand-orange text-white flex items-center justify-center gap-1.5 truncate"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formattedPhone}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={isUnavailable || loadingContact}
                  onClick={handleShowContact}
                  className="min-h-[42px] py-2.5 px-3 rounded-xl text-xs font-bold bg-brand-orange hover:bg-orange-700 text-white flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {loadingContact ? 'Loading...' : 'Show Contact'}
                  </span>
                </button>
              )}

              {isDropshipIntl ? (
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={handleStartInAppChat}
                  className="min-h-[42px] py-2.5 px-3 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 text-gray-800 flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  <span className="truncate">{startingChat ? 'Opening...' : 'Ask JI Global'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isUnavailable}
                  onClick={() => setShowCallbackModal(true)}
                  className="min-h-[42px] py-2.5 px-3 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 text-gray-800 flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  <span className="truncate">Request Call Back</span>
                </button>
              )}
            </div>
            )}

            {!isUnavailable && !isOwner && !isAffiliateDeal && !isDropshipIntl && (
              <div className={`grid ${ad.is_negotiable ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={handleStartInAppChat}
                  className="min-h-[42px] py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  {startingChat ? 'Opening...' : 'Chat / Quote'}
                </button>
                {ad.is_negotiable && (
                  <button
                    type="button"
                    onClick={handleOpenOfferModal}
                    className="min-h-[42px] py-2.5 px-3 bg-orange-50 text-brand-orange border border-orange-200 rounded-xl text-xs font-black"
                  >
                    Make an Offer
                  </button>
                )}
              </div>
            )}
          </div>

          {isUnavailable && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 p-4 rounded-xl">
              <Slash className="w-5 h-5 text-red-600 shrink-0" />
              <div>
                <p className="text-sm font-bold text-red-800">
                  This item is currently marked as {ad.status}
                </p>
                <p className="text-xs text-red-600 mt-0.5">
                  The seller has marked this item as sold or temporarily unavailable.
                </p>
              </div>
            </div>
          )}

          {/* Clean Product Title, Specs & Description Card (Directly Under Gallery) */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-snug">
                {ad.title}
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full shrink-0">
                <Eye className="w-3.5 h-3.5 text-brand-orange" /> {viewsCount} views
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-gray-500 pb-4 border-b border-gray-100">
              <span className="inline-flex items-center gap-1 font-medium text-gray-700">
                <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                <span>{ad.shop_address || 'Nigeria'}</span>
              </span>
              {hasNationwideDelivery && (
                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full font-bold">
                  <Truck className="w-3 h-3 shrink-0" /> Nationwide Delivery
                </span>
              )}
              {ad.brand && (
                <Link
                  href={`/?category=${ad.category_id}&brand=${encodeURIComponent(ad.brand)}`}
                  className="inline-flex items-center gap-1 bg-orange-50 text-brand-orange px-2.5 py-0.5 rounded-full font-bold hover:bg-orange-100 transition"
                >
                  <Tag className="w-3 h-3" /> {ad.brand}
                </Link>
              )}
              {ad.ji_trust_enabled && (
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold">
                  <ShieldCheck className="w-3 h-3" /> JI Trust Protected
                </span>
              )}
            </div>

            {extraLocations.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 py-3 border-b border-gray-100 text-[11px]">
                <span className="inline-flex items-center gap-1 font-bold text-gray-500 mr-0.5">
                  <Building2 className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  Also available in:
                </span>
                {extraLocations.map((loc, idx) => (
                  <Link
                    key={`${loc.label}-${idx}`}
                    href={`/?location=${encodeURIComponent(loc.label)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50/80 hover:bg-orange-100 border border-orange-200/80 text-gray-800 font-bold transition"
                  >
                    <MapPin className="w-2.5 h-2.5 text-brand-orange shrink-0" />
                    {loc.label}
                  </Link>
                ))}
              </div>
            )}

            {/* Single Scannable 2-Column Specification Grid */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-4 py-5 border-b border-gray-100">
              {specItems.map((spec) => (
                <div key={spec.label} className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold ji-spec-value break-words leading-snug">
                    {spec.value}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider font-bold ji-spec-label mt-0.5">
                    {spec.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-5">
              <h3 className="text-sm font-bold text-gray-800 mb-2">Description</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                {cleanDisplayDescription(ad.description)}
              </p>
            </div>

            {ad.youtube_link && (
              <div className="mt-5 pt-4 border-t border-gray-100">
                <a
                  href={
                    ad.youtube_link.startsWith('http')
                      ? ad.youtube_link
                      : `https://${ad.youtube_link}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-bold text-brand-orange hover:underline"
                >
                  <ExternalLink className="w-4 h-4" /> View External Link / Product Video
                </a>
              </div>
            )}
          </div>

          {/* Buyer Reviews Section */}
          <div
            id="buyer-reviews"
            className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs scroll-mt-24"
          >
            <h3 className="text-base font-black text-gray-900 mb-4">
              Buyer Reviews ({reviews.length})
            </h3>

            {isOwner ? (
              <div className="mb-5 pb-4 border-b border-gray-100 bg-gray-50 p-3.5 rounded-xl text-xs text-gray-600">
                <p className="font-bold text-gray-800">Seller Listing View</p>
                <p className="mt-0.5">Self-reviews are disabled on your own adverts.</p>
              </div>
            ) : currentUser ? (
              <form onSubmit={handleSubmitReview} className="mb-6 pb-6 border-b border-gray-100">
                <div className="mb-3">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    Tap a Star to Rate
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = (hoverRating || rating) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          className="p-0.5 transition-transform duration-150 hover:scale-125 active:scale-95 focus:outline-none"
                        >
                          <Star
                            className={`w-6 h-6 transition-all duration-150 ${
                              active ? 'text-amber-400 fill-amber-400' : 'text-gray-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-xs font-bold text-gray-600">{rating}/5</span>
                  </div>
                </div>
                <textarea
                  ref={reviewTextareaRef}
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with this item or seller..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm mb-3 outline-none focus:border-brand-orange transition"
                ></textarea>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-lg text-xs font-bold transition shadow-xs inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {submittingReview && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Review
                </button>
              </form>
            ) : (
              <div className="mb-5 pb-5 border-b border-gray-100">
                <p className="text-xs text-gray-500">
                  Please{' '}
                  <Link
                    href={`/login?redirect=${encodeURIComponent(adPath)}`}
                    onClick={() => persistPendingAuthIntent('review')}
                    className="text-brand-orange font-bold hover:underline"
                  >
                    log in
                  </Link>{' '}
                  to leave a review for this ad.
                </p>
              </div>
            )}

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-xs text-gray-500">No reviews yet. Be the first!</p>
              ) : (
                reviews.map((r, i) => (
                  <div key={r.id || i} className="flex gap-3">
                    <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center font-bold text-xs text-gray-600 shrink-0 overflow-hidden">
                      {r.avatar ? (
                        <img
                          src={resolveImg(r.avatar)}
                          alt={r.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        r.name?.[0] || 'U'
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-gray-900">{r.name}</span>
                        <span className="text-[11px] text-gray-400">{r.date}</span>
                      </div>
                      <div className="flex items-center gap-0.5 my-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= Number(r.rating || 5)
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">{r.comment}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Clean Jiji-Style Modular Cards */}
        <div className="w-full lg:w-[350px] space-y-3.5 shrink-0 lg:sticky lg:top-20">
          {/* CARD 1: Price + Request Call Back (Desktop) */}
          <div className="hidden lg:block bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3.5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-3xl font-black text-gray-900 tracking-tight">
                  {formatNaira(ad.price)}
                </h2>
                {ad.stock_quantity !== null &&
                  ad.stock_quantity !== undefined &&
                  Number(ad.stock_quantity) > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {ad.stock_quantity} left
                    </span>
                  )}
              </div>
              <p className="text-xs font-medium text-gray-500 mt-0.5">
                {isDropshipIntl
                  ? freeDeliveryEnabled && extraBulkyDeliveryFee === 0
                    ? 'Fixed JI Global price • Free nationwide delivery'
                    : 'Fixed JI Global price • + state delivery at checkout'
                  : isAffiliateDeal
                  ? `Official ${affiliatePartner} partner price`
                  : ad.is_negotiable
                  ? 'Negotiable'
                  : 'Fixed price'}
              </p>
            </div>

            {isDropshipIntl && (
              <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700/60 p-3 text-[11px] text-indigo-950 dark:text-indigo-100 space-y-1">
                <p className="font-black text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 shrink-0" /> {deliveryEtaLabel}
                </p>
                <p className="text-indigo-700/90 dark:text-indigo-200/90 leading-relaxed">
                  Includes international air cargo &amp; Lagos customs clearing. Choose your state at JI Trust checkout for local delivery.
                </p>
              </div>
            )}

            {isAffiliateDeal && affiliateUrl ? (
              <a
                href={affiliateUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="w-full py-3 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-xs transition"
              >
                <ExternalLink className="w-4 h-4" /> Shop on {affiliatePartner}
              </a>
            ) : isDropshipIntl ? (
              <button
                type="button"
                disabled={isUnavailable}
                onClick={openTrustCheckout}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" /> Order Safely with JI Trust
              </button>
            ) : isOwner ? (
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Your Listing · Owner Quick Actions
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/sell?edit=${ad.id}`}
                    className="py-2.5 px-3 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" /> Edit Listing
                  </Link>
                  <Link
                    href="/dashboard/seller"
                    className="py-2.5 px-3 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-brand-orange shrink-0" /> Dashboard
                  </Link>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isUnavailable}
                onClick={() => setShowCallbackModal(true)}
                className="w-full py-2.5 rounded-xl border border-brand-orange/40 bg-orange-50/50 hover:bg-orange-50 text-brand-orange text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
              >
                Request call back
              </button>
            )}
          </div>

          {/* CARD 2: Seller Profile + Live Presence, Chat Response Time & Direct Contact */}
          {(() => {
            const sellerLastActive =
              sellerMetrics?.lastActiveAt || ad.seller_last_active_at || null;
            const presence = formatSellerPresence(sellerLastActive);
            const isSellerOnline = Boolean(sellerMetrics?.isOnline || presence.isOnline);
            const presenceLabel = isSellerOnline ? 'Online now' : presence.label;
            const replyLabel =
              sellerMetrics?.responseTimeLabel ||
              formatAvgResponseTime(sellerMetrics?.avgResponseMinutes) ||
              null;

            return (
              <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3.5">
                <Link
                  href={`/shop/${encodeURIComponent(
                    String(ad.seller_username || ad.user_id || ad.seller_id || '')
                  )}`}
                  className="flex items-center gap-3.5 group"
                >
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center font-black text-lg overflow-hidden border border-gray-200">
                      {ad.seller_image ? (
                        <img
                          src={resolveImg(ad.seller_image)}
                          alt={ad.seller_name || 'Seller'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        ad.seller_name?.[0] || 'U'
                      )}
                    </div>
                    <span
                      title={presenceLabel}
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        isSellerOnline ? 'bg-emerald-500' : 'bg-gray-300'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 text-sm truncate flex items-center gap-1.5 group-hover:text-brand-orange transition">
                      {ad.seller_shop_name || ad.seller_name}
                      {ad.seller_verified && (
                        <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />
                      )}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span
                        suppressHydrationWarning
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
                          isSellerOnline
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSellerOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
                          }`}
                        />
                        {presenceLabel}
                      </span>
                      {ad.ji_trust_enabled && (
                        <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          <ShieldCheck className="w-2.5 h-2.5" /> JI Trust
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 mt-1">
                      <span className="text-[11px] text-gray-500 dark:text-neutral-400 break-words">
                        {ad.shop_address || 'Nigeria'}
                      </span>
                      <span className="text-[11px] font-semibold text-brand-orange shrink-0">
                        View shop &rarr;
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Seller Response Speed & Engagement Trust Strip */}
                <div className="rounded-xl bg-gray-50 dark:bg-neutral-800/75 border border-gray-100 dark:border-neutral-700/80 p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700 dark:text-neutral-200">
                      <Clock className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                      {replyLabel ? replyLabel : 'Responds via in-app chat'}
                    </span>
                    {sellerMetrics?.responseRatePct !== null &&
                      sellerMetrics?.responseRatePct !== undefined &&
                      Number(sellerMetrics.responseRatePct) > 0 && (
                        <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 px-1.5 py-0.5 rounded shrink-0">
                          {sellerMetrics.responseRatePct}% reply rate
                        </span>
                      )}
                  </div>
                  {sellerMetrics && (() => {
                    const hasThirdMetric =
                      Number(sellerMetrics.completedTrustOrders || 0) > 0 ||
                      Number(sellerMetrics.totalSaves || 0) > 0;
                    return (
                      <div
                        className={`grid ${
                          hasThirdMetric ? 'grid-cols-3' : 'grid-cols-2'
                        } gap-1.5 pt-1.5 border-t border-gray-200/70 dark:border-neutral-700/80 text-center`}
                      >
                        <div className="bg-white dark:bg-neutral-900 rounded-lg py-1.5 px-1.5 border border-gray-100 dark:border-neutral-700/80">
                          <p className="text-xs font-black text-gray-900 dark:text-neutral-100">
                            {sellerMetrics.activeListings ?? 1}
                          </p>
                          <p className="text-[9px] font-semibold text-gray-500 dark:text-neutral-400 uppercase tracking-wide">
                            Active Ads
                          </p>
                        </div>
                        <div className="bg-white dark:bg-neutral-900 rounded-lg py-1.5 px-1.5 border border-gray-100 dark:border-neutral-700/80">
                          <p className="text-xs font-black text-gray-900 dark:text-neutral-100">
                            {(sellerMetrics.totalViews ?? viewsCount).toLocaleString()}
                          </p>
                          <p className="text-[9px] font-semibold text-gray-500 dark:text-neutral-400 uppercase tracking-wide">
                            Shop Views
                          </p>
                        </div>
                        {hasThirdMetric && (
                          <div className="bg-white dark:bg-neutral-900 rounded-lg py-1.5 px-1.5 border border-gray-100 dark:border-neutral-700/80">
                            <p className="text-xs font-black text-gray-900 dark:text-neutral-100">
                              {sellerMetrics.completedTrustOrders && sellerMetrics.completedTrustOrders > 0
                                ? sellerMetrics.completedTrustOrders
                                : sellerMetrics.totalSaves ?? 0}
                            </p>
                            <p className="text-[9px] font-semibold text-gray-500 dark:text-neutral-400 uppercase tracking-wide">
                              {sellerMetrics.completedTrustOrders && sellerMetrics.completedTrustOrders > 0
                                ? 'Trust Deals'
                                : 'Buyer Saves'}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="hidden lg:block space-y-2.5 pt-0.5">
                  {showPhone && formattedPhone ? (
                    <a
                      href={`tel:${formattedPhone}`}
                      className="w-full py-3 rounded-xl bg-brand-orange text-white font-black text-sm flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Phone className="w-4 h-4" /> {formattedPhone}
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={isUnavailable || loadingContact}
                      onClick={handleShowContact}
                      className="w-full py-3 rounded-xl bg-brand-orange hover:bg-orange-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xs transition disabled:opacity-50"
                    >
                      <PhoneCall className="w-4 h-4" /> {loadingContact ? 'Loading Contact...' : 'Show Contact'}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isUnavailable || loadingContact}
                    onClick={handleOpenWhatsApp}
                    className="w-full py-2.5 rounded-xl border border-[#25D366] dark:border-emerald-500/70 text-[#128C7E] dark:text-emerald-400 hover:bg-[#25D366]/10 dark:hover:bg-emerald-500/15 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
                  </button>

                  {!isUnavailable && !isOwner && (
                    <button
                      type="button"
                      disabled={startingChat}
                      onClick={handleStartInAppChat}
                      className="w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center justify-center gap-2 transition"
                    >
                      <MessageCircle className="w-4 h-4 text-brand-orange" />
                      {startingChat ? 'Opening Chat...' : 'Start Chat / Custom Quote'}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* CARD 3: JI Trust Escrow & Make an Offer (Desktop — hidden on JI Global since Card 1 already hosts primary Order Safely button) */}
          {!isUnavailable && !isAffiliateDeal && !isDropshipIntl && (ad.ji_trust_enabled || (!isOwner && ad.is_negotiable)) && (
            <div className="hidden lg:block bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-2.5">
              {ad.ji_trust_enabled && (
                <div className="space-y-1.5">
                  {isOwner ? (
                    <div className="w-full py-2.5 px-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" /> JI Trust Escrow Active
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={openTrustCheckout}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs transition flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4" /> Buy Safely with JI Trust
                    </button>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-gray-500 px-1">
                    <span>100% Buyer Protection</span>
                    <button
                      type="button"
                      onClick={() => setShowTrustInfoModal(true)}
                      className="font-bold text-emerald-700 hover:underline"
                    >
                      How it works
                    </button>
                  </div>
                </div>
              )}

              {!isOwner && !isDropshipIntl && ad.is_negotiable && (
                <button
                  type="button"
                  onClick={handleOpenOfferModal}
                  className="w-full py-2.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 rounded-xl text-xs font-bold transition"
                >
                  Make an Offer
                </button>
              )}
            </div>
          )}

          {/* CARD 4: Create Flyer + Compact Share Strip + Governance Bar */}
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs space-y-2.5">
            <Link
              href={flyerHref}
              onClick={stashAdForFlyer}
              className="w-full py-2.5 px-3 bg-orange-50 hover:bg-orange-100 border border-orange-200 text-brand-orange rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Create Flyer for This Item</span>
            </Link>

            <div className={`grid ${isOwner ? 'grid-cols-2' : 'grid-cols-3'} gap-2`}>
              {!isOwner && (
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className="min-h-[40px] py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      isSaved ? 'fill-brand-orange text-brand-orange' : ''
                    }`}
                  />{' '}
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              )}
              <a
                href={whatsappShareLink}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-[#128C7E] dark:text-emerald-400 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Forward
              </a>
              <button
                type="button"
                onClick={handleTriggerShare}
                className="min-h-[40px] py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>

            {!isOwner && (
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setReportReason('Item is Out of Stock / Unavailable');
                    setShowReportModal(true);
                  }}
                  className="min-h-[40px] py-2 px-2 bg-white hover:bg-amber-50 text-amber-800 border border-gray-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition"
                >
                  <Flag className="w-3 h-3 text-amber-600 shrink-0" /> Out of Stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportReason('Suspected scam or fraud');
                    setShowReportModal(true);
                  }}
                  className="min-h-[40px] py-2 px-2 bg-white hover:bg-red-50 text-red-600 border border-gray-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition"
                >
                  <Flag className="w-3 h-3 shrink-0" /> Report Abuse
                </button>
              </div>
            )}
          </div>

          {/* CARD 5: Context-Aware Safety Tips (Cross-Border Escrow for JI Global, CMS Tips for Local Ads) */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
              {isDropshipIntl ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
              )}{' '}
              {isDropshipIntl
                ? 'JI Global Buyer Protection'
                : cms.modals.safetyTitle || 'Safety tips'}
            </h3>
            <ul className="text-[11px] text-gray-600 space-y-1.5 list-disc pl-4 marker:text-gray-400">
              {(isDropshipIntl
                ? [
                    {
                      title: '100% JI Trust Escrow:',
                      body: 'Your payment stays protected by ji.africa — never transfer cash outside checkout.',
                    },
                    {
                      title: 'Tracked Air Cargo & Customs:',
                      body: 'International air freight & Lagos clearing are included, with email alerts at every milestone.',
                    },
                    {
                      title: '48-Hour Delivery Inspection:',
                      body: 'Your inspection window only starts AFTER the item is delivered to your address in Nigeria.',
                    },
                  ]
                : cms.modals.safetyTips && cms.modals.safetyTips.length > 0
                ? cms.modals.safetyTips
                : [
                    { title: 'Inspect before paying:', body: 'Avoid sending money upfront before inspecting your item.' },
                    { title: 'Meet in a public place:', body: 'Meet the seller at a safe, open public location.' },
                    { title: 'Use JI Trust Escrow:', body: 'Buy safely from verified sellers with 72-hour protection.' },
                  ]
              ).map((tip, idx) => (
                <li key={idx} className="leading-relaxed">
                  {tip.title && <strong className="text-gray-800">{tip.title} </strong>}
                  <span>{tip.body}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* CARD 6: Post Ad Like This (Clean Jiji Bottom Placement) */}
          <Link
            href="/sell"
            className="w-full py-3 bg-white hover:bg-orange-50 border border-brand-orange/40 text-brand-orange rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition"
          >
            <PlusCircle className="w-4 h-4" /> Post Ad Like This
          </Link>
        </div>
      </div>

      {/* Similar Items You Might Like */}
      {similarAds.length > 0 && (
        <div className="mt-12 pt-10 border-t border-gray-200">
          <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-orange" /> Similar items you might like
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {similarAds.map((item) => (
              <ProductCard key={item.id} ad={item} />
            ))}
          </div>
        </div>
      )}

      {/* REQUEST CALLBACK MODAL */}
      {showCallbackModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
            <div className="p-4 bg-gray-900 text-white flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-brand-orange" /> Request a Callback
              </h3>
              <button
                type="button"
                onClick={() => setShowCallbackModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRequestCallback} className="p-5 space-y-3.5">
              <p className="text-xs text-gray-500">
                Leave your phone number and the seller of{' '}
                <span className="font-bold text-gray-800">{ad.title}</span> will call you back shortly.
              </p>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={cbName}
                  onChange={(e) => setCbName(e.target.value)}
                  placeholder="e.g. Chinedu Okafor"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Your Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={cbPhone}
                  onChange={(e) => setCbPhone(e.target.value)}
                  placeholder="e.g. 08012345678"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={cbMessage}
                  onChange={(e) => setCbMessage(e.target.value)}
                  placeholder="e.g. Is the price still negotiable?"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
                />
              </div>
              <button
                type="submit"
                disabled={sendingCallback}
                className="w-full py-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {sendingCallback && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Callback Request
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SHARE ADVERT MODAL */}
      {showShareModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
            <div className="p-4 bg-gray-900 text-white flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2">
                <Share2 className="w-4 h-4 text-brand-orange" /> Share This Advert
              </h3>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-600 line-clamp-2 font-medium">
                {ad.title} —{' '}
                <span className="font-black text-brand-orange">
                  ₦{Number(ad.price || 0).toLocaleString('en-NG')}
                </span>
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${ad.title} (₦${Number(ad.price || 0).toLocaleString('en-NG')}) - ${getAdUrl(ad)}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] dark:text-emerald-400 text-xs font-black text-center transition"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${ad.title} (₦${Number(ad.price || 0).toLocaleString('en-NG')}) on @jiafrica`)}&url=${encodeURIComponent(`${getAdUrl(ad)}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-black text-center transition"
                >
                  Post on X
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${getAdUrl(ad)}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-blue-700 text-xs font-black text-center transition"
                >
                  Facebook
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(`${getAdUrl(ad)}`)}&text=${encodeURIComponent(`${ad.title} (₦${Number(ad.price || 0).toLocaleString('en-NG')})`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 text-xs font-black text-center transition"
                >
                  Telegram
                </a>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  readOnly
                  value={`${getAdUrl(ad)}`}
                  className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-700 outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard?.writeText(`${getAdUrl(ad)}`);
                      setCopiedShareLink(true);
                      setTimeout(() => setCopiedShareLink(false), 3000);
                    } catch {}
                  }}
                  className="px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black shrink-0 transition"
                >
                  {copiedShareLink ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REPORT AD MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
            <div className="p-4 bg-red-600 text-white flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2">
                <Flag className="w-4 h-4" /> Report Advert
              </h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-red-100 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} className="p-5 space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Reason *
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-red-500"
                >
                  <option value="Suspected scam or fraud">Suspected scam or fraud</option>
                  <option value="Item is Out of Stock / Unavailable">Item is Out of Stock / Unavailable</option>
                  <option value="Prohibited or illegal item">Prohibited or illegal item</option>
                  <option value="Item already sold / fake listing">Item already sold / fake listing</option>
                  <option value="Wrong category or misleading price">Wrong category or misleading price</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Additional Details
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide any details to help our moderation team..."
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-red-500"
                />
              </div>
              <button
                type="submit"
                disabled={sendingReport}
                className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {sendingReport && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Report to Moderators
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MAKE AN OFFER MODAL */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
            <div className="p-4 bg-gray-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-black text-sm">Make an Offer</h3>
                <p className="text-[11px] text-gray-300 truncate max-w-xs">{ad.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="text-gray-400 hover:text-white text-xs font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitOffer} className="p-5 space-y-4">
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600">Seller Asking Price</span>
                <span className="text-sm font-black text-gray-900">
                  ₦{Number(ad.price || 0).toLocaleString('en-NG')}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-gray-600 mb-1.5">
                  Your Offer Amount (₦)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm font-black text-brand-orange outline-none focus:border-brand-orange"
                  placeholder="e.g. 195000"
                />
                {Number(ad.price || 0) > 0 && (
                  <div className="flex gap-2 mt-2">
                    {[0.95, 0.9, 0.85].map((pct) => {
                      const val = Math.round(Number(ad.price) * pct);
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setOfferPrice(String(val))}
                          className="px-2.5 py-1 bg-gray-100 hover:bg-orange-100 hover:text-brand-orange rounded-lg text-[11px] font-bold text-gray-700 transition"
                        >
                          -{Math.round((1 - pct) * 100)}% (₦{val.toLocaleString('en-NG')})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={offerName}
                    onChange={(e) => setOfferName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    value={offerPhone}
                    onChange={(e) => setOfferPhone(e.target.value)}
                    placeholder="08012345678"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Note to Seller (Optional)</label>
                <input
                  type="text"
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder="e.g. Ready to inspect and pay today in Abuja"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <button
                type="submit"
                disabled={submittingOffer}
                className="w-full py-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black shadow-md disabled:opacity-60"
              >
                {submittingOffer ? 'Sending Offer...' : 'Send Offer to Seller'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* JI TRUST ESCROW CHECKOUT MODAL */}
      {showTrustModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          {trustCheckoutStep === 'details' && (
            <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-gray-200 text-gray-900">
              <div className="p-4 bg-emerald-900 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-black text-sm">🛡️ JI Trust Escrow Protection</h3>
                  <p className="text-[11px] text-emerald-200 truncate max-w-xs">{ad.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTrustModal(false)}
                  className="text-emerald-200 hover:text-white text-xs font-bold px-2 py-1"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleStartJiTrustCheckout} className="p-5 space-y-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-1.5 text-xs text-emerald-950">
                  {isDropshipIntl ? (
                    <>
                      <div className="flex justify-between text-xs font-semibold text-emerald-900">
                        <span>Item Price (Intl Air &amp; Clearing Included)</span>
                        <span>₦{Number(ad.price || 0).toLocaleString('en-NG')}</span>
                      </div>
                      <div className="flex justify-between text-xs font-semibold text-emerald-900">
                        <span>Local Delivery ({trustDeliveryState})</span>
                        {baseStateDeliveryFee === 0 ? (
                          <span className="font-black text-emerald-700">FREE</span>
                        ) : (
                          <span>₦{baseStateDeliveryFee.toLocaleString('en-NG')}</span>
                        )}
                      </div>
                      {extraBulkyDeliveryFee > 0 && (
                        <div className="flex justify-between text-xs font-semibold text-amber-900">
                          <span>Heavy / Bulky Item Surcharge</span>
                          <span>₦{extraBulkyDeliveryFee.toLocaleString('en-NG')}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-black text-sm pt-1.5 border-t border-emerald-200">
                        <span>Total Escrow Payable</span>
                        <span className="text-emerald-700">₦{escrowCheckoutTotal.toLocaleString('en-NG')}</span>
                      </div>
                      <p className="text-[11px] text-emerald-800 leading-relaxed pt-1">
                        1. Funds stay locked safely by <strong>ji.africa</strong>.<br />
                        2. <strong>JI Global</strong> ships by consolidated air cargo ({deliveryEtaLabel}) with live tracking alerts.<br />
                        3. Your <strong>48-hour inspection</strong> window only starts AFTER delivery in Nigeria.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between font-black text-sm">
                        <span>Escrow Amount</span>
                        <span className="text-emerald-700">₦{Number(ad.price || 0).toLocaleString('en-NG')}</span>
                      </div>
                      <p className="text-[11px] text-emerald-800 leading-relaxed">
                        1. Your money is held safely by <strong>ji.africa</strong>—not sent to the seller yet.<br />
                        2. Seller ships/delivers upon escrow confirmation.<br />
                        3. You have <strong>72 hours</strong> after dispatch to inspect &amp; confirm receipt before payout.
                      </p>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Your Full Name</label>
                    <input
                      type="text"
                      required
                      value={trustBuyerName}
                      onChange={(e) => setTrustBuyerName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      required
                      value={trustBuyerPhone}
                      onChange={(e) => setTrustBuyerPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                {isDropshipIntl && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Delivery State in Nigeria *
                    </label>
                    <select
                      required
                      value={trustDeliveryState}
                      onChange={(e) => setTrustDeliveryState(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold bg-white outline-none focus:border-emerald-600"
                    >
                      {nigeriaStatesList.map((st) => {
                        const stBase = freeDeliveryEnabled
                          ? 0
                          : Number(stateDeliveryRates[st] ?? defaultStateDeliveryFee);
                        const stTotal = stBase + extraBulkyDeliveryFee;
                        const feeLabel =
                          stTotal === 0
                            ? 'FREE delivery'
                            : extraBulkyDeliveryFee > 0 && stBase > 0
                            ? `₦${stTotal.toLocaleString('en-NG')} delivery (₦${stBase.toLocaleString('en-NG')} + ₦${extraBulkyDeliveryFee.toLocaleString('en-NG')} bulky)`
                            : extraBulkyDeliveryFee > 0
                            ? `₦${stTotal.toLocaleString('en-NG')} bulky delivery`
                            : `₦${stTotal.toLocaleString('en-NG')} delivery`;
                        return (
                          <option key={st} value={st}>
                            {st} — {feeLabel}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    {isDropshipIntl ? 'Street Address & City' : 'Delivery Address / Meetup Location'}
                  </label>
                  <input
                    type="text"
                    required
                    value={trustAddress}
                    onChange={(e) => setTrustAddress(e.target.value)}
                    placeholder={isDropshipIntl ? 'e.g. 14 Admiralty Way, Lekki Phase 1' : 'e.g. Wuse 2, Abuja or Park Waybill'}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={startingTrust}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md disabled:opacity-60"
                >
                  {startingTrust
                    ? 'Opening Paystack Checkout...'
                    : isDropshipIntl
                    ? `Pay ₦${escrowCheckoutTotal.toLocaleString('en-NG')} via JI Trust Escrow`
                    : 'Proceed to Paystack Escrow'}
                </button>
              </form>
            </div>
          )}

          {trustCheckoutStep === 'receipt' && trustOrderData && (
            <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-emerald-200 text-gray-900">
              <div className="p-5 bg-emerald-700 text-white text-center space-y-1.5">
                <div className="w-12 h-12 rounded-full bg-white/20 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>
                <h3 className="font-black text-base">JI Trust Payment Confirmed!</h3>
                <p className="text-xs text-emerald-100">
                  Your funds are safely locked in escrow &amp; the seller has been notified.
                </p>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Escrow Reference</span>
                    <span className="font-mono font-bold text-gray-900">{trustOrderData.reference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Item</span>
                    <span className="font-bold text-gray-900 truncate max-w-[200px]">{ad.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Amount Secured</span>
                    <span className="font-black text-emerald-700">
                      ₦{Number(trustOrderData.amount).toLocaleString('en-NG')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Delivery Location</span>
                    <span className="font-semibold text-gray-800 truncate max-w-[190px]">
                      {trustOrderData.delivery_address || 'Abuja / Agreed Meetup'}
                    </span>
                  </div>
                </div>

                {formattedPhone && (
                  <a
                    href={`https://wa.me/${formattedPhone.replace('+', '')}?text=${encodeURIComponent(
                      `Hello ${ad.seller_shop_name || ad.seller_name || 'Seller'}, I just funded *JI Trust Escrow* on *ji.africa* for your advert:\n\n*Item:* ${ad.title}\n*Amount Secured:* ₦${Number(trustOrderData.amount).toLocaleString('en-NG')}\n*Escrow Ref:* ${trustOrderData.reference}\n*Buyer:* ${trustOrderData.buyer_name} (${trustOrderData.buyer_phone})\n*Delivery:* ${trustOrderData.delivery_address}\n*Listing:* ${adPageUrl}\n\nPlease proceed to dispatch/deliver and mark it dispatched in your ji.africa Seller Dashboard.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" /> Share Payment Details on WhatsApp
                  </a>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTrustModal(false);
                      router.push('/dashboard/seller?tab=trust');
                    }}
                    className="flex-1 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition"
                  >
                    Go to Escrow Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTrustModal(false)}
                    className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WHAT IS JI TRUST INFO MODAL */}
      {showTrustInfoModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-emerald-200 text-gray-900">
            <div className="p-4 bg-emerald-900 text-white flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-300" /> What is JI Trust Escrow?
              </h3>
              <button
                type="button"
                onClick={() => setShowTrustInfoModal(false)}
                className="text-emerald-200 hover:text-white text-xs font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-gray-700 leading-relaxed">
              <p>
                <strong>JI Trust</strong> is <strong>ji.africa&apos;s</strong> official buyer &amp; seller escrow protection service. Because this seller accepts JI Trust, you do not have to risk sending money directly before receiving your item.
              </p>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3.5 space-y-2">
                <p><strong>Step 1 — Secure Payment:</strong> You fund JI Trust via Paystack. Your money is locked safely in escrow.</p>
                <p><strong>Step 2 — Seller Dispatches:</strong> The seller ships or delivers your item and updates tracking.</p>
                <p><strong>Step 3 — 72-Hour Inspection:</strong> Inspect your item upon arrival. Click <em>Confirm Receipt</em> to release payout to the seller, or open a dispute within 72 hours if there is any issue.</p>
              </div>
              <div className="flex items-center gap-2 pt-2">
                {!isOwner && !isUnavailable && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTrustInfoModal(false);
                      openTrustCheckout();
                    }}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs"
                  >
                    Buy Safely with JI Trust
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowTrustInfoModal(false)}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* FULLSCREEN PHOTO LIGHTBOX */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null || images.length <= 1) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
            const delta = touchStartXRef.current - endX;
            touchStartXRef.current = null;
            if (Math.abs(delta) >= 40) {
              if (delta > 0) nextImage();
              else prevImage();
            }
          }}
        >
          <div className="absolute top-4 inset-x-4 flex items-center justify-between text-white">
            <span className="text-xs font-bold bg-white/15 px-3 py-1 rounded-full">
              {safeImageIndex + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close fullscreen photo"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <img
            src={images[safeImageIndex]}
            alt={ad.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-[94vw] object-contain rounded-lg"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                aria-label="Previous fullscreen photo"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                aria-label="Next fullscreen photo"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      )}

      {/* MOBILE STICKY BOTTOM BUYER CTA BAR (Boosts mobile conversion without scrolling) */}
      {!isOwner && !isUnavailable && !['Flagged', 'Pending', 'Pending Review', 'Rejected'].includes(String(ad.status || '')) && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-t border-gray-200 dark:border-neutral-800 px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
          <div className="max-w-lg mx-auto flex items-center gap-2">
            <div className="min-w-0 pr-1">
              <p className="text-[10px] font-bold uppercase text-gray-500 leading-none">Price</p>
              <p className="text-sm font-black text-brand-orange truncate leading-tight mt-0.5">
                {formatNaira(ad.price)}
              </p>
            </div>
            {isAffiliateDeal && affiliateUrl ? (
              <a
                href={affiliateUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex-1 min-h-[42px] py-2.5 px-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span className="truncate">Shop on {affiliatePartner}</span>
              </a>
            ) : ad.ji_trust_enabled ? (
              <button
                type="button"
                onClick={openTrustCheckout}
                className="flex-1 min-h-[42px] py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{isDropshipIntl ? 'Order Safe' : 'JI Trust'}</span>
              </button>
            ) : (
              hasSellerContact && (
                currentUser && formattedPhone ? (
                  <a
                    href={`tel:${formattedPhone}`}
                    className="flex-1 min-h-[42px] py-2.5 px-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>Call</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={loadingContact}
                    onClick={handleShowContact}
                    className="flex-1 min-h-[42px] py-2.5 px-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap disabled:opacity-50"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>Call</span>
                  </button>
                )
              )
            )}
            {!isAffiliateDeal && hasSellerContact && (
              <button
                type="button"
                disabled={loadingContact}
                onClick={handleOpenWhatsApp}
                className="flex-1 min-h-[42px] py-2.5 px-3 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap disabled:opacity-50"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}