"use client";

import { useEffect, useState, useCallback, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Ban,
  Check,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  Flag,
  ImagePlus,
  Loader2,
  MessageSquare,
  MoreVertical,
  Package,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { getAdPath } from "../lib/adUrl";
import { extractResolvedImageUrls } from "../lib/imageUrls";

const API_URL = "https://ji-africa-backend.onrender.com/api";
const API_BASE = "https://ji-africa-backend.onrender.com";

type InboxFilter = "all" | "buying" | "selling" | "unread";

interface ChatUser {
  id?: number;
  userId?: number;
  full_name?: string;
  phone?: string;
}

interface ChatThread {
  id: number;
  ad_id: number;
  ad_slug?: string;
  ad_title?: string;
  ad_price?: number;
  ad_image?: string;
  ad_status?: string;
  ad_brand?: string;
  ad_condition?: string;
  ji_trust_enabled?: boolean;
  buyer_id: number;
  buyer_name?: string;
  buyer_phone?: string;
  seller_id: number;
  seller_name?: string;
  seller_shop_name?: string;
  seller_phone?: string;
  seller_verified?: boolean;
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
}

interface ChatMessage {
  id: number | string;
  thread_id: number;
  sender_id: number;
  message_type?: string;
  body: string;
  attachment_url?: string | null;
  quote_id?: number | null;
  is_read?: boolean;
  created_at: string;
  _optimistic?: boolean;
  _failed?: boolean;
}

interface ChatQuote {
  id: number;
  thread_id: number;
  ad_id: number;
  unit_price: number;
  quantity: number;
  total_amount: number;
  specifications?: string;
  description?: string;
  status: string;
  escrow_reference?: string | null;
}

const BUYER_QUICK_REPLIES = [
  "Is this still available?",
  "What is your best price?",
  "Can we use JI Trust Escrow?",
  "Where is pickup / delivery?",
];

const SELLER_QUICK_REPLIES = [
  "Yes, it is still available!",
  "Delivery available nationwide.",
  "Inspection welcome — let's arrange.",
];

const REPORT_REASONS = [
  "Asked for advance bank transfer / scam risk",
  "Abusive or inappropriate language",
  "Fake / counterfeit item",
  "Spam or off-platform phishing link",
  "Other safety concern",
];

function getThumb(imgField: unknown): string {
  const urls = extractResolvedImageUrls(imgField, API_BASE);
  if (urls.length > 0) return urls[0];
  return "https://placehold.co/120x120/fff7ed/c2410c?text=ji";
}

function formatDayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatShortTime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const SCAM_TRANSFER_PATTERN =
  /\b(account\s*number|acct\s*no|transfer\s*(first|before|now|deposit)|opay|palmpay|kuda|moniepoint|gtb|zenith|first\s*bank|pay\s*half|waybill\s*fee)\b/i;

function MessagesWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialThreadId = searchParams.get("thread");

  const [user, setUser] = useState<ChatUser | null>(null);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [threadFilter, setThreadFilter] = useState("");
  const [inboxTab, setInboxTab] = useState<InboxFilter>("all");
  const [activeThreadId, setActiveThreadId] = useState<number | null>(
    initialThreadId ? Number(initialThreadId) : null
  );
  const [activeThread, setActiveThread] = useState<ChatThread | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [quotes, setQuotes] = useState<ChatQuote[]>([]);
  const [partnerLastReadId, setPartnerLastReadId] = useState(0);
  const [blockedByMe, setBlockedByMe] = useState(false);
  const [blockedByOther, setBlockedByOther] = useState(false);

  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [msgInput, setMsgInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [showSafetyStrip, setShowSafetyStrip] = useState(true);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [toast, setToast] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const msgInputRef = useRef<HTMLInputElement>(null);
  const headerMenuRef = useRef<HTMLDivElement>(null);
  const threadAbortRef = useRef<AbortController | null>(null);
  const lastNumericMsgIdRef = useRef<number>(0);
  const tempMsgCounterRef = useRef<number>(0);

  useEffect(() => {
    if (!showHeaderMenu) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target as Node)) {
        setShowHeaderMenu(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, [showHeaderMenu]);

  // Seller Custom Quote Modal
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteUnitPrice, setQuoteUnitPrice] = useState("");
  const [quoteQuantity, setQuoteQuantity] = useState("1");
  const [quoteSpecs, setQuoteSpecs] = useState("");
  const [quoteDescription, setQuoteDescription] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Buyer JI Trust Escrow Checkout Modal
  const [checkoutQuote, setCheckoutQuote] = useState<ChatQuote | null>(null);
  const [trustBuyerName, setTrustBuyerName] = useState("");
  const [trustBuyerPhone, setTrustBuyerPhone] = useState("");
  const [trustDeliveryAddr, setTrustDeliveryAddr] = useState("");
  const [startingTrust, setStartingTrust] = useState(false);
  const [decliningQuoteId, setDecliningQuoteId] = useState<number | null>(null);

  // Safety Report Modal (Apple Guideline 1.2)
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }, []);

  const getHeaders = useCallback(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("ji_token") : null;
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const stored = localStorage.getItem("ji_user");
      const token = localStorage.getItem("ji_token");
      if (!stored || !token) {
        const dest = initialThreadId
          ? `/messages?thread=${encodeURIComponent(initialThreadId)}`
          : "/messages";
        localStorage.setItem("ji_redirect_after_login", dest);
        router.push(`/login?redirect=${encodeURIComponent(dest)}`);
        return;
      }
      try {
        const parsed = JSON.parse(stored) as ChatUser;
        setUser(parsed);
        setTrustBuyerName(parsed.full_name || "");
        setTrustBuyerPhone(parsed.phone || "");
      } catch {
        router.push("/login?redirect=%2Fmessages");
      }
    }, 0);
    return () => clearTimeout(t);
  }, [router]);

  const loadThreads = useCallback(async () => {
    const token = localStorage.getItem("ji_token");
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/chat/threads?limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { threads?: ChatThread[] };
        const list = Array.isArray(data.threads) ? data.threads : [];
        setThreads(list);
        window.dispatchEvent(new Event("ji_chat_updated"));
        if (
          !activeThreadId &&
          list.length > 0 &&
          typeof window !== "undefined" &&
          window.innerWidth >= 1024
        ) {
          setActiveThreadId(Number(list[0].id));
        }
      }
    } catch {}
    setLoadingThreads(false);
  }, [activeThreadId]);

  const loadThreadFull = useCallback(async (tId: number) => {
    const token = localStorage.getItem("ji_token");
    if (!token || !tId) return;

    threadAbortRef.current?.abort();
    const controller = new AbortController();
    threadAbortRef.current = controller;

    setLoadingMessages(true);
    setShowHeaderMenu(false);

    try {
      const res = await fetch(`${API_URL}/chat/threads/${tId}?limit=60`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!res.ok || controller.signal.aborted) return;
      const data = (await res.json()) as {
        thread?: ChatThread;
        messages?: ChatMessage[];
        hasMore?: boolean;
        quotes?: ChatQuote[];
        partnerLastReadId?: number;
        blockedByMe?: boolean;
        blockedByOther?: boolean;
      };
      const msgs = Array.isArray(data.messages) ? data.messages : [];
      const maxNumericId = msgs.reduce(
        (m, item) => (typeof item.id === "number" && item.id > m ? item.id : m),
        0
      );
      lastNumericMsgIdRef.current = maxNumericId;
      setActiveThread(data.thread || null);
      setMessages(msgs);
      setHasMoreMessages(Boolean(data.hasMore));
      setQuotes(Array.isArray(data.quotes) ? data.quotes : []);
      setPartnerLastReadId(Number(data.partnerLastReadId || 0));
      setBlockedByMe(Boolean(data.blockedByMe));
      setBlockedByOther(Boolean(data.blockedByOther));
      // Clear unread badge on the opened thread locally immediately
      setThreads((prev) =>
        prev.map((th) => (Number(th.id) === tId ? { ...th, unread_count: 0 } : th))
      );
      window.dispatchEvent(new Event("ji_chat_updated"));
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        // Ignore silent network glitches
      }
    } finally {
      if (!controller.signal.aborted) setLoadingMessages(false);
    }
  }, []);

  // Incremental lightweight sync (fetches ONLY new messages after lastNumericMsgIdRef)
  const syncThreadIncremental = useCallback(async (tId: number) => {
    const token = localStorage.getItem("ji_token");
    if (!token || !tId) return;
    const afterId = lastNumericMsgIdRef.current;
    try {
      const url =
        afterId > 0
          ? `${API_URL}/chat/threads/${tId}?after_id=${afterId}`
          : `${API_URL}/chat/threads/${tId}?limit=60`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        incremental?: boolean;
        thread?: ChatThread;
        messages?: ChatMessage[];
        quotes?: ChatQuote[];
        partnerLastReadId?: number;
        blockedByMe?: boolean;
        blockedByOther?: boolean;
      };

      if (data.thread) setActiveThread(data.thread);
      if (Array.isArray(data.quotes)) setQuotes(data.quotes);
      if (typeof data.partnerLastReadId === "number") {
        setPartnerLastReadId(data.partnerLastReadId);
      }
      if (typeof data.blockedByMe === "boolean") setBlockedByMe(data.blockedByMe);
      if (typeof data.blockedByOther === "boolean") setBlockedByOther(data.blockedByOther);

      const incoming = Array.isArray(data.messages) ? data.messages : [];
      if (incoming.length > 0) {
        setMessages((prev) => {
          const existingNumericIds = new Set(
            prev.filter((m) => typeof m.id === "number").map((m) => Number(m.id))
          );
          const fresh = incoming.filter((m) => !existingNumericIds.has(Number(m.id)));
          if (fresh.length === 0) return prev;
          const maxId = fresh.reduce(
            (acc, item) => (Number(item.id) > acc ? Number(item.id) : acc),
            lastNumericMsgIdRef.current
          );
          lastNumericMsgIdRef.current = maxId;
          return [...prev.filter((m) => !m._optimistic), ...fresh];
        });
        window.dispatchEvent(new Event("ji_chat_updated"));
      }
    } catch {}
  }, []);

  const handleLoadEarlier = async () => {
    if (!activeThreadId || loadingOlder || !hasMoreMessages) return;
    const oldestNumeric = messages.find((m) => typeof m.id === "number");
    if (!oldestNumeric) return;
    const token = localStorage.getItem("ji_token");
    if (!token) return;

    setLoadingOlder(true);
    try {
      const res = await fetch(
        `${API_URL}/chat/threads/${activeThreadId}?before_id=${oldestNumeric.id}&limit=60`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = (await res.json()) as { messages?: ChatMessage[]; hasMore?: boolean };
        const older = Array.isArray(data.messages) ? data.messages : [];
        setHasMoreMessages(Boolean(data.hasMore));
        if (older.length > 0) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => String(m.id)));
            const uniqueOlder = older.filter((m) => !seen.has(String(m.id)));
            return [...uniqueOlder, ...prev];
          });
        }
      }
    } catch {}
    setLoadingOlder(false);
  };

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      void loadThreads();
    }, 0);
    return () => clearTimeout(t);
  }, [user, loadThreads]);

  // Adaptive near-realtime incremental polling (5s active -> 20s idle -> paused when tab hidden)
  useEffect(() => {
    if (!user || !activeThreadId) return;

    let lastInteraction = Date.now();
    let tickCount = 0;

    const initialTimer = setTimeout(() => {
      void loadThreadFull(activeThreadId);
    }, 0);

    const markActive = () => {
      lastInteraction = Date.now();
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        lastInteraction = Date.now();
        void syncThreadIncremental(activeThreadId);
      }
    };

    const interval = setInterval(() => {
      if (document.hidden) return;
      const idleMs = Date.now() - lastInteraction;
      if (idleMs > 5 * 60 * 1000) return; // pause after 5 min completely idle
      tickCount += 1;
      // 5s when recently active (<60s), 20s (every 4th tick) when idling
      if (idleMs < 60 * 1000 || tickCount % 4 === 0) {
        void syncThreadIncremental(activeThreadId);
      }
    }, 5000);

    window.addEventListener("pointerdown", markActive, { passive: true });
    window.addEventListener("keydown", markActive, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      threadAbortRef.current?.abort();
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("keydown", markActive);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user, activeThreadId, loadThreadFull, syncThreadIncremental]);

  // Smooth auto-scroll only when new messages arrive at bottom
  const prevLenRef = useRef(0);
  useEffect(() => {
    if (messages.length > prevLenRef.current && !loadingOlder) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevLenRef.current = messages.length;
  }, [messages.length, loadingOlder]);

  // Verify Paystack JI Trust callback when returning from custom quote payment (FIXED: /api/payments/trust/verify)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const trustRef = params.get("trust_ref") || params.get("reference") || params.get("trxref");
    if (!trustRef || !trustRef.startsWith("JITRUST_")) return;

    const token = localStorage.getItem("ji_token");
    fetch(`${API_URL}/payments/trust/verify/${encodeURIComponent(trustRef)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((data: { status?: string }) => {
        if (data?.status === "funded") {
          notify("JI Trust Escrow Funded! Seller has been notified to ship your custom order.");
          window.dispatchEvent(new Event("ji_notifications_updated"));
          if (activeThreadId) void syncThreadIncremental(activeThreadId);
        }
        const cleanUrl = activeThreadId ? `/messages?thread=${activeThreadId}` : "/messages";
        window.history.replaceState({}, "", cleanUrl);
      })
      .catch(() => {});
  }, [activeThreadId, syncThreadIncremental, notify]);

  const myId = Number(user?.id || user?.userId || 0);
  const isSeller = Boolean(activeThread && Number(activeThread.seller_id) === myId);
  const isBuyer = Boolean(activeThread && Number(activeThread.buyer_id) === myId);
  const partnerId = activeThread
    ? isSeller
      ? Number(activeThread.buyer_id)
      : Number(activeThread.seller_id)
    : 0;
  const partnerPhone = activeThread
    ? isSeller
      ? activeThread.buyer_phone || ""
      : activeThread.seller_phone || ""
    : "";

  // Send message with instant Optimistic UI + Retry support
  const sendMessageText = async (rawText: string, retryTempId?: string) => {
    const cleanText = rawText.trim();
    if (!cleanText || !activeThreadId || blockedByMe || blockedByOther) return;

    tempMsgCounterRef.current += 1;
    const tempId = retryTempId || `tmp_${tempMsgCounterRef.current}`;
    if (retryTempId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === retryTempId ? { ...m, _optimistic: true, _failed: false } : m))
      );
    } else {
      const optimisticMsg: ChatMessage = {
        id: tempId,
        thread_id: activeThreadId,
        sender_id: myId,
        message_type: "text",
        body: cleanText,
        is_read: false,
        created_at: new Date().toISOString(),
        _optimistic: true,
      };
      setMessages((prev) => [...prev, optimisticMsg]);
      setMsgInput("");
    }

    try {
      const res = await fetch(`${API_URL}/chat/threads/${activeThreadId}/messages`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ body: cleanText }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: ChatMessage;
        error?: string;
      };
      if (res.ok && data.message) {
        const saved = data.message;
        if (typeof saved.id === "number" && saved.id > lastNumericMsgIdRef.current) {
          lastNumericMsgIdRef.current = saved.id;
        }
        setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
        setThreads((prev) => {
          const updated = prev.map((th) =>
            Number(th.id) === activeThreadId
              ? { ...th, last_message: cleanText.slice(0, 120), last_message_at: saved.created_at }
              : th
          );
          return updated.sort(
            (a, b) =>
              new Date(b.last_message_at || 0).getTime() -
              new Date(a.last_message_at || 0).getTime()
          );
        });
      } else {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, _optimistic: false, _failed: true } : m))
        );
        notify(data.error || "Could not send message");
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, _optimistic: false, _failed: true } : m))
      );
      notify("Network issue — tap Retry on your message.");
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageText(msgInput);
  };

  const handleSendImage = async (file: File | null | undefined) => {
    if (!file || !activeThreadId || uploadingImage || blockedByMe || blockedByOther) return;
    if (file.size > 9 * 1024 * 1024) {
      notify("Please select an image smaller than 9MB.");
      return;
    }
    const token = localStorage.getItem("ji_token");
    if (!token) return;

    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      if (msgInput.trim()) fd.append("caption", msgInput.trim());

      const res = await fetch(`${API_URL}/chat/threads/${activeThreadId}/image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: ChatMessage;
        error?: string;
      };
      if (res.ok && data.message) {
        const saved = data.message;
        if (typeof saved.id === "number" && saved.id > lastNumericMsgIdRef.current) {
          lastNumericMsgIdRef.current = saved.id;
        }
        setMessages((prev) => [...prev, saved]);
        setMsgInput("");
        void loadThreads();
      } else {
        notify(data.error || "Could not upload photo.");
      }
    } catch {
      notify("Network error uploading photo.");
    } finally {
      setUploadingImage(false);
    }
  };

  const openQuoteModal = () => {
    if (!activeThread) return;
    const latestQuote = quotes[0];
    setQuoteUnitPrice(
      String(latestQuote ? latestQuote.unit_price : activeThread.ad_price || "")
    );
    setQuoteQuantity(String(latestQuote ? latestQuote.quantity || 1 : 1));
    setQuoteSpecs(
      latestQuote?.specifications ||
        [activeThread.ad_brand, activeThread.ad_condition].filter(Boolean).join(" • ")
    );
    setQuoteDescription(latestQuote?.description || "");
    setShowQuoteModal(true);
  };

  const handleCreateCustomQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const unit = Number(quoteUnitPrice);
    const qty = Math.max(1, Math.round(Number(quoteQuantity || 1)));
    if (!unit || unit <= 0) {
      notify("Please enter a valid unit price in Naira");
      return;
    }
    setSubmittingQuote(true);
    try {
      const res = await fetch(`${API_URL}/chat/threads/${activeThreadId}/quote`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          unit_price: unit,
          quantity: qty,
          specifications: quoteSpecs.trim(),
          description: quoteDescription.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        notify("Custom order quote sent to buyer & logged for JI Trust!");
        setShowQuoteModal(false);
        if (activeThreadId) await syncThreadIncremental(activeThreadId);
        void loadThreads();
      } else {
        notify(data.error || "Failed to create custom quote");
      }
    } catch {
      notify("Network error creating custom quote");
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handleDeclineQuote = async (quoteId: number) => {
    setDecliningQuoteId(quoteId);
    try {
      const res = await fetch(`${API_URL}/chat/quotes/${quoteId}/decline`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        notify(data.message || "Requested a revised quote.");
        if (activeThreadId) await syncThreadIncremental(activeThreadId);
      } else {
        notify(data.error || "Could not decline quote");
      }
    } catch {
      notify("Network error declining quote");
    } finally {
      setDecliningQuoteId(null);
    }
  };

  // FIXED: Uses real /api/payments/trust/initialize route + requires physical delivery address
  const handlePayCustomQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutQuote || !activeThread) return;
    if (!trustBuyerName.trim() || !trustBuyerPhone.trim() || !trustDeliveryAddr.trim()) {
      notify("Full name, phone number, and physical delivery/meetup address are required.");
      return;
    }
    setStartingTrust(true);
    try {
      const res = await fetch(`${API_URL}/payments/trust/initialize`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          ad_id: activeThread.ad_id,
          quote_id: checkoutQuote.id,
          buyer_name: trustBuyerName.trim(),
          buyer_phone: trustBuyerPhone.trim(),
          delivery_address: trustDeliveryAddr.trim(),
          return_path: "messages",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        authorization_url?: string;
        demo_mode?: boolean;
        error?: string;
      };
      if (
        res.ok &&
        data.authorization_url &&
        !data.demo_mode &&
        !data.authorization_url.includes("demo=1")
      ) {
        window.location.href = data.authorization_url;
      } else {
        notify(
          data?.error || "JI Trust Paystack checkout is currently unavailable. Please try again shortly."
        );
      }
    } catch {
      notify("Network error initializing JI Trust payment");
    } finally {
      setStartingTrust(false);
    }
  };

  const handleToggleBlock = async () => {
    if (!partnerId) return;
    setShowHeaderMenu(false);
    if (!blockedByMe && !confirm("Block this user? They will no longer be able to message you.")) {
      return;
    }
    try {
      const res = await fetch(`${API_URL}/chat/users/${partnerId}/block`, {
        method: blockedByMe ? "DELETE" : "POST",
        headers: getHeaders(),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        setBlockedByMe(!blockedByMe);
        notify(data.message || (blockedByMe ? "User unblocked." : "User blocked."));
      } else {
        notify(data.error || "Could not update block status");
      }
    } catch {
      notify("Network error updating block status");
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThreadId || submittingReport) return;
    setSubmittingReport(true);
    try {
      const res = await fetch(`${API_URL}/chat/threads/${activeThreadId}/report`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        notify(data.message || "Report sent to Trust & Safety.");
        setShowReportModal(false);
        setReportDetails("");
      } else {
        notify(data.error || "Could not submit report");
      }
    } catch {
      notify("Network error submitting report");
    } finally {
      setSubmittingReport(false);
    }
  };

  const filteredThreads = useMemo(() => {
    return threads.filter((t) => {
      const amSeller = Number(t.seller_id) === myId;
      if (inboxTab === "buying" && amSeller) return false;
      if (inboxTab === "selling" && !amSeller) return false;
      if (inboxTab === "unread" && Number(t.unread_count || 0) <= 0) return false;
      if (!threadFilter.trim()) return true;
      const q = threadFilter.toLowerCase();
      return (
        String(t.ad_title || "").toLowerCase().includes(q) ||
        String(t.buyer_name || "").toLowerCase().includes(q) ||
        String(t.seller_name || "").toLowerCase().includes(q) ||
        String(t.seller_shop_name || "").toLowerCase().includes(q)
      );
    });
  }, [threads, inboxTab, threadFilter, myId]);

  const unreadThreadsCount = useMemo(
    () => threads.filter((t) => Number(t.unread_count || 0) > 0).length,
    [threads]
  );

  // Subtle local buyer anti-scam hint if advance bank transfer keywords appear in recent messages
  const showTransferScamReminder = useMemo(() => {
    if (!isBuyer) return false;
    const recent = messages.slice(-8);
    return recent.some((m) => Number(m.sender_id) !== myId && SCAM_TRANSFER_PATTERN.test(m.body));
  }, [isBuyer, messages, myId]);

  const quotesById = useMemo(
    () => new Map<number, ChatQuote>(quotes.map((q) => [Number(q.id), q])),
    [quotes]
  );

  const calculatedQuoteTotal =
    Math.max(0, Number(quoteUnitPrice || 0)) * Math.max(1, Math.round(Number(quoteQuantity || 1)));

  const isAdUnavailable = Boolean(
    activeThread?.ad_status &&
      ["sold", "out of stock", "unavailable", "deleted", "rejected"].includes(
        activeThread.ad_status.toLowerCase()
      )
  );

  return (
    <div
      className={`max-w-7xl mx-auto ${
        activeThreadId ? "pb-2 md:pb-10" : "pb-24 md:pb-10"
      }`}
    >
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-50 flex items-center gap-2 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-brand-orange shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div
        className={`${
          activeThreadId ? "hidden lg:flex" : "flex"
        } flex-wrap items-center justify-between gap-2 mb-3`}
      >
        <div>
          <h1 className="text-lg sm:text-xl font-black text-gray-900 dark:text-neutral-100 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand-orange" /> Messages
          </h1>
          <p className="text-xs text-gray-500 dark:text-neutral-400">
            Chat directly, share photos, issue buyer-specific quotes, and pay physical goods safely with JI Trust Escrow.
          </p>
        </div>
        <Link
          href="/dashboard/seller?tab=messages"
          className="text-xs font-black text-brand-orange hover:underline"
        >
          Quote Ledger &rarr;
        </Link>
      </div>

      <div
        className={`bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
          activeThreadId ? "h-[calc(100dvh-144px)]" : "min-h-[72vh]"
        } lg:h-[76vh] lg:min-h-[580px]`}
      >
        {/* LEFT PANE: CONVERSATIONS LIST */}
        <div
          className={`lg:col-span-4 border-r border-gray-200 dark:border-neutral-800 flex flex-col ${
            activeThreadId ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="p-3 border-b border-gray-100 dark:border-neutral-800 bg-gray-50/80 dark:bg-neutral-950 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-brand-orange absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={threadFilter}
                onChange={(e) => setThreadFilter(e.target.value)}
                placeholder="Search item or person..."
                className="w-full pl-8 pr-3 py-2 bg-white dark:bg-neutral-900 border-[1.5px] border-brand-orange rounded-xl text-xs text-gray-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-brand-orange/20 transition"
              />
            </div>

            {/* Clean Compact Inbox Filter Pills */}
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "buying", label: "Buying" },
                  { id: "selling", label: "Selling" },
                  {
                    id: "unread",
                    label: unreadThreadsCount > 0 ? `Unread (${unreadThreadsCount})` : "Unread",
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInboxTab(tab.id)}
                  className={`py-1.5 px-1 rounded-lg text-[10.5px] font-black transition truncate cursor-pointer ${
                    inboxTab === tab.id
                      ? "bg-brand-orange text-white shadow-2xs"
                      : "bg-white dark:bg-neutral-900 text-gray-600 dark:text-neutral-400 border border-gray-200/80 dark:border-neutral-800 hover:border-brand-orange"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-neutral-800 max-h-[64vh]">
            {loadingThreads ? (
              <div className="p-8 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading chats...
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs font-bold text-gray-700 dark:text-neutral-300">
                  {threads.length === 0 ? "No conversations yet" : "No chats in this filter"}
                </p>
                <p className="text-[11px] text-gray-500">
                  Open any listing and tap <strong>Chat with Seller</strong> to start negotiating.
                </p>
                {threads.length === 0 && (
                  <Link
                    href="/"
                    className="inline-block mt-2 px-4 py-2 bg-brand-orange text-white rounded-xl text-xs font-black"
                  >
                    Browse Marketplace
                  </Link>
                )}
              </div>
            ) : (
              filteredThreads.map((t) => {
                const amSeller = Number(t.seller_id) === myId;
                const partnerName = amSeller
                  ? t.buyer_name || "Buyer"
                  : t.seller_shop_name || t.seller_name || "Seller";
                const isSelected = Number(t.id) === Number(activeThreadId);

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveThreadId(Number(t.id))}
                    className={`w-full text-left p-3 flex items-start gap-2.5 transition hover:bg-orange-50/50 dark:hover:bg-neutral-800/70 cursor-pointer ${
                      isSelected
                        ? "bg-orange-50/80 dark:bg-brand-orange/15 border-l-4 border-brand-orange"
                        : ""
                    }`}
                  >
                    <img
                      src={getThumb(t.ad_image)}
                      alt={t.ad_title || "Listing"}
                      className="w-11 h-11 rounded-xl object-cover border border-gray-200 dark:border-neutral-700 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-xs font-black text-gray-900 dark:text-neutral-100 truncate flex items-center gap-1">
                          <span className="truncate">{partnerName}</span>
                          {!amSeller && t.seller_verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          )}
                        </p>
                        <span className="text-[10px] text-gray-400 shrink-0">
                          {formatShortTime(t.last_message_at)}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-brand-orange truncate mt-0.5">
                        {t.ad_title} • ₦{Number(t.ad_price || 0).toLocaleString("en-NG")}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[11px] text-gray-500 dark:text-neutral-400 truncate">
                          {t.last_message || "Open conversation"}
                        </p>
                        {Number(t.unread_count) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-brand-orange text-white text-[10px] font-black shrink-0">
                            {t.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: ACTIVE CHAT WORKSPACE (WhatsApp-style full-screen overlay on mobile so composer + Send are 100% visible above bottom nav) */}
        <div
          className={`lg:col-span-8 flex flex-col min-h-0 overflow-hidden ${
            !activeThreadId
              ? "hidden lg:flex"
              : "fixed inset-0 z-50 bg-white dark:bg-neutral-950 flex lg:static lg:inset-auto lg:z-auto lg:bg-transparent"
          }`}
        >
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400">
              <MessageSquare className="w-10 h-10 text-gray-300 dark:text-neutral-700 mb-2" />
              <p className="text-sm font-bold text-gray-600 dark:text-neutral-300">
                Select a conversation to view messages
              </p>
              <p className="text-xs text-gray-400 mt-1 max-w-sm">
                Negotiate directly, share photos, or send buyer-specific JI Trust quotes without changing your public ad.
              </p>
            </div>
          ) : (
            <>
              {/* Clean Thread Header */}
              <div className="p-3 sm:p-3.5 border-b border-gray-200 dark:border-neutral-800 bg-gray-50/90 dark:bg-neutral-950 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveThreadId(null)}
                    className="lg:hidden p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-200"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <Link
                    href={getAdPath({
                      id: activeThread.ad_id,
                      slug: activeThread.ad_slug,
                      title: activeThread.ad_title,
                    })}
                    className="shrink-0"
                  >
                    <img
                      src={getThumb(activeThread.ad_image)}
                      alt={activeThread.ad_title || "Listing"}
                      className="w-10 h-10 rounded-xl object-cover border border-gray-200 dark:border-neutral-700"
                    />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-black text-gray-900 dark:text-neutral-100 truncate">
                        {isSeller
                          ? activeThread.buyer_name || "Buyer"
                          : activeThread.seller_shop_name || activeThread.seller_name || "Seller"}
                      </p>
                      {!isSeller && activeThread.seller_verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      )}
                      <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-gray-200/80 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 shrink-0">
                        {isSeller ? "Buyer" : "Seller"}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-neutral-400 truncate">
                      {activeThread.ad_title} • ₦
                      {Number(activeThread.ad_price || 0).toLocaleString("en-NG")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isSeller && !blockedByMe && !blockedByOther && (
                    <button
                      type="button"
                      onClick={openQuoteModal}
                      className="px-3 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-[11px] font-black flex items-center gap-1 shadow-xs cursor-pointer"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Send Quote</span>
                    </button>
                  )}

                  {partnerPhone && !blockedByMe && (
                    <a
                      href={`tel:${partnerPhone}`}
                      title={`Call ${partnerPhone}`}
                      className="p-2 rounded-xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-200 hover:border-brand-orange hover:text-brand-orange transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {/* Clean Overflow Menu: View Listing, Report, Block (Apple 1.2 UGC) */}
                  <div ref={headerMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setShowHeaderMenu((v) => !v)}
                      aria-label="Conversation options"
                      className="p-2 rounded-xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 text-gray-600 dark:text-neutral-300 hover:border-gray-400 cursor-pointer"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                    {showHeaderMenu && (
                      <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-xl py-1 z-30 text-xs">
                        <Link
                          href={getAdPath({
                            id: activeThread.ad_id,
                            slug: activeThread.ad_slug,
                            title: activeThread.ad_title,
                          })}
                          onClick={() => setShowHeaderMenu(false)}
                          className="px-3 py-2 flex items-center gap-2 text-gray-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-800 font-bold"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-brand-orange" /> View Listing
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setShowHeaderMenu(false);
                            setShowReportModal(true);
                          }}
                          className="w-full text-left px-3 py-2 flex items-center gap-2 text-amber-700 hover:bg-amber-50 dark:hover:bg-neutral-800 font-bold cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" /> Report Chat
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleBlock()}
                          className="w-full text-left px-3 py-2 flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-neutral-800 font-bold cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {blockedByMe ? "Unblock User" : "Block User"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Compact Contextual Status / Safety Banners */}
              {isAdUnavailable && (
                <div className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 text-[11px] font-bold text-gray-700 dark:text-neutral-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  This listing is currently marked <strong>{activeThread.ad_status}</strong>.
                </div>
              )}

              {showSafetyStrip && !isAdUnavailable && (
                <div className="px-3.5 py-2 bg-emerald-50/75 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/50 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Keep deals in chat &amp; pay physical goods safely with <strong>JI Trust Escrow</strong> — avoid advance transfers to strangers.
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSafetyStrip(false)}
                    className="text-emerald-700 hover:text-emerald-950 shrink-0 cursor-pointer"
                    aria-label="Dismiss safety tip"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {showTransferScamReminder && (
                <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/60 text-[11px] font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Safety Reminder: Avoid paying directly to personal bank accounts before inspecting. Ask the seller to send a JI Trust Quote here!
                  </span>
                </div>
              )}

              {/* Messages Stream */}
              <div
                ref={messagesContainerRef}
                className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-2.5 bg-gray-50/50 dark:bg-neutral-950"
              >
                {hasMoreMessages && !loadingMessages && (
                  <div className="text-center pb-2">
                    <button
                      type="button"
                      disabled={loadingOlder}
                      onClick={() => void handleLoadEarlier()}
                      className="px-3 py-1 rounded-full bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 text-[11px] font-bold text-gray-600 dark:text-neutral-300 hover:border-brand-orange cursor-pointer"
                    >
                      {loadingOlder ? "Loading older messages..." : "Load earlier messages"}
                    </button>
                  </div>
                )}

                {loadingMessages ? (
                  <div className="py-14 flex items-center justify-center gap-2 text-xs text-gray-400">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading messages...
                  </div>
                ) : (
                  messages.map((m, idx) => {
                    const isMine = Number(m.sender_id) === myId;
                    const linkedQuote = m.quote_id ? quotesById.get(Number(m.quote_id)) : null;
                    const dayLabel = formatDayLabel(m.created_at);
                    const prevDayLabel = idx > 0 ? formatDayLabel(messages[idx - 1].created_at) : "";
                    const showDateDivider = dayLabel && dayLabel !== prevDayLabel;
                    const isRead =
                      Boolean(m.is_read) ||
                      (typeof m.id === "number" && partnerLastReadId >= m.id);

                    return (
                      <div key={m.id} className="space-y-2.5">
                        {showDateDivider && (
                          <div className="flex items-center justify-center py-1">
                            <span className="px-2.5 py-0.5 rounded-full bg-gray-200/75 dark:bg-neutral-800 text-[10px] font-bold text-gray-600 dark:text-neutral-400">
                              {dayLabel}
                            </span>
                          </div>
                        )}

                        {m.message_type === "escrow_funded" ? (
                          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{m.body}</span>
                          </div>
                        ) : m.message_type === "system" ? (
                          <div className="text-center">
                            <span className="inline-block px-3 py-1 rounded-full bg-gray-100 dark:bg-neutral-800 text-[11px] font-semibold text-gray-600 dark:text-neutral-300">
                              {m.body}
                            </span>
                          </div>
                        ) : m.message_type === "quote" && linkedQuote ? (
                          <div className="my-2 p-4 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-brand-orange/50 shadow-md space-y-2.5 max-w-lg mx-auto">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-brand-orange">
                                <Package className="w-3.5 h-3.5" /> Custom Order Quote #{linkedQuote.id}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                  linkedQuote.status === "paid_in_escrow"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : linkedQuote.status === "pending"
                                    ? "bg-amber-100 text-amber-800"
                                    : linkedQuote.status === "declined"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {linkedQuote.status === "paid_in_escrow"
                                  ? "Paid in JI Trust Escrow"
                                  : linkedQuote.status === "pending"
                                  ? "Active Quote"
                                  : linkedQuote.status === "declined"
                                  ? "Revision Requested"
                                  : "Superseded"}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-orange-50/60 dark:bg-neutral-800 border border-orange-100 dark:border-neutral-700 text-xs">
                              <div>
                                <p className="text-[10px] text-gray-500 font-bold uppercase">Unit Price</p>
                                <p className="font-black text-gray-900 dark:text-neutral-100">
                                  ₦{Number(linkedQuote.unit_price || 0).toLocaleString("en-NG")}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-500 font-bold uppercase">Qty</p>
                                <p className="font-black text-gray-900 dark:text-neutral-100">
                                  {linkedQuote.quantity || 1}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-500 font-bold uppercase">Total</p>
                                <p className="font-black text-brand-orange text-sm">
                                  ₦{Number(linkedQuote.total_amount || 0).toLocaleString("en-NG")}
                                </p>
                              </div>
                            </div>

                            {linkedQuote.specifications && (
                              <div className="text-xs">
                                <span className="font-black text-gray-700 dark:text-neutral-200">Specs: </span>
                                <span className="text-gray-600 dark:text-neutral-300">
                                  {linkedQuote.specifications}
                                </span>
                              </div>
                            )}

                            {linkedQuote.description && (
                              <div className="text-xs">
                                <span className="font-black text-gray-700 dark:text-neutral-200">Terms: </span>
                                <span className="text-gray-600 dark:text-neutral-300 whitespace-pre-line">
                                  {linkedQuote.description}
                                </span>
                              </div>
                            )}

                            {isBuyer && linkedQuote.status === "pending" && (
                              <div className="pt-1 space-y-2">
                                {activeThread.ji_trust_enabled ? (
                                  <button
                                    type="button"
                                    onClick={() => setCheckoutQuote(linkedQuote)}
                                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                                  >
                                    <ShieldCheck className="w-4 h-4" /> Pay ₦
                                    {Number(linkedQuote.total_amount || 0).toLocaleString("en-NG")} via JI Trust Escrow
                                  </button>
                                ) : (
                                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-semibold">
                                    Ask the seller to enable JI Trust Escrow in Profile Settings to fund this quote via escrow.
                                  </div>
                                )}
                                <button
                                  type="button"
                                  disabled={decliningQuoteId === linkedQuote.id}
                                  onClick={() => void handleDeclineQuote(linkedQuote.id)}
                                  className="w-full py-1.5 text-[11px] font-bold text-gray-500 hover:text-red-600 transition cursor-pointer"
                                >
                                  {decliningQuoteId === linkedQuote.id
                                    ? "Updating..."
                                    : "Decline / Request Revised Price"}
                                </button>
                              </div>
                            )}

                            {linkedQuote.escrow_reference && (
                              <div className="text-[11px] font-bold text-emerald-700">
                                Escrow Ref: {linkedQuote.escrow_reference}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                            <div
                              className={`max-w-[82%] sm:max-w-[70%] rounded-2xl text-xs leading-relaxed shadow-2xs overflow-hidden ${
                                isMine
                                  ? "bg-brand-orange text-white rounded-br-sm"
                                  : "bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 rounded-bl-sm"
                              } ${m._optimistic ? "opacity-75" : ""}`}
                            >
                              {m.attachment_url && (
                                <button
                                  type="button"
                                  onClick={() => setLightboxImage(m.attachment_url || null)}
                                  className="block w-full cursor-pointer"
                                >
                                  <img
                                    src={m.attachment_url}
                                    alt="Chat attachment"
                                    className="max-h-60 w-full object-cover bg-black/10"
                                  />
                                </button>
                              )}
                              {(!m.attachment_url || m.body !== "Photo attachment") && (
                                <p className="px-3.5 py-2 whitespace-pre-line break-words">{m.body}</p>
                              )}
                            </div>

                            <div className="text-[10px] text-gray-400 mt-0.5 px-1 flex items-center gap-1">
                              {m._failed ? (
                                <button
                                  type="button"
                                  onClick={() => void sendMessageText(m.body, String(m.id))}
                                  className="text-red-600 font-bold inline-flex items-center gap-0.5 hover:underline cursor-pointer"
                                >
                                  <RefreshCw className="w-2.5 h-2.5" /> Failed — Retry
                                </button>
                              ) : (
                                <>
                                  <span>
                                    {new Date(m.created_at).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                  {isMine && !m._optimistic && (
                                    isRead ? (
                                      <CheckCheck className="w-3.5 h-3.5 text-sky-500" aria-label="Read" />
                                    ) : (
                                      <Check className="w-3 h-3 text-gray-400" aria-label="Sent" />
                                    )
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick-Reply Strip (populates input so accidental taps never auto-send) */}
              {!blockedByMe && !blockedByOther && !msgInput.trim() && (
                <div className="px-3 pt-2 pb-1 bg-white dark:bg-neutral-900 border-t border-gray-100 dark:border-neutral-800 flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                  {(isSeller ? SELLER_QUICK_REPLIES : BUYER_QUICK_REPLIES).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setMsgInput(chip);
                        msgInputRef.current?.focus();
                      }}
                      className="shrink-0 px-2.5 py-1 rounded-full bg-gray-100 dark:bg-neutral-800 hover:bg-orange-50 dark:hover:bg-brand-orange/20 text-[11px] font-bold text-gray-700 dark:text-neutral-200 hover:text-brand-orange border border-transparent hover:border-orange-200 transition cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Message Input Bar (or Blocked Banner) */}
              {blockedByMe || blockedByOther ? (
                <div className="p-3.5 border-t border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-950 text-center text-xs text-gray-600 dark:text-neutral-300 flex items-center justify-center gap-2">
                  <Ban className="w-4 h-4 text-red-500" />
                  <span>
                    {blockedByMe
                      ? "You blocked this user."
                      : "You can no longer send messages in this conversation."}
                  </span>
                  {blockedByMe && (
                    <button
                      type="button"
                      onClick={() => void handleToggleBlock()}
                      className="text-brand-orange font-black hover:underline cursor-pointer"
                    >
                      Unblock
                    </button>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleSendMessage}
                  className="p-2.5 sm:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-3 border-t border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center gap-2 shrink-0"
                >
                  <label
                    title="Send photo or waybill receipt"
                    className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-gray-100 dark:bg-neutral-800 hover:bg-orange-50 text-gray-600 dark:text-neutral-300 hover:text-brand-orange transition cursor-pointer shrink-0 ${
                      uploadingImage ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    {uploadingImage ? (
                      <Loader2 className="w-4 h-4 animate-spin text-brand-orange" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleSendImage(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>

                  <input
                    ref={msgInputRef}
                    type="text"
                    value={msgInput}
                    onChange={(e) => setMsgInput(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 min-w-0 min-h-[40px] px-3.5 py-2.5 bg-gray-50 dark:bg-neutral-950 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm sm:text-xs text-gray-900 dark:text-neutral-100 outline-none focus:border-brand-orange"
                  />

                  <button
                    type="submit"
                    disabled={!msgInput.trim()}
                    aria-label="Send message"
                    className="min-h-[40px] px-3.5 sm:px-4 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-45 transition cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* PHOTO LIGHTBOX */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4 cursor-pointer"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Full preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* REPORT CHAT MODAL (Apple Guideline 1.2) */}
      {showReportModal && activeThread && (
        <div className="fixed inset-0 z-[60] bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 border border-gray-200 dark:border-neutral-800"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-gray-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-amber-600" /> Report Conversation
              </h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Reason</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs font-bold outline-none focus:border-brand-orange"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                Details (Optional)
              </label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share what happened so our Trust & Safety team can act fast..."
                className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs outline-none focus:border-brand-orange"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 text-xs font-bold text-gray-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReport}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {submittingReport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SELLER MODAL: PER-BUYER CUSTOM ORDER QUOTE */}
      {showQuoteModal && activeThread && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustomQuote}
            className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-gray-900 dark:text-neutral-100">
                Send Order Quote to {activeThread.buyer_name}
              </h3>
              <button
                type="button"
                onClick={() => setShowQuoteModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-[11px] text-orange-950 leading-relaxed">
              <strong>Private Buyer Quote:</strong> Applies only to <strong>{activeThread.buyer_name}</strong> for JI Trust physical-goods checkout and does <strong>not</strong> change your public listing price.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                  Unit Price (₦) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quoteUnitPrice}
                  onChange={(e) => setQuoteUnitPrice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm font-black outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quoteQuantity}
                  onChange={(e) => setQuoteQuantity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-sm font-black outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold text-gray-300">Total Escrow Quote</span>
              <span className="text-lg font-black text-amber-400">
                ₦{calculatedQuoteTotal.toLocaleString("en-NG")}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                Agreed Specifications
              </label>
              <input
                type="text"
                value={quoteSpecs}
                onChange={(e) => setQuoteSpecs(e.target.value)}
                placeholder="e.g. Black, Size M, Brand New Sealed"
                className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs outline-none focus:border-brand-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                Delivery &amp; Inspection Notes
              </label>
              <textarea
                rows={3}
                value={quoteDescription}
                onChange={(e) => setQuoteDescription(e.target.value)}
                placeholder="e.g. Includes waybill to Abuja within 24h."
                className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs outline-none focus:border-brand-orange"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuoteModal(false)}
                className="px-4 py-2 text-xs font-bold text-gray-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingQuote}
                className="px-5 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {submittingQuote && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Custom Quote
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BUYER MODAL: PAY CUSTOM QUOTE VIA JI TRUST PHYSICAL-GOODS ESCROW */}
      {checkoutQuote && activeThread && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handlePayCustomQuote}
            className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-gray-900 dark:text-neutral-100 flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600" /> JI Trust Physical Goods Escrow
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutQuote(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1 text-xs">
              <p className="font-black text-emerald-950">
                Quote #{checkoutQuote.id}: {activeThread.ad_title}
              </p>
              <p className="text-emerald-800">
                {checkoutQuote.quantity} × ₦{Number(checkoutQuote.unit_price).toLocaleString("en-NG")} ={" "}
                <strong className="text-sm">
                  ₦{Number(checkoutQuote.total_amount).toLocaleString("en-NG")}
                </strong>
              </p>
              {checkoutQuote.specifications && (
                <p className="text-[11px] text-emerald-900">Specs: {checkoutQuote.specifications}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                value={trustBuyerName}
                onChange={(e) => setTrustBuyerName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                Your Phone Number *
              </label>
              <input
                type="tel"
                required
                value={trustBuyerPhone}
                onChange={(e) => setTrustBuyerPhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-neutral-300 mb-1">
                Physical Delivery Address / Inspection Meetup *
              </label>
              <input
                type="text"
                required
                value={trustDeliveryAddr}
                onChange={(e) => setTrustDeliveryAddr(e.target.value)}
                placeholder="e.g. Wuse 2, Abuja or Park Waybill"
                className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={startingTrust}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
            >
              {startingTrust ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              Proceed to Paystack Escrow (₦
              {Number(checkoutQuote.total_amount).toLocaleString("en-NG")})
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs text-gray-400">Loading chat workspace...</div>
      }
    >
      <MessagesWorkspace />
    </Suspense>
  );
}
