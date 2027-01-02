"use client";
import { API_BASE, API_URL } from "@/app/lib/api";

import RichBlogEditor from '../../components/RichBlogEditor';
import BrandingSettingsPanel from '../../components/admin/BrandingSettingsPanel';
import FeedbackSurveysPanel from '../../components/admin/FeedbackSurveysPanel';
import SiteCmsPanel from '../../components/admin/SiteCmsPanel';
import AuditLogPanel from '../../components/admin/AuditLogPanel';
import AutomationControlPanel from '../../components/admin/AutomationControlPanel';
import BlogAgentQueuePanel from '../../components/admin/BlogAgentQueuePanel';
import MediaLibraryPanel from '../../components/admin/MediaLibraryPanel';
import MediaLibraryModal from '../../components/admin/MediaLibraryModal';
import FeaturedAdsPanel from '../../components/admin/FeaturedAdsPanel';
import DropshipStudioPanel from '../../components/admin/DropshipStudioPanel';
import DisputeChatInspectorModal, { DisputeChatTarget } from '../../components/admin/DisputeChatInspectorModal';
import { AdminAccessInfo, canPerm, getRoleBadgeMeta } from '../../lib/adminRbac';
import { getAdPath } from '../../lib/adUrl';
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  Sparkles,
  Users,
  Package,
  FileText,
  Mail,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Trash2,
  Plus,
  Edit3,
  Loader2,
  Search,
  AlertTriangle,
  ExternalLink,
  ArrowLeft,
  FolderTree,
  ChevronRight,
  ChevronDown,
  Megaphone,
  Send,
  Download,
  Eye,
  X,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight,
  Palette,
  MessageCircle,
  LayoutTemplate,
  Shield,
  Pin,
  Upload,
  ArrowUp,
  ArrowDown,
  Ban,
  UserCheck,
  Image as ImageIcon,
  Star,
  RotateCcw,
  Zap,
  GripVertical,
  Check,
  Activity,
  Clock,
  Heart,
  Globe,
} from 'lucide-react';


function getAdThumb(ad: any) {
  if (!ad?.image) return 'https://placehold.co/120x90/f8fafc/94a3b8?text=Ad';
  try {
    const parsed = JSON.parse(ad.image);
    const first = Array.isArray(parsed) ? parsed[0] : ad.image;
    if (first) {
      return first.startsWith('http') ? first : `${API_BASE}${first}`;
    }
  } catch {
    if (typeof ad.image === 'string') {
      return ad.image.startsWith('http') ? ad.image : `${API_BASE}${ad.image}`;
    }
  }
  return 'https://placehold.co/120x90/f8fafc/94a3b8?text=Ad';
}

function getSellerAvatarUrl(u: any): string {
  const raw = u?.profile_image || u?.shop_image || '';
  if (!raw || typeof raw !== 'string') return '';
  const full = raw.startsWith('http') || raw.startsWith('data:')
    ? raw
    : `${API_BASE}${raw}`;
  if (full.includes('res.cloudinary.com') && full.includes('/upload/') && !full.includes('/upload/w_')) {
    return full.replace('/upload/', '/upload/w_140,h_140,c_fill,q_auto:good,f_auto/');
  }
  return full;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [adminAccess, setAdminAccess] = useState<AdminAccessInfo | null>(null);
  const [categoryMediaPickerId, setCategoryMediaPickerId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<
    'moderation' | 'featured' | 'dropship' | 'cms' | 'media' | 'users' | 'trust' | 'chat-quotes' | 'intelligence' | 'reviews' | 'categories' | 'blog' | 'messages' | 'requests' | 'newsletter' | 'branding' | 'feedback' | 'audit' | 'automation'
  >('moderation');
  const [adminBuyerRequests, setAdminBuyerRequests] = useState<any[]>([]);
  const [adminChatQuotes, setAdminChatQuotes] = useState<any[]>([]);
  const [quoteAuditSearch, setQuoteAuditSearch] = useState('');
  const [marketIntel, setMarketIntel] = useState<any>({
    mostViewed: [],
    priceChanges: [],
    topSearches: [],
    zeroResultSearches: [],
    categoryStats: [],
  });
  const [newsletterData, setNewsletterData] = useState<{
    stats: { totalActive: number; fromSignup: number; fromFooter: number; verifiedSellers: number };
    subscribers: any[];
    campaigns: any[];
    hotDeals: any[];
    availableAds: any[];
  }>({
    stats: { totalActive: 0, fromSignup: 0, fromFooter: 0, verifiedSellers: 0 },
    subscribers: [],
    campaigns: [],
    hotDeals: [],
    availableAds: [],
  });
  const [selectedCampaignDeals, setSelectedCampaignDeals] = useState<any[]>([]);
  const [adToAddId, setAdToAddId] = useState('');
  const [editableRecipients, setEditableRecipients] = useState<string[]>([]);
  const [newRecipientInput, setNewRecipientInput] = useState('');
  const [saveNewToDb, setSaveNewToDb] = useState(true);
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [campaignSubject, setCampaignSubject] = useState("This Week's Hot Deals on ji.africa");
  const [campaignIntro, setCampaignIntro] = useState(
    "Hello from ji.africa!\n\nHere are the top trending and verified deals across Nigeria this week. Tap any item below to message the seller directly on WhatsApp or pay safely with JI Trust Escrow:"
  );
  const [campaignSegment, setCampaignSegment] = useState<'all' | 'verified_sellers' | 'buyers'>('all');
  const campaignSegmentRef = useRef<'all' | 'verified_sellers' | 'buyers'>('all');
  const [includeHotDeals, setIncludeHotDeals] = useState(true);
  const [testRecipientEmail, setTestRecipientEmail] = useState('');
  const [sendingCampaign, setSendingCampaign] = useState(false);

  const computeSegmentEmails = useCallback(
    (subs: any[], seg: 'all' | 'verified_sellers' | 'buyers') => {
      const active = (subs || []).filter((s) => s.is_active !== false);
      if (seg === 'verified_sellers') {
        return active.filter((s) => Boolean(s.is_verified_seller)).map((s) => String(s.email).toLowerCase());
      }
      if (seg === 'buyers') {
        return active.filter((s) => !s.is_verified_seller).map((s) => String(s.email).toLowerCase());
      }
      return active.map((s) => String(s.email).toLowerCase());
    },
    []
  );
  const [trustOrders, setTrustOrders] = useState<any[]>([]);
  const [trustSellers, setTrustSellers] = useState<any[]>([]);
  const [adminReviews, setAdminReviews] = useState<any[]>([]);
  const [feedbackSummary, setFeedbackSummary] = useState({ total: 0, newCount: 0 });
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [usersSearching, setUsersSearching] = useState(false);
  const [inspectChatTarget, setInspectChatTarget] = useState<DisputeChatTarget | null>(null);
  const [trustRefInput, setTrustRefInput] = useState('');
  const [toast, setToast] = useState('');

  // Stats
  const [stats, setStats] = useState<{
    totalUsers: number;
    verifiedSellers: number;
    totalAds: number;
    flaggedAds: number;
    publishedPosts: number;
    unreadMessages: number;
    openReports: number;
    featuredAdsCount: number;
    trustOrdersCount: number;
    openBuyerRequestsCount: number;
    reviewsCount: number;
    openFeedbackCount: number;
    newsletterSubscribersCount: number;
    chatQuotesCount: number;
    openChatReportsCount: number;
    pendingCollabCount: number;
    pendingKycCount: number;
    categoriesCount?: number;
    dropshipPendingCount?: number;
    dropshipLiveCount?: number;
    dropshipActiveOrdersCount?: number;
    engagement?: {
      onlineNow: number;
      activeUsers24h: number;
      activeUsers7d: number;
      activeUsers30d: number;
      sellersOnlineNow: number;
      activeSellers24h: number;
      activeSellers7d: number;
      totalAdViews: number;
      liveAds: number;
      totalSaves: number;
      totalOffers: number;
      totalCallbacks: number;
      totalChatThreads: number;
      repliedChatThreads: number;
      platformReplyRatePct: number | null;
      platformAvgResponseMinutes: number | null;
      platformResponseTimeLabel: string | null;
      messagesLast7d: number;
    } | null;
  }>({
    totalUsers: 0,
    verifiedSellers: 0,
    totalAds: 0,
    flaggedAds: 0,
    publishedPosts: 0,
    unreadMessages: 0,
    openReports: 0,
    featuredAdsCount: 0,
    trustOrdersCount: 0,
    openBuyerRequestsCount: 0,
    reviewsCount: 0,
    openFeedbackCount: 0,
    newsletterSubscribersCount: 0,
    chatQuotesCount: 0,
    openChatReportsCount: 0,
    pendingCollabCount: 0,
    pendingKycCount: 0,
    engagement: null,
  });

  // Moderation State
  const [ads, setAds] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [chatReports, setChatReports] = useState<any[]>([]);
  const [moderationKeywordsText, setModerationKeywordsText] = useState('');
  const [savingKeywords, setSavingKeywords] = useState(false);
  const [restoringDefaultCats, setRestoringDefaultCats] = useState(false);
  const [adFilter, setAdFilter] = useState<'all' | 'Flagged' | 'Available' | 'Rejected'>('all');
  const [adSearch, setAdSearch] = useState('');
  const [adCategoryFilter, setAdCategoryFilter] = useState('all');
  const [adPage, setAdPage] = useState(1);
  const [pendingTrustAction, setPendingTrustAction] = useState<{
    order: any;
    action: 'release_to_seller' | 'refund_buyer' | 'mark_paid_out' | 'mark_refund_sent';
  } | null>(null);
  const [resolvingTrustModal, setResolvingTrustModal] = useState(false);

  // Users & KYC State
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [kycFilter, setKycFilter] = useState<"all" | "pending" | "verified" | "staff" | "suspended">("all");
  const [reviewUser, setReviewUser] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [reviewActionLoading, setReviewActionLoading] = useState(false);

  // 4-Level Categories Governance State
  const [categories, setCategories] = useState<any[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('layers');
  const [creatingCat, setCreatingCat] = useState(false);
  const [expandedCatIds, setExpandedCatIds] = useState<Record<number, boolean>>({});
  const [addingNodeTarget, setAddingNodeTarget] = useState<{
    catId: number;
    path: string[];
    label: string;
  } | null>(null);
  const [newNodeName, setNewNodeName] = useState('');
  const [savingNode, setSavingNode] = useState(false);
  const [renamingTarget, setRenamingTarget] = useState<{
    catId: number;
    path: string[];
    currentName: string;
  } | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [savingRename, setSavingRename] = useState(false);
  const [draggedCatIdx, setDraggedCatIdx] = useState<number | null>(null);
  const [dragOverCatIdx, setDragOverCatIdx] = useState<number | null>(null);
  const [savingCatDrag, setSavingCatDrag] = useState(false);

  // Blog CMS State
  const [posts, setPosts] = useState<any[]>([]);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [showBlogEditor, setShowBlogEditor] = useState(false);
  const [blogForm, setBlogForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    seo_title: '',
    seo_description: '',
    seo_keywords: '',
    status: 'published',
    publish_at: '',
  });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [savingPost, setSavingPost] = useState(false);

  // Contact Messages State
  const [messages, setMessages] = useState<any[]>([]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }, []);

  const handleFeaturedCountChange = useCallback((count: number) => {
    setStats((prev) =>
      prev.featuredAdsCount === count ? prev : { ...prev, featuredAdsCount: count }
    );
  }, []);

  const getAuthHeaders = useCallback(() => ({
    Authorization: `Bearer ${localStorage.getItem('ji_token') || ''}`,
  }), []);

  useEffect(() => {
    campaignSegmentRef.current = campaignSegment;
  }, [campaignSegment]);

  const accessRef = useRef<AdminAccessInfo | null>(null);
  const tabCacheTimeRef = useRef<Record<string, number>>({});
  const activeTabRef = useRef(activeTab);
  const adFilterRef = useRef(adFilter);
  const usersAbortRef = useRef<AbortController | null>(null);
  const initialBootDoneRef = useRef(false);
  const keywordsLoadedRef = useRef(false);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    adFilterRef.current = adFilter;
  }, [adFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedUserSearch(userSearch);
    }, 220);
    return () => clearTimeout(t);
  }, [userSearch]);

  const refreshStats = useCallback(
    async (fresh = false) => {
      try {
        const res = await fetch(`${API_URL}/admin/stats${fresh ? '?fresh=1' : ''}`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) setStats(await res.json());
      } catch {}
    },
    [getAuthHeaders]
  );

  const fetchTabData = useCallback(
    async (
      tabToFetch: string,
      opts: { force?: boolean; access?: AdminAccessInfo | null; statusFilter?: string; search?: string; kyc?: string } = {}
    ) => {
      const currentAccess = opts.access !== undefined ? opts.access : accessRef.current;
      const can = (perm: string) => (!currentAccess ? true : canPerm(currentAccess, perm));
      const headers = getAuthHeaders();

      // Self-managed tabs fetch inside their own component
      if (['featured', 'cms', 'media', 'branding', 'audit', 'automation'].includes(tabToFetch)) {
        return;
      }

      const cacheKey =
        tabToFetch === 'moderation'
          ? `moderation:${opts.statusFilter || adFilterRef.current}`
          : tabToFetch;
      const lastFetched = tabCacheTimeRef.current[cacheKey] || 0;
      const isFreshEnough = Date.now() - lastFetched < 30_000;

      if (!opts.force && isFreshEnough) {
        return;
      }

      const showInlineSpinner = lastFetched === 0;
      if (showInlineSpinner) setTabLoading(true);

      try {
        const freshQ = opts.force ? 'fresh=1' : '';
        if (tabToFetch === 'moderation' && can('ads.moderate')) {
          const st = opts.statusFilter || adFilterRef.current;
          const [adsRes, chatRepRes, kwRes] = await Promise.all([
            fetch(`${API_URL}/admin/ads?status=${encodeURIComponent(st)}`, { headers }),
            fetch(`${API_URL}/chat/admin/reports`, { headers }),
            can('keywords.manage') && !keywordsLoadedRef.current
              ? fetch(`${API_URL}/admin/moderation/keywords`, { headers }).catch(() => null)
              : Promise.resolve(null),
          ]);
          if (adsRes.ok) {
            const d = await adsRes.json();
            setAds(d.ads || []);
            setReports(d.reports || []);
          }
          if (chatRepRes.ok) {
            const cr = await chatRepRes.json();
            setChatReports(cr.reports || []);
          }
          if (kwRes && kwRes.ok) {
            const kwData = await kwRes.json().catch(() => ({}));
            if (Array.isArray(kwData.keywords)) {
              keywordsLoadedRef.current = true;
              setModerationKeywordsText(kwData.keywords.join(', '));
            }
          }
        } else if (tabToFetch === 'users' && can('users.view')) {
          const qs = new URLSearchParams();
          if (opts.search) qs.set('search', opts.search);
          if (opts.kyc && opts.kyc !== 'all') qs.set('filter', opts.kyc);
          if (opts.force) qs.set('fresh', '1');
          const qStr = qs.toString();
          const usersRes = await fetch(`${API_URL}/admin/users${qStr ? `?${qStr}` : ''}`, { headers });
          if (usersRes.ok) setUsers(await usersRes.json());
        } else if (tabToFetch === 'categories' && can('categories.view')) {
          const catsRes = await fetch(`${API_URL}/admin/categories${freshQ ? `?${freshQ}` : ''}`, { headers });
          if (catsRes.ok) setCategories(await catsRes.json());
        } else if (tabToFetch === 'blog' && can('blog.view')) {
          const blogRes = await fetch(`${API_URL}/admin/blog`, { headers });
          if (blogRes.ok) setPosts(await blogRes.json());
        } else if (tabToFetch === 'messages' && can('messages.view')) {
          const msgRes = await fetch(`${API_URL}/admin/messages`, { headers });
          if (msgRes.ok) setMessages(await msgRes.json());
        } else if (tabToFetch === 'reviews' && can('reviews.moderate')) {
          const revRes = await fetch(`${API_URL}/admin/reviews`, { headers });
          if (revRes.ok) setAdminReviews(await revRes.json());
        } else if (tabToFetch === 'trust' && can('trust.view')) {
          const trustRes = await fetch(`${API_URL}/admin/trust`, { headers });
          if (trustRes.ok) {
            const tJson = await trustRes.json();
            setTrustOrders(tJson.orders || []);
            setTrustSellers(tJson.enrolledSellers || []);
          }
        } else if (tabToFetch === 'requests' && can('requests.view')) {
          const reqRes = await fetch(`${API_URL}/buyer-requests/admin/all`, { headers });
          if (reqRes.ok) {
            const rJson = await reqRes.json();
            setAdminBuyerRequests(rJson.requests || []);
          }
        } else if (tabToFetch === 'intelligence' && can('intelligence.view')) {
          const intelRes = await fetch(`${API_URL}/admin/intelligence${freshQ ? `?${freshQ}` : ''}`, { headers });
          if (intelRes.ok) {
            const intelJson = await intelRes.json();
            setMarketIntel(intelJson || {});
          }
        } else if (tabToFetch === 'chat-quotes' && can('chat.quotes_audit')) {
          const chatQuotesRes = await fetch(`${API_URL}/chat/admin/quotes`, { headers });
          if (chatQuotesRes.ok) {
            const cqJson = await chatQuotesRes.json();
            setAdminChatQuotes(cqJson.quotes || []);
          }
        } else if (tabToFetch === 'feedback' && can('feedback.view')) {
          const feedbackRes = await fetch(`${API_URL}/feedback/admin`, { headers }).catch(() => null);
          if (feedbackRes?.ok) {
            const fbJson = await feedbackRes.json().catch(() => ({}));
            const s = fbJson.summary || {};
            setFeedbackSummary({
              total: Number(s.total || 0),
              newCount: Number(s.newCount || 0),
            });
          }
        } else if (tabToFetch === 'newsletter' && can('newsletter.view')) {
          const newsRes = await fetch(`${API_URL}/newsletter/admin/overview`, { headers });
          if (newsRes.ok) {
            const nJson = await newsRes.json();
            const subs = nJson.subscribers || [];
            const deals = nJson.hotDeals || [];
            setNewsletterData({
              stats: nJson.stats || { totalActive: 0, fromSignup: 0, fromFooter: 0, verifiedSellers: 0 },
              subscribers: subs,
              campaigns: nJson.campaigns || [],
              hotDeals: deals,
              availableAds: nJson.availableAds || deals,
            });
            setSelectedCampaignDeals((prev) => (prev.length > 0 ? prev : deals));
            setEditableRecipients(computeSegmentEmails(subs, campaignSegmentRef.current));
          }
        }
        tabCacheTimeRef.current[cacheKey] = Date.now();
      } catch (err) {
        console.error('Admin tab load error:', err);
      } finally {
        if (showInlineSpinner) setTabLoading(false);
      }
    },
    [computeSegmentEmails, getAuthHeaders]
  );

  // Mutation helper: refreshes ONLY the active (or specified) tab + stats in parallel (never /admin/me!)
  const loadAdminData = useCallback(
    async (targetTab?: string) => {
      const tab = targetTab || activeTabRef.current;
      await Promise.all([
        fetchTabData(tab, { force: true }),
        refreshStats(true),
      ]);
    },
    [fetchTabData, refreshStats]
  );

  // One-time initial boot: verify admin session + fetch stats + fetch initial tab IN PARALLEL
  useEffect(() => {
    if (initialBootDoneRef.current) return;
    initialBootDoneRef.current = true;

    const token = localStorage.getItem('ji_token');
    const rawUser = localStorage.getItem('ji_user');
    if (!token || !rawUser) {
      router.push('/login?redirect=%2Fdashboard%2Fadmin');
      return;
    }

    try {
      const parsedUser = JSON.parse(rawUser);
      if (!['super_admin', 'admin', 'moderator', 'country_manager'].includes(parsedUser.role)) {
        router.push('/dashboard/seller');
        return;
      }
    } catch {
      router.push('/login?redirect=%2Fdashboard%2Fadmin');
      return;
    }

    let initialTab: typeof activeTab = 'moderation';
    let openNewBlog = false;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get('tab');
      if (tabParam === 'reports') {
        initialTab = 'moderation';
      } else if (
        tabParam &&
        ['moderation', 'featured', 'dropship', 'cms', 'media', 'users', 'trust', 'chat-quotes', 'intelligence', 'reviews', 'categories', 'blog', 'messages', 'requests', 'newsletter', 'branding', 'feedback', 'audit', 'automation'].includes(tabParam)
      ) {
        initialTab = tabParam as typeof activeTab;
      }
      if (sp.get('new') === '1') {
        initialTab = 'blog';
        openNewBlog = true;
      }
    }

    activeTabRef.current = initialTab;
    const headers = getAuthHeaders();
    (async () => {
      try {
        // Fire /admin/me, /admin/stats, AND initial tab data in ONE parallel roundtrip!
        const [meRes, statsRes] = await Promise.all([
          fetch(`${API_URL}/admin/me`, { headers }),
          fetch(`${API_URL}/admin/stats`, { headers }),
          fetchTabData(initialTab, { force: true }),
        ]);

        if (meRes.status === 401 || meRes.status === 403) {
          router.push('/dashboard/seller');
          return;
        }
        if (meRes.ok) {
          const accessJson = (await meRes.json()) as AdminAccessInfo;
          accessRef.current = accessJson;
          setAdminAccess(accessJson);
        }
        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
        if (initialTab !== 'moderation') {
          setActiveTab(initialTab);
        }
        if (openNewBlog) {
          setShowBlogEditor(true);
        }
      } catch (err) {
        console.error('Admin boot error:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [router, getAuthHeaders, fetchTabData]);

  // Fast tab switching: ONLY fetches the newly selected tab if not cached (0 extra /me or /stats calls!)
  useEffect(() => {
    if (loading) return;
    void fetchTabData(activeTab);
  }, [activeTab, loading, fetchTabData]);

  // Ad moderation filter switch: ONLY refreshes ads list
  useEffect(() => {
    if (loading || activeTab !== 'moderation') return;
    void fetchTabData('moderation', { statusFilter: adFilter });
  }, [adFilter, activeTab, loading, fetchTabData]);

  // Lightweight background server search for Users & KYC (never blocks typing or re-fetches /me or /stats!)
  useEffect(() => {
    if (loading || activeTab !== 'users') return;
    const trimmed = debouncedUserSearch.trim();
    const isDefaultUnfiltered = !trimmed && kycFilter === 'all';
    if (isDefaultUnfiltered && users.length > 0 && (tabCacheTimeRef.current.users || 0) > 0) {
      return;
    }

    if (usersAbortRef.current) {
      usersAbortRef.current.abort();
    }
    const controller = new AbortController();
    usersAbortRef.current = controller;
    setUsersSearching(true);

    const qs = new URLSearchParams();
    if (trimmed) qs.set('search', trimmed);
    if (kycFilter !== 'all') qs.set('filter', kycFilter);
    const qStr = qs.toString();

    fetch(`${API_URL}/admin/users${qStr ? `?${qStr}` : ''}`, {
      headers: getAuthHeaders(),
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data)) {
          setUsers(data);
          if (isDefaultUnfiltered) {
            tabCacheTimeRef.current.users = Date.now();
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (usersAbortRef.current === controller) {
          setUsersSearching(false);
        }
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedUserSearch, kycFilter, activeTab, loading]);

  // Instant 0ms client-side filtering of loaded users as the admin types
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (kycFilter === 'pending' && u.kyc_status !== 'pending') return false;
      if (kycFilter === 'verified' && !u.is_verified) return false;
      if (
        kycFilter === 'staff' &&
        !['super_admin', 'admin', 'moderator', 'country_manager'].includes(u.role)
      ) {
        return false;
      }
      if (kycFilter === 'suspended' && !u.is_suspended) return false;
      if (!q) return true;
      return (
        String(u.full_name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.shop_name || '').toLowerCase().includes(q) ||
        String(u.username || '').toLowerCase().includes(q) ||
        String(u.phone || '').toLowerCase().includes(q)
      );
    });
  }, [users, kycFilter, userSearch]);

  const handleSaveModerationKeywords = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingKeywords) return;
    setSavingKeywords(true);
    try {
      const list = moderationKeywordsText
        .split(/[\n,]+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length >= 2);
      const res = await fetch(`${API_URL}/admin/moderation/keywords`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ keywords: list }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (Array.isArray(data.keywords)) {
          setModerationKeywordsText(data.keywords.join(', '));
        }
        notify(data.message || 'Sensitive moderation keywords saved!');
      } else {
        notify(data.error || 'Could not update moderation keywords.');
      }
    } catch {
      notify('Network error updating moderation keywords.');
    } finally {
      setSavingKeywords(false);
    }
  };

  const handleRestoreDefaultCategories = async () => {
    if (restoringDefaultCats) return;
    setRestoringDefaultCats(true);
    try {
      const res = await fetch(`${API_URL}/admin/categories/restore-defaults`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || 'Default categories restored!');
        loadAdminData('categories');
      } else {
        notify(data.error || 'Could not restore default categories.');
      }
    } catch {
      notify('Network error restoring categories.');
    } finally {
      setRestoringDefaultCats(false);
    }
  };

  // Category Tree Handlers
  const handleCreateMainCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || creatingCat) return;
    setCreatingCat(true);
    try {
      const res = await fetch(`${API_URL}/admin/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ name: newCatName.trim(), icon: newCatIcon }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Category "${newCatName.trim()}" added!`);
        setNewCatName('');
        if (data.category?.id) {
          setExpandedCatIds((prev) => ({ ...prev, [data.category.id]: true }));
        }
        loadAdminData();
      } else {
        notify(data.error || 'Could not add category');
      }
    } catch {
      notify('Network error creating category');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleDeleteMainCategory = async (cat: any) => {
    if (!confirm(`Delete main category "${cat.name}" and all its subcategories?`)) return;
    try {
      const res = await fetch(`${API_URL}/admin/categories/${cat.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify(`Deleted category "${cat.name}"`);
        loadAdminData();
      } else {
        const d = await res.json();
        notify(d.error || 'Could not delete category');
      }
    } catch {
      notify('Network error deleting category');
    }
  };

  const handleAddSubNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingNodeTarget || !newNodeName.trim() || savingNode) return;
    setSavingNode(true);
    try {
      const res = await fetch(`${API_URL}/admin/categories/${addingNodeTarget.catId}/nodes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          path: addingNodeTarget.path,
          name: newNodeName.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Added "${newNodeName.trim()}"`);
        setExpandedCatIds((prev) => ({ ...prev, [addingNodeTarget.catId]: true }));
        setNewNodeName('');
        setAddingNodeTarget(null);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        else loadAdminData('categories');
      } else {
        notify(data.error || 'Failed to add subcategory');
      }
    } catch {
      notify('Network error adding subcategory');
    } finally {
      setSavingNode(false);
    }
  };

  const handleCommitRename = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!renamingTarget || savingRename) return;
    const nextName = renameValue.trim();
    if (!nextName) {
      notify('Please enter a name.');
      return;
    }
    if (nextName === renamingTarget.currentName) {
      setRenamingTarget(null);
      setRenameValue('');
      return;
    }

    setSavingRename(true);
    try {
      const isMainCategory = renamingTarget.path.length === 0;
      const url = isMainCategory
        ? `${API_URL}/admin/categories/${renamingTarget.catId}`
        : `${API_URL}/admin/categories/${renamingTarget.catId}/nodes`;
      const payload = isMainCategory
        ? { name: nextName }
        : { path: renamingTarget.path, newName: nextName };

      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || `Renamed to "${nextName}"`);
        setRenamingTarget(null);
        setRenameValue('');
        if (Array.isArray(data.categories)) setCategories(data.categories);
        else loadAdminData('categories');
      } else {
        notify(data.error || 'Could not rename item');
      }
    } catch {
      notify('Network error saving rename');
    } finally {
      setSavingRename(false);
    }
  };

  const handleCommitCategoryDrop = async (fromIdx: number | null, toIdx: number | null) => {
    setDraggedCatIdx(null);
    setDragOverCatIdx(null);
    if (
      fromIdx === null ||
      toIdx === null ||
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= categories.length ||
      toIdx >= categories.length ||
      savingCatDrag
    ) {
      return;
    }

    const previousOrder = categories;
    const reordered = [...categories];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setCategories(reordered);
    setSavingCatDrag(true);

    try {
      const res = await fetch(`${API_URL}/admin/categories/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          orderedIds: reordered.map((c) => c.id),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Moved "${moved.name}" to #${toIdx + 1}`);
        if (Array.isArray(data.categories)) setCategories(data.categories);
      } else {
        setCategories(previousOrder);
        notify(data.error || 'Could not save category order');
      }
    } catch {
      setCategories(previousOrder);
      notify('Network error saving category order');
    } finally {
      setSavingCatDrag(false);
    }
  };

  const handleDeleteSubNode = async (catId: number, path: string[]) => {
    const targetName = path[path.length - 1];
    if (!confirm(`Remove "${targetName}" and any nested items inside it?`)) return;
    try {
      const res = await fetch(`${API_URL}/admin/categories/${catId}/nodes`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ path }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Removed "${targetName}"`);
        if (Array.isArray(d.categories)) setCategories(d.categories);
        else loadAdminData('categories');
      } else {
        notify(d.error || 'Failed to remove item');
      }
    } catch {
      notify('Network error removing item');
    }
  };

  // Ad Moderation Handlers
  const handleModerateAd = async (adId: number, status: 'Available' | 'Rejected') => {
    try {
      const res = await fetch(`${API_URL}/admin/ads/${adId}/moderate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          status,
          reason: status === 'Rejected' ? 'Rejected by marketplace moderator' : null,
        }),
      });
      if (res.ok) {
        notify(`Ad #${adId} marked as ${status}`);
        loadAdminData();
      }
    } catch {}
  };

  const handleDeleteAd = async (adId: number) => {
    if (!confirm('Permanently delete this listing?')) return;
    try {
      const res = await fetch(`${API_URL}/admin/ads/${adId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify('Ad permanently deleted');
        loadAdminData();
      }
    } catch {}
  };

  const handleResolveReport = async (reportId: number) => {
    try {
      const res = await fetch(`${API_URL}/admin/reports/${reportId}/resolve`, {
        method: 'PUT',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify('Report marked as resolved');
        loadAdminData();
      }
    } catch {}
  };

  // User Verification & Role Handlers
  const handleToggleVerifyUser = async (user: any) => {
    try {
      const res = await fetch(`${API_URL}/admin/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ is_verified: !user.is_verified }),
      });
      if (res.ok) {
        notify(!user.is_verified ? `${user.full_name} verified!` : 'Verification badge removed');
        loadAdminData();
      }
    } catch {}
  };

  const resolveDocUrl = (url: string | null | undefined) => {
    if (!url) return "";
    return url.startsWith("http") ? url : `${API_BASE}${url}`;
  };

  const handleKycDecision = async (user: any, decision: "verified" | "rejected") => {
    setReviewActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          kyc_status: decision,
          kyc_rejection_reason: decision === "rejected" ? (rejectReason.trim() || "Document unclear or invalid") : null,
        }),
      });
      if (res.ok) {
        notify(decision === "verified" ? `${user.full_name} KYC approved & verified!` : `${user.full_name} KYC rejected`);
        setReviewUser(null);
        setRejectReason("");
        loadAdminData();
      }
    } catch {}
    setReviewActionLoading(false);
  };

  const handleModerateReview = async (reviewId: number, status: "published" | "hidden") => {
    try {
      const res = await fetch(`${API_URL}/admin/reviews/${reviewId}/moderate`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        notify(`Review marked as ${status}`);
        loadAdminData();
      }
    } catch {}
  };

  const handleDeleteReview = async (reviewId: number) => {
    try {
      const res = await fetch(`${API_URL}/admin/reviews/${reviewId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify("Review deleted");
        loadAdminData();
      }
    } catch {}
  };

  const handleResolveTrust = async (
    orderId: number,
    action: "release_to_seller" | "mark_paid_out" | "refund_buyer" | "mark_refund_sent",
    referenceNote?: string
  ) => {
    try {
      const refClean = String(referenceNote || "").trim();
      const bodyPayload: Record<string, string> = { action };
      if (action === "mark_paid_out" && refClean) bodyPayload.payout_reference = refClean;
      if (action === "mark_refund_sent" && refClean) bodyPayload.refund_reference = refClean;

      const res = await fetch(`${API_URL}/admin/trust/${orderId}/resolve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || "Escrow updated");
        loadAdminData('trust');
      } else {
        notify(data.error || "Could not update escrow order");
      }
    } catch {
      notify("Network error updating escrow order");
    }
  };

  const handleRoleChange = async (userId: number, role: string) => {
    try {
      const res = await fetch(`${API_URL}/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`User role updated to ${role}`);
        loadAdminData();
      } else {
        notify(data.error || 'Could not update role');
      }
    } catch {}
  };

  const handleToggleSuspendUser = async (user: any) => {
    const nextSuspended = !user.is_suspended;
    let reason = '';
    if (nextSuspended) {
      const input = prompt(`Reason for suspending ${user.full_name || user.email}:`, 'Policy or trust review');
      if (input === null) return;
      reason = input.trim();
    }
    try {
      const res = await fetch(`${API_URL}/admin/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ is_suspended: nextSuspended, suspended_reason: reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(nextSuspended ? `${user.full_name} suspended` : `${user.full_name} reactivated`);
        loadAdminData();
      } else {
        notify(data.error || 'Could not update suspension status');
      }
    } catch {}
  };

  const handleTogglePinCategory = async (cat: any) => {
    try {
      const res = await fetch(`${API_URL}/admin/categories/${cat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ is_pinned: !cat.is_pinned }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(!cat.is_pinned ? `"${cat.name}" pinned to top of Categories` : `Unpinned "${cat.name}"`);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        else loadAdminData('categories');
      } else {
        notify(data.error || 'Could not update pin status');
      }
    } catch {}
  };

  const handleMoveCategoryOrder = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    try {
      const res = await fetch(`${API_URL}/admin/categories/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          categoryId: current.id,
          direction: dir === -1 ? 'up' : 'down',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || 'Category order updated');
        if (Array.isArray(data.categories)) setCategories(data.categories);
        else loadAdminData('categories');
      } else {
        notify(data.error || 'Could not reorder category');
      }
    } catch {}
  };

  const handleClearCategoryManualSlot = async (cat: any) => {
    try {
      const res = await fetch(`${API_URL}/admin/categories/${cat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ manual_order: null }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`"${cat.name}" returned to live auto-popularity sorting`);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        else loadAdminData('categories');
      } else {
        notify(data.error || 'Could not reset category slot');
      }
    } catch {}
  };

  const handleResetAllCategoryOrder = async (clearPins = false) => {
    if (
      !confirm(
        clearPins
          ? 'Reset ALL categories (including pinned ones) back to live auto-popularity sorting?'
          : 'Reset all manually moved categories back to live auto-popularity sorting (keeping pinned categories at top)?'
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`${API_URL}/admin/categories/reset-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ clearPins }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || 'Categories reset to live popularity order');
        if (Array.isArray(data.categories)) setCategories(data.categories);
        else loadAdminData('categories');
      } else {
        notify(data.error || 'Could not reset category order');
      }
    } catch {}
  };

  const handleUploadCategoryThumb = async (catId: number, file: File) => {
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch(`${API_URL}/admin/categories/${catId}/thumbnail`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Category photo updated & published!');
        loadAdminData('categories');
      } else {
        notify(data.error || 'Could not upload category thumbnail');
      }
    } catch {}
  };

  const handleSelectCategoryThumbFromLibrary = async (catId: number, url: string) => {
    try {
      const res = await fetch(`${API_URL}/admin/categories/${catId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ thumbnail_url: url }),
      });
      if (res.ok) {
        notify('Category photo updated from Media Library!');
        loadAdminData('categories');
      }
    } catch {}
  };

  // Out-of-Stock Enforcement Penalty Handler
  const handleEnforceOosPenalty = async (adId: number, penalty: string, label: string) => {
    if (penalty === 'delete_seller') {
      if (!confirm('PERMANENT ACTION: Delete this seller account and ALL their adverts permanently?')) return;
    } else if (penalty === 'delete_ad') {
      if (!confirm('Delete this advert permanently as a penalty?')) return;
    } else if (!confirm(`Apply penalty: ${label}?`)) {
      return;
    }
    try {
      const res = await fetch(`${API_URL}/admin/ads/${adId}/enforce`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ penalty }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data.message || 'Penalty applied');
        loadAdminData();
      } else {
        notify(data.error || 'Failed to apply penalty');
      }
    } catch {
      notify('Network error applying penalty');
    }
  };

  // Blog CMS Handlers (with idempotency key & ref lock to prevent duplicate posts on slow networks)
  const savingPostRef = useRef(false);
  const blogIdempotencyKeyRef = useRef<string>('');

  const createBlogIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `blog_${crypto.randomUUID()}`;
    }
    return `blog_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  };

  const openNewPostEditor = () => {
    blogIdempotencyKeyRef.current = createBlogIdempotencyKey();
    setEditingPost(null);
    setCoverFile(null);
    setBlogForm({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      seo_title: '',
      seo_description: '',
      seo_keywords: '',
      status: 'published',
      publish_at: '',
    });
    setShowBlogEditor(true);
  };

  const openEditPostEditor = (post: any) => {
    blogIdempotencyKeyRef.current = createBlogIdempotencyKey();
    setEditingPost(post);
    setCoverFile(null);
    const localPublishVal = post.publish_at
      ? new Date(new Date(post.publish_at).getTime() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16)
      : '';
    setBlogForm({
      title: post.title || '',
      slug: post.slug || '',
      excerpt: post.excerpt || '',
      content: post.content || '',
      seo_title: post.seo_title || '',
      seo_description: post.seo_description || '',
      seo_keywords: post.seo_keywords || '',
      status: post.status || 'published',
      publish_at: localPublishVal,
    });
    setShowBlogEditor(true);
  };

  const handleSaveBlogPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPostRef.current || savingPost) return;
    if (!blogForm.content.replace(/<[^>]*>/g, '').trim()) {
      notify('Please write your article content before publishing.');
      return;
    }

    savingPostRef.current = true;
    setSavingPost(true);

    if (!blogIdempotencyKeyRef.current) {
      blogIdempotencyKeyRef.current = createBlogIdempotencyKey();
    }
    const idempotencyKey = blogIdempotencyKeyRef.current;

    const formData = new FormData();
    formData.append('title', blogForm.title);
    if (blogForm.slug) formData.append('slug', blogForm.slug);
    formData.append('excerpt', blogForm.excerpt);
    formData.append('content', blogForm.content);
    formData.append('seo_title', blogForm.seo_title);
    formData.append('seo_description', blogForm.seo_description);
    formData.append('seo_keywords', blogForm.seo_keywords);
    formData.append('status', blogForm.status);
    if (blogForm.status === 'scheduled' && blogForm.publish_at) {
      formData.append('publish_at', new Date(blogForm.publish_at).toISOString());
    }
    formData.append('idempotency_key', idempotencyKey);
    if (coverFile) formData.append('cover_image', coverFile);

    try {
      const url = editingPost
        ? `${API_URL}/admin/blog/${editingPost.id}`
        : `${API_URL}/admin/blog`;
      const method = editingPost ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          ...getAuthHeaders(),
          'X-Idempotency-Key': idempotencyKey,
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        blogIdempotencyKeyRef.current = createBlogIdempotencyKey();
        notify(
          data.deduplicated
            ? 'Article already saved (duplicate prevented).'
            : editingPost
            ? 'Article updated!'
            : 'Article published!'
        );
        setShowBlogEditor(false);
        loadAdminData();
      } else {
        notify(data.error || 'Failed to save article');
      }
    } catch {
      notify('Server error saving article. You can safely retry without creating duplicates.');
    } finally {
      savingPostRef.current = false;
      setSavingPost(false);
    }
  };

  const handlePublishScheduledNow = async (post: any) => {
    if (!confirm(`Publish "${post.title}" immediately?`)) return;
    try {
      const formData = new FormData();
      formData.append('status', 'published');
      const res = await fetch(`${API_URL}/admin/blog/${post.id}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'X-Idempotency-Key': createBlogIdempotencyKey(),
        },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Article published live!');
        loadAdminData();
      } else {
        notify(data.error || 'Failed to publish article');
      }
    } catch {
      notify('Network error publishing article.');
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!confirm('Delete this blog article permanently?')) return;
    try {
      const res = await fetch(`${API_URL}/admin/blog/${postId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify('Article deleted');
        loadAdminData();
      }
    } catch {}
  };

  // Contact Message Handler
  const handleMarkMessageRead = async (msgId: number) => {
    try {
      const res = await fetch(`${API_URL}/admin/messages/${msgId}/read`, {
        method: 'PUT',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify('Marked as read');
        loadAdminData();
      }
    } catch {}
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto pb-16 space-y-6 animate-pulse">
        <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-gray-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="h-3.5 w-36 bg-gray-100 dark:bg-neutral-800 rounded" />
            <div className="h-7 w-72 max-w-full bg-gray-200 dark:bg-neutral-800 rounded-lg" />
            <div className="h-3.5 w-96 max-w-full bg-gray-100 dark:bg-neutral-800/70 rounded" />
          </div>
          <div className="h-10 w-36 bg-gray-100 dark:bg-neutral-800 rounded-xl shrink-0" />
        </div>
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-gray-200 dark:border-neutral-800 space-y-3">
          <div className="h-4 w-56 bg-gray-200 dark:bg-neutral-800 rounded" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-gray-100 dark:bg-neutral-800/80 border border-gray-200/60 dark:border-neutral-800" />
            ))}
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-gray-200 dark:border-neutral-800 space-y-3">
          <div className="h-3.5 w-40 bg-gray-200 dark:bg-neutral-800 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <div key={n} className="h-20 rounded-xl bg-gray-100 dark:bg-neutral-800/80 border border-gray-200/60 dark:border-neutral-800" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-16 space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-brand-orange" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Link
              href="/dashboard/seller"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand-orange"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Seller Dashboard
            </Link>
            {adminAccess && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${getRoleBadgeMeta(adminAccess.normalizedRole).className}`}
              >
                {getRoleBadgeMeta(adminAccess.normalizedRole).label}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-brand-orange" />
            Admin Governance &amp; Full CMS
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            3-tier role-based operations: moderate listings, verify seller KYC, edit site pages &amp; hero banners, and track audit activity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/blog"
            className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Public Blog
          </Link>
        </div>
      </div>

      {/* Live User & Seller Engagement Pulse */}
      {stats.engagement && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[11px] font-black uppercase tracking-wider text-gray-700">
                Live User &amp; Seller Engagement Metrics
              </p>
            </div>
            <span className="text-[11px] font-semibold text-gray-400">
              {stats.engagement.liveAds.toLocaleString()} live ads &bull; {stats.engagement.totalChatThreads.toLocaleString()} chat threads
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700">
                <span>Online Now (5m)</span>
                <Activity className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-emerald-900 dark:text-emerald-100 mt-1">
                {stats.engagement.onlineNow.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700/90 mt-0.5">
                {stats.engagement.sellersOnlineNow.toLocaleString()} active sellers online
              </p>
            </div>

            <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-blue-700">
                <span>Active Users (24h)</span>
                <Users className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-blue-950 dark:text-blue-100 mt-1">
                {stats.engagement.activeUsers24h.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-blue-700/90 mt-0.5">
                7d: {stats.engagement.activeUsers7d.toLocaleString()} &bull; 30d: {stats.engagement.activeUsers30d.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl bg-orange-50/70 border border-orange-200/80 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-brand-orange">
                <span>Active Sellers (24h)</span>
                <Package className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-gray-900 mt-1">
                {stats.engagement.activeSellers24h.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-gray-600 mt-0.5">
                7d active sellers: {stats.engagement.activeSellers7d.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl bg-purple-50/70 dark:bg-purple-950/50 border border-purple-200/80 dark:border-purple-800/60 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-purple-700 dark:text-purple-300">
                <span>Avg Seller Reply</span>
                <Clock className="w-3.5 h-3.5" />
              </div>
              <p className="text-lg font-black text-purple-950 dark:text-purple-100 mt-1 truncate">
                {stats.engagement.platformAvgResponseMinutes !== null
                  ? stats.engagement.platformAvgResponseMinutes <= 5
                    ? '<5 mins'
                    : stats.engagement.platformAvgResponseMinutes < 60
                    ? `~${stats.engagement.platformAvgResponseMinutes} mins`
                    : `~${Math.round(stats.engagement.platformAvgResponseMinutes / 60)} hrs`
                  : 'No data yet'}
              </p>
              <p className="text-[11px] font-semibold text-purple-700/90 dark:text-purple-300/90 mt-0.5">
                {stats.engagement.platformReplyRatePct !== null
                  ? `${stats.engagement.platformReplyRatePct}% reply rate`
                  : 'Awaiting replies'}{' '}
                &bull; {stats.engagement.messagesLast7d.toLocaleString()} msgs (7d)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-gray-100 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 border border-gray-100">
              <span className="text-gray-500 font-semibold flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-gray-400" /> Ad Views
              </span>
              <span className="font-black text-gray-900">
                {stats.engagement.totalAdViews.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 border border-gray-100">
              <span className="text-gray-500 font-semibold flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-500" /> Saves
              </span>
              <span className="font-black text-gray-900">
                {stats.engagement.totalSaves.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 border border-gray-100">
              <span className="text-gray-500 font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Price Offers
              </span>
              <span className="font-black text-gray-900">
                {stats.engagement.totalOffers.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 border border-gray-100">
              <span className="text-gray-500 font-semibold flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> Callbacks
              </span>
              <span className="font-black text-gray-900">
                {stats.engagement.totalCallbacks.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Grouped Clickable Command Overview (4 Clear Sections, Real Live Counts) */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-black uppercase tracking-wider text-gray-500">
            Command Overview — Tap any card to open section
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadAdminData(activeTab)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-orange-50 text-gray-600 hover:text-brand-orange text-[11px] font-bold transition cursor-pointer"
              title="Refresh live counts and current section"
            >
              <RotateCcw className={`w-3 h-3 ${tabLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <span className="text-[11px] font-bold text-gray-400">
              {adminAccess ? `Tier ${adminAccess.tier} Access` : 'Loading access...'}
            </span>
          </div>
        </div>

        {(
          [
            {
              group: 'Operations & Moderation',
              tiles: [
                {
                  key: 'moderation' as const,
                  perm: 'ads.moderate',
                  label: 'Ad Moderation',
                  value: stats.totalAds || ads.length,
                  sub:
                    stats.flaggedAds + stats.openReports + (stats.openChatReportsCount || 0) > 0
                      ? `${stats.flaggedAds + stats.openReports + (stats.openChatReportsCount || 0)} pending attention`
                      : 'All listings clean',
                  subAlert: stats.flaggedAds + stats.openReports + (stats.openChatReportsCount || 0) > 0,
                  valueColor: 'text-gray-900',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Package className="w-4 h-4" />,
                },
                {
                  key: 'featured' as const,
                  perm: 'featured.manage',
                  label: 'Featured Ads',
                  value: stats.featuredAdsCount || 0,
                  sub:
                    (stats.pendingCollabCount || 0) > 0
                      ? `${stats.pendingCollabCount} collab request(s)`
                      : 'Homepage strip & priority',
                  subAlert: (stats.pendingCollabCount || 0) > 0,
                  valueColor: 'text-amber-600',
                  activeBg: 'bg-amber-500 text-white border-amber-500',
                  icon: <Star className="w-4 h-4" />,
                },
                {
                  key: 'dropship' as const,
                  perm: 'dropship.view',
                  label: 'Dropship Studio',
                  value: stats.dropshipLiveCount || 0,
                  sub:
                    (stats.dropshipPendingCount || 0) > 0
                      ? `${stats.dropshipPendingCount} awaiting approval`
                      : (stats.dropshipActiveOrdersCount || 0) > 0
                      ? `${stats.dropshipActiveOrdersCount} active order(s)`
                      : 'JI Global • CJ & CSV',
                  subAlert: (stats.dropshipPendingCount || 0) > 0,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Globe className="w-4 h-4" />,
                },
                {
                  key: 'requests' as const,
                  perm: 'requests.view',
                  label: 'Buyer Requests',
                  value: stats.openBuyerRequestsCount || adminBuyerRequests.length,
                  sub: 'Open buyer leads',
                  subAlert: false,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Megaphone className="w-4 h-4" />,
                },
                {
                  key: 'messages' as const,
                  perm: 'messages.view',
                  label: 'Contact Inbox',
                  value: stats.unreadMessages,
                  sub: 'Unread messages',
                  subAlert: stats.unreadMessages > 0,
                  valueColor: 'text-emerald-600',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Mail className="w-4 h-4" />,
                },
              ],
            },
            {
              group: 'Trust, Safety & Users',
              tiles: [
                {
                  key: 'users' as const,
                  perm: 'users.view',
                  label: 'Users & KYC',
                  value: stats.totalUsers || users.length,
                  sub:
                    (stats.pendingKycCount || 0) > 0
                      ? `${stats.pendingKycCount} pending KYC • ${stats.verifiedSellers} verified`
                      : `${stats.verifiedSellers} verified sellers`,
                  subAlert: (stats.pendingKycCount || 0) > 0,
                  valueColor: 'text-blue-600',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Users className="w-4 h-4" />,
                },
                {
                  key: 'trust' as const,
                  perm: 'trust.view',
                  label: 'JI Trust Escrow',
                  value: stats.trustOrdersCount || trustOrders.length,
                  sub: 'Escrow orders',
                  subAlert: false,
                  valueColor: 'text-emerald-600',
                  activeBg: 'bg-emerald-700 text-white border-emerald-700',
                  icon: <ShieldCheck className="w-4 h-4" />,
                },
                {
                  key: 'chat-quotes' as const,
                  perm: 'chat.quotes_audit',
                  label: 'Chat Quotes',
                  value: stats.chatQuotesCount || adminChatQuotes.length,
                  sub: '3-way quote audit',
                  subAlert: false,
                  valueColor: 'text-gray-900',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <ShieldCheck className="w-4 h-4" />,
                },
                {
                  key: 'reviews' as const,
                  perm: 'reviews.moderate',
                  label: 'Reviews',
                  value: stats.reviewsCount || adminReviews.length,
                  sub: 'Seller feedback',
                  subAlert: false,
                  valueColor: 'text-gray-900',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <BadgeCheck className="w-4 h-4" />,
                },
              ],
            },
            {
              group: 'Growth & Content',
              tiles: [
                {
                  key: 'cms' as const,
                  perm: 'cms.view',
                  label: 'Site CMS',
                  value: 'Studio',
                  sub: 'Hero, Pages & Footer',
                  subAlert: false,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <LayoutTemplate className="w-4 h-4" />,
                },
                {
                  key: 'blog' as const,
                  perm: 'blog.view',
                  label: 'Blog CMS',
                  value: stats.publishedPosts || posts.length,
                  sub: 'SEO articles',
                  subAlert: false,
                  valueColor: 'text-gray-900',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <FileText className="w-4 h-4" />,
                },
                {
                  key: 'newsletter' as const,
                  perm: 'newsletter.view',
                  label: 'Newsletter',
                  value: stats.newsletterSubscribersCount || newsletterData.stats.totalActive,
                  sub: 'Active subscribers',
                  subAlert: false,
                  valueColor: 'text-gray-900',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Send className="w-4 h-4" />,
                },
                {
                  key: 'feedback' as const,
                  perm: 'feedback.view',
                  label: 'Feedback',
                  value: feedbackSummary.total || stats.openFeedbackCount || 0,
                  sub:
                    (feedbackSummary.newCount || stats.openFeedbackCount || 0) > 0
                      ? `${feedbackSummary.newCount || stats.openFeedbackCount} unread`
                      : 'Surveys & ratings',
                  subAlert: (feedbackSummary.newCount || stats.openFeedbackCount || 0) > 0,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <MessageCircle className="w-4 h-4" />,
                },
                {
                  key: 'intelligence' as const,
                  perm: 'intelligence.view',
                  label: 'Market Intel',
                  value: 'Live',
                  sub: 'Demand & searches',
                  subAlert: false,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Sparkles className="w-4 h-4" />,
                },
              ],
            },
            {
              group: 'System & Catalog',
              tiles: [
                {
                  key: 'categories' as const,
                  perm: 'categories.view',
                  label: 'Categories',
                  value: categories.length || stats.categoriesCount || 'Tree',
                  sub: 'Popularity & photos',
                  subAlert: false,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <FolderTree className="w-4 h-4" />,
                },
                {
                  key: 'media' as const,
                  perm: 'cms.view',
                  label: 'Media Library',
                  value: 'Assets',
                  sub: 'Logos & saved photos',
                  subAlert: false,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <ImageIcon className="w-4 h-4" />,
                },
                {
                  key: 'branding' as const,
                  perm: 'branding.manage',
                  label: 'Site Branding',
                  value: 'Logos',
                  sub: 'Light, dark & favicon',
                  subAlert: false,
                  valueColor: 'text-brand-orange',
                  activeBg: 'bg-brand-orange text-white border-brand-orange',
                  icon: <Palette className="w-4 h-4" />,
                },
                {
                  key: 'automation' as const,
                  perm: 'automation.manage',
                  label: 'Automation',
                  value: 'Auto',
                  sub: 'Telegram, Cron & Drip',
                  subAlert: false,
                  valueColor: 'text-emerald-700',
                  activeBg: 'bg-emerald-700 text-white border-emerald-700',
                  icon: <Zap className="w-4 h-4" />,
                },
                {
                  key: 'audit' as const,
                  perm: 'audit.view',
                  label: 'Audit Log',
                  value: 'Tier 1',
                  sub: 'Admin activity trail',
                  subAlert: false,
                  valueColor: 'text-purple-700',
                  activeBg: 'bg-purple-700 text-white border-purple-700',
                  icon: <Shield className="w-4 h-4" />,
                },
              ],
            },
          ] as const
        ).map((section) => {
          const visibleTiles = section.tiles.filter(
            (tile) => !adminAccess || canPerm(adminAccess, tile.perm)
          );
          if (visibleTiles.length === 0) return null;
          return (
            <div key={section.group} className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                {section.group}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {visibleTiles.map((tile) => {
                  const isActive = activeTab === tile.key;
                  return (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(tile.key);
                        if (typeof window !== 'undefined') {
                          requestAnimationFrame(() => {
                            document
                              .getElementById('admin-section-panel')
                              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          });
                        }
                      }}
                      className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between shadow-2xs cursor-pointer ${
                        isActive
                          ? `${tile.activeBg} shadow-md ring-2 ring-brand-orange/30`
                          : 'ji-metric-tile bg-white dark:bg-neutral-900 hover:bg-orange-50/40 dark:hover:bg-neutral-800 border-gray-200 dark:border-neutral-800 hover:border-brand-orange text-gray-900 dark:text-neutral-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wide truncate ${
                            isActive ? 'text-white/85' : 'text-gray-500'
                          }`}
                        >
                          {tile.label}
                        </span>
                        <span className={isActive ? 'text-white' : 'text-gray-400'}>
                          {tile.icon}
                        </span>
                      </div>
                      <p
                        className={`text-xl font-black mt-1.5 leading-none ${
                          isActive ? 'text-white' : tile.valueColor
                        }`}
                      >
                        {tile.value}
                      </p>
                      <p
                        className={`text-[10px] font-bold mt-1.5 truncate ${
                          isActive
                            ? 'text-white/80'
                            : tile.subAlert
                            ? 'text-red-600'
                            : 'text-gray-400'
                        }`}
                      >
                        {tile.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div id="admin-section-panel" className="scroll-mt-4" />

      {tabLoading && (
        <div className="bg-white border border-orange-200 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs font-bold text-gray-700 shadow-2xs">
          <Loader2 className="w-4 h-4 animate-spin text-brand-orange shrink-0" />
          <span>Loading section data...</span>
        </div>
      )}

      {activeTab === 'dropship' && (
        <DropshipStudioPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          adminAccess={adminAccess}
          onNotify={notify}
          onStatsChanged={() => void refreshStats(true)}
        />
      )}

      {activeTab === 'branding' && (
        <BrandingSettingsPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          onNotify={notify}
        />
      )}

      {activeTab === 'feedback' && (
        <FeedbackSurveysPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          onNotify={notify}
        />
      )}

      {activeTab === 'moderation' && (
        <div className="space-y-6">
          {reports.filter((r) => r.status === 'open').length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
              <h3 className="text-sm font-black text-red-800 flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4" /> Open Buyer Ad Reports
              </h3>
              <div className="space-y-2">
                {reports
                  .filter((r) => r.status === 'open')
                  .map((rep) => {
                    const isOutOfStock = /out of stock|unavailable/i.test(String(rep.reason || ''));
                    return (
                      <div
                        key={rep.id}
                        className={`bg-white p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                          isOutOfStock ? 'border-amber-300' : 'border-red-100'
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-bold text-gray-900">
                              Ad #{rep.ad_id} — Reason:{' '}
                              <span className={isOutOfStock ? 'text-amber-700' : 'text-red-600'}>
                                {rep.reason}
                              </span>
                            </p>
                            {isOutOfStock && (
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Out of Stock
                              </span>
                            )}
                          </div>
                          {rep.details && <p className="text-xs text-gray-500 mt-0.5">{rep.details}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Link
                            href={getAdPath({ id: rep.ad_id, slug: rep.ad_slug })}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold"
                          >
                            Inspect Ad
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleResolveReport(rep.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                          >
                            Mark Resolved
                          </button>
                          {rep.ad_id && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleEnforceOosPenalty(rep.ad_id, 'delete_ad', 'Delete Advert')
                                }
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Ad
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleEnforceOosPenalty(
                                    rep.ad_id,
                                    'delete_seller',
                                    'Delete Seller Account'
                                  )
                                }
                                className="px-3 py-1.5 bg-gray-900 hover:bg-red-900 text-white rounded-lg text-xs font-bold"
                              >
                                Delete Seller
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Chat Safety Reports Queue (Apple Guideline 1.2 UGC Moderation) */}
          {chatReports.filter((r) => r.status === 'open').length > 0 && (
            <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-amber-50/70 border-b border-amber-100 flex items-center justify-between">
                <h2 className="font-bold text-amber-900 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Open Chat Safety Reports ({chatReports.filter((r) => r.status === 'open').length})
                </h2>
              </div>
              <div className="divide-y divide-gray-100">
                {chatReports
                  .filter((r) => r.status === 'open')
                  .map((cr) => (
                    <div
                      key={cr.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs">
                        <p className="font-bold text-gray-900">
                          {cr.reason} — Thread #{cr.thread_id} ({cr.ad_title || 'Conversation'})
                        </p>
                        <p className="text-gray-600">
                          Reported user:{' '}
                          <strong>{cr.reported_user_shop || cr.reported_user_name || `User #${cr.reported_user_id}`}</strong>{' '}
                          ({cr.reported_user_email || '—'}) • Reporter:{' '}
                          <strong>{cr.reporter_name || `User #${cr.reporter_id}`}</strong>
                        </p>
                        {cr.details && <p className="text-gray-500 italic">&ldquo;{cr.details}&rdquo;</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canPerm(adminAccess, 'chat.dispute_inspect') && cr.thread_id && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectChatTarget({
                                mode: 'thread',
                                threadId: Number(cr.thread_id),
                                contextType: 'chat_report',
                                contextRef: `Chat Safety Report #${cr.id}`,
                                title: `Chat Safety Report — ${cr.reason}`,
                                subtitle: `Reported: ${cr.reported_user_shop || cr.reported_user_name || `User #${cr.reported_user_id}`} • Reporter: ${cr.reporter_name || `User #${cr.reporter_id}`}`,
                                defaultReason: `Investigating Chat Safety Report #${cr.id}: ${cr.reason}`,
                              })
                            }
                            className="px-3 py-1.5 bg-gray-900 hover:bg-brand-orange text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> Inspect Chat
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`${API_URL}/chat/admin/reports/${cr.id}/resolve`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                              body: JSON.stringify({ status: 'resolved' }),
                            });
                            if (res.ok) {
                              setChatReports((prev) =>
                                prev.map((item) =>
                                  item.id === cr.id ? { ...item, status: 'resolved' } : item
                                )
                              );
                              notify('Chat safety report resolved.');
                            }
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`${API_URL}/chat/admin/reports/${cr.id}/resolve`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                              body: JSON.stringify({ status: 'dismissed' }),
                            });
                            if (res.ok) {
                              setChatReports((prev) =>
                                prev.map((item) =>
                                  item.id === cr.id ? { ...item, status: 'dismissed' } : item
                                )
                              );
                              notify('Chat safety report dismissed.');
                            }
                          }}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Sensitive Moderation Keywords Editor (Tier 2+) */}
          {canPerm(adminAccess, 'keywords.manage') && (
            <form
              onSubmit={handleSaveModerationKeywords}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-brand-orange" /> Sensitive Keyword Auto-Hold Filter
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    New adverts containing any comma-separated word below are automatically held privately as <strong>Flagged</strong> until an admin approves them.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingKeywords}
                  className="px-4 py-2.5 min-h-[40px] bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5 shadow-xs transition disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {savingKeywords && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Keywords
                </button>
              </div>
              <textarea
                rows={4}
                value={moderationKeywordsText}
                onChange={(e) => setModerationKeywordsText(e.target.value)}
                placeholder="gun, pistol, rifle, weapon, ammunition, kill, murder, explosives..."
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-orange"
              />
            </form>
          )}

          {(() => {
            const adCategoryOptions = Array.from(
              new Set(ads.map((a) => a.category?.name).filter(Boolean))
            ).sort((a, b) => String(a).localeCompare(String(b)));
            const q = adSearch.trim().toLowerCase();
            const filteredAds = ads.filter((a) => {
              if (adCategoryFilter !== 'all' && (a.category?.name || 'General') !== adCategoryFilter) {
                return false;
              }
              if (!q) return true;
              return (
                String(a.title || '').toLowerCase().includes(q) ||
                String(a.user?.shop_name || '').toLowerCase().includes(q) ||
                String(a.user?.full_name || '').toLowerCase().includes(q) ||
                String(a.user?.email || '').toLowerCase().includes(q) ||
                String(a.category?.name || '').toLowerCase().includes(q)
              );
            });
            const AD_PAGE_SIZE = 25;
            const totalAdPages = Math.max(1, Math.ceil(filteredAds.length / AD_PAGE_SIZE));
            const safeAdPage = Math.min(adPage, totalAdPages);
            const pagedAds = filteredAds.slice(
              (safeAdPage - 1) * AD_PAGE_SIZE,
              safeAdPage * AD_PAGE_SIZE
            );

            return (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">
                    Marketplace Listings Queue
                  </h2>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Showing {pagedAds.length} of {filteredAds.length} matching listings
                    {totalAdPages > 1 ? ` (Page ${safeAdPage} of ${totalAdPages})` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'Flagged', 'Available', 'Rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setAdFilter(st);
                        setAdPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
                        adFilter === st
                          ? 'bg-brand-orange text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={adSearch}
                    onChange={(e) => {
                      setAdSearch(e.target.value);
                      setAdPage(1);
                    }}
                    placeholder="Search listings by title, seller, email, or category..."
                    className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-orange"
                  />
                </div>
                <select
                  value={adCategoryFilter}
                  onChange={(e) => {
                    setAdCategoryFilter(e.target.value);
                    setAdPage(1);
                  }}
                  aria-label="Filter listings by category"
                  className="px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold bg-white outline-none focus:border-brand-orange"
                >
                  <option value="all">All Categories ({ads.length})</option>
                  {adCategoryOptions.map((catName) => (
                    <option key={String(catName)} value={String(catName)}>
                      {String(catName)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {pagedAds.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-500 font-medium">
                  No listings match this filter.
                </div>
              ) : (
                pagedAds.map((ad) => (
                  <div
                    key={ad.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={getAdThumb(ad)}
                        alt={ad.title}
                        className="w-16 h-14 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={getAdPath(ad)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-sm text-gray-900 hover:text-brand-orange"
                          >
                            {ad.title}
                          </Link>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              ad.status === 'Flagged' || ad.status === 'Rejected'
                                ? 'bg-red-100 text-red-700'
                                : ad.status === 'Deleted' || ad.status === 'Unavailable'
                                ? 'bg-gray-100 text-gray-600'
                                : ad.status === 'Pending' || ad.status === 'Pending Review'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {ad.status}
                          </span>
                        </div>
                        <p className="text-xs font-black text-brand-orange mt-0.5">
                          ₦{Number(ad.price).toLocaleString('en-NG')}
                        </p>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Seller: {ad.user?.shop_name || ad.user?.full_name} ({ad.user?.email}) •{' '}
                          {ad.category?.name || 'General'}
                        </p>
                        {ad.moderation_reason && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{ad.moderation_reason}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {ad.status !== 'Available' && (
                        <button
                          type="button"
                          onClick={() => handleModerateAd(ad.id, 'Available')}
                          className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {ad.status !== 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => handleModerateAd(ad.id, 'Rejected')}
                          className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      )}
                      {canPerm(adminAccess, 'ads.delete') && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAd(ad.id)}
                          className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {totalAdPages > 1 && (
              <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/70 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  disabled={safeAdPage <= 1}
                  onClick={() => setAdPage((p) => Math.max(1, p - 1))}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-gray-200 font-bold text-gray-700 hover:border-brand-orange disabled:opacity-40 cursor-pointer"
                >
                  &larr; Previous
                </button>
                <span className="font-bold text-gray-600">
                  Page {safeAdPage} of {totalAdPages}
                </span>
                <button
                  type="button"
                  disabled={safeAdPage >= totalAdPages}
                  onClick={() => setAdPage((p) => Math.min(totalAdPages, p + 1))}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-gray-200 font-bold text-gray-700 hover:border-brand-orange disabled:opacity-40 cursor-pointer"
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
            );
          })()}
        </div>
      )}

      {/* TAB 2: USERS & SELLER KYC */}
      {activeTab === "users" && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-900 text-base">Seller Accounts &amp; KYC Verification Queue</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Inspect submitted ID/CAC documents and grant or revoke the blue Verified Seller badge.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-lg">
                {(["all", "pending", "verified", "staff", "suspended"] as const).map((kf) => (
                  <button
                    key={kf}
                    type="button"
                    onClick={() => setKycFilter(kf)}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold capitalize transition cursor-pointer ${
                      kycFilter === kf ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {kf === "pending"
                      ? `Pending KYC (${users.filter((u) => u.kyc_status === "pending").length})`
                      : kf === "staff"
                      ? `Admin Team (${users.filter((u) => ['super_admin', 'admin', 'moderator', 'country_manager'].includes(u.role)).length})`
                      : kf === "suspended"
                      ? `Suspended (${users.filter((u) => u.is_suspended).length})`
                      : kf}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                {usersSearching ? (
                  <Loader2 className="w-4 h-4 text-brand-orange animate-spin absolute left-3 top-2.5" />
                ) : (
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                )}
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, phone, shop..."
                  className="w-full pl-9 pr-7 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
                {userSearch && (
                  <button
                    type="button"
                    onClick={() => setUserSearch('')}
                    aria-label="Clear user search"
                    className="absolute right-2 top-2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {filteredUsers.length === 0 ? (
              <div className="p-10 text-center text-xs text-gray-500 font-medium">
                {usersSearching || tabLoading
                  ? 'Searching accounts...'
                  : 'No matching accounts found.'}
              </div>
            ) : (
              filteredUsers.map((u) => {
                const docHref = resolveDocUrl(u.kyc_doc_url);
                const roleMeta = getRoleBadgeMeta(u.role);
                const shopHref = `/shop/${encodeURIComponent(String(u.username || u.id))}`;
                const avatarUrl = getSellerAvatarUrl(u);
                const displayName = u.shop_name || u.full_name || 'Seller';
                const initials = String(displayName)
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w: string) => w[0]?.toUpperCase() || '')
                  .join('') || 'U';
                const adsCount = Number(u._count?.ads || 0);

                return (
                  <div
                    key={u.id}
                    className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition hover:bg-gray-50/90 ${
                      u.is_suspended ? 'bg-red-50/40' : ''
                    }`}
                  >
                    {/* Left: Clickable Logo + Store Identity + Contact */}
                    <div className="flex items-center gap-3.5 min-w-0">
                      <a
                        href={shopHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open ${displayName} shop in new tab`}
                        className="w-14 h-14 rounded-xl overflow-hidden border border-gray-200 bg-orange-50/70 flex items-center justify-center shrink-0 hover:border-brand-orange hover:ring-2 hover:ring-brand-orange/20 transition shadow-2xs"
                      >
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-black text-brand-orange tracking-tight">
                            {initials}
                          </span>
                        )}
                      </a>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <a
                            href={shopHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-sm text-gray-900 hover:text-brand-orange inline-flex items-center gap-1.5 group transition"
                          >
                            <span className="truncate max-w-[260px]">{displayName}</span>
                            {u.is_verified && <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />}
                            <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-brand-orange shrink-0" />
                          </a>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              u.is_verified || u.kyc_status === 'verified'
                                ? 'bg-blue-100 text-blue-700'
                                : u.kyc_status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : u.kyc_status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {u.is_verified ? 'Verified' : u.kyc_status || 'Unverified'}
                          </span>

                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-orange-50 text-brand-orange border border-orange-200/70">
                            {adsCount} {adsCount === 1 ? 'ad' : 'ads'}
                          </span>

                          {u.is_suspended && (
                            <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[10px] font-black uppercase rounded-full">
                              Suspended
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-700 font-medium mt-0.5 truncate">
                          {u.full_name}
                          {u.username ? (
                            <span className="text-gray-400 font-bold ml-1.5">
                              @{u.username}
                            </span>
                          ) : null}
                        </p>

                        <p className="text-[11px] text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{u.email}</span>
                          {u.phone && (
                            <>
                              <span>•</span>
                              <span>{u.phone}</span>
                            </>
                          )}
                          {u.shop_address && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[220px]">{u.shop_address}</span>
                            </>
                          )}
                        </p>

                        {u.kyc_doc_type && (
                          <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
                            KYC Doc: {u.kyc_doc_type}{' '}
                            {u.kyc_doc_number ? `• ${u.kyc_doc_number}` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Role Selector + Shop Link + Verification/Moderation Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {canPerm(adminAccess, 'users.roles') ? (
                        <select
                          value={u.role === 'country_manager' ? 'moderator' : u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="min-h-[40px] sm:min-h-0 px-2.5 py-2 sm:py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white outline-none focus:border-brand-orange"
                        >
                          <option value="user">User (Standard)</option>
                          <option value="moderator">Tier 3 • Moderator</option>
                          <option value="admin">Tier 2 • Ops Admin</option>
                          <option value="super_admin">Tier 1 • Super Admin</option>
                        </select>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${roleMeta.className}`}
                        >
                          {roleMeta.label}
                        </span>
                      )}

                      <a
                        href={shopHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 bg-gray-100 hover:bg-orange-50 hover:text-brand-orange text-gray-700 border border-gray-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
                      >
                        Shop <ExternalLink className="w-3 h-3" />
                      </a>

                      {docHref && (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewUser({ ...u, kyc_doc_url: docHref });
                            setRejectReason(u.kyc_rejection_reason || '');
                          }}
                          className="min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                        >
                          Review Doc
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleVerifyUser(u)}
                        className={`min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          u.is_verified
                            ? 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {u.is_verified ? 'Revoke Badge' : 'Verify Seller'}
                      </button>

                      {canPerm(adminAccess, 'users.suspend') && u.role !== 'super_admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleSuspendUser(u)}
                          className={`min-h-[40px] sm:min-h-0 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                            u.is_suspended
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                          }`}
                        >
                          {u.is_suspended ? (
                            <>
                              <UserCheck className="w-3 h-3" /> Reactivate
                            </>
                          ) : (
                            <>
                              <Ban className="w-3 h-3" /> Suspend
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {reviewUser && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-gray-900 text-base">
                      KYC Review: {reviewUser.shop_name || reviewUser.full_name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {reviewUser.kyc_doc_type} {reviewUser.kyc_doc_number ? `• ${reviewUser.kyc_doc_number}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReviewUser(null)}
                    className="text-xs font-bold text-gray-500 hover:text-gray-800"
                  >
                    Close
                  </button>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex flex-col items-center">
                  {String(reviewUser.kyc_doc_url).toLowerCase().endsWith(".pdf") ? (
                    <a
                      href={reviewUser.kyc_doc_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-bold"
                    >
                      Open Uploaded PDF Document
                    </a>
                  ) : (
                    <a href={reviewUser.kyc_doc_url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={reviewUser.kyc_doc_url}
                        alt="KYC Document"
                        className="max-h-72 rounded-lg object-contain border border-gray-200"
                      />
                    </a>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Rejection Reason (Required only if rejecting)
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. Photo is blurry, name does not match shop profile..."
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={reviewActionLoading}
                    onClick={() => handleKycDecision(reviewUser, "rejected")}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold disabled:opacity-60"
                  >
                    Reject Document
                  </button>
                  <button
                    type="button"
                    disabled={reviewActionLoading}
                    onClick={() => handleKycDecision(reviewUser, "verified")}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-60"
                  >
                    Approve &amp; Grant Verified Badge
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2A: JI TRUST ESCROW LEDGER & MEDIATION */}
      {activeTab === 'trust' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-base">🛡️ JI Trust Escrow Ledger &amp; Dispute Mediation</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Track held escrow funds, 3% commission revenue, seller bank payout details, and disputed orders.
            </p>
          </div>
          {/* Enrolled Sellers & Registered Payout Accounts */}
          <div className="p-5 bg-emerald-50/40 space-y-3">
            <h3 className="font-bold text-gray-900 text-xs uppercase tracking-wider">
              Enrolled JI Trust Sellers &amp; Payout Bank Accounts ({trustSellers.length})
            </h3>
            {trustSellers.length === 0 ? (
              <p className="text-xs text-gray-500">No sellers enrolled in JI Trust yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {trustSellers.map((s) => (
                  <div key={s.id} className="bg-white border border-emerald-200 rounded-xl p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">{s.shop_name || s.full_name}</span>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        JI Trust Active
                      </span>
                    </div>
                    <p className="text-gray-500">{s.email} • {s.phone}</p>
                    <p className="font-semibold text-gray-800 pt-1 border-t border-gray-100">
                      Bank: {s.payout_bank_name || "—"} | Acct: <span className="font-mono">{s.payout_account_number || "—"}</span> ({s.payout_account_name || "—"})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {trustOrders.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-500">No JI Trust escrow transactions yet.</div>
          ) : (
            trustOrders.map((ord) => (
              <div key={ord.id} className="p-5 flex flex-col lg:flex-row justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-gray-700">{ord.reference}</span>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        ord.status === "disputed"
                          ? "bg-red-100 text-red-700"
                          : ord.status === "released" || ord.status === "paid_out"
                          ? "bg-emerald-100 text-emerald-800"
                          : ord.status === "refunded"
                          ? "bg-purple-100 text-purple-800"
                          : ord.status === "refund_sent"
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {ord.status === "paid_out"
                        ? "Paid Out"
                        : ord.status === "refund_sent"
                        ? "Bank Refund Sent"
                        : ord.status === "refunded"
                        ? "Refund Approved"
                        : ord.status}
                    </span>
                  </div>
                  <p className="text-gray-800">
                    Item: <strong>{ord.ad_title || `Ad #${ord.ad_id}`}</strong> • Gross:{" "}
                    <strong>₦{Number(ord.item_amount).toLocaleString("en-NG")}</strong> • Fee (3%):{" "}
                    <strong className="text-brand-orange">₦{Number(ord.commission_amount).toLocaleString("en-NG")}</strong> • Seller Payout:{" "}
                    <strong className="text-emerald-700">₦{Number(ord.seller_payout_amount).toLocaleString("en-NG")}</strong>
                  </p>
                  <p className="text-gray-600">
                    Seller: <strong>{ord.seller_shop_name || ord.seller_name}</strong> | Bank:{" "}
                    <strong>
                      {ord.payout_bank_name
                        ? `${ord.payout_bank_name} — ${ord.payout_account_number} (${ord.payout_account_name})`
                        : "Not configured yet"}
                    </strong>
                  </p>
                  <p className="text-gray-600">
                    Buyer: <strong>{ord.buyer_name}</strong> ({ord.buyer_phone}
                    {ord.buyer_email ? ` • ${ord.buyer_email}` : ""})
                  </p>
                  {ord.payout_reference && (
                    <p className="text-emerald-700 font-bold">
                      Payout Ref: <span className="font-mono">{ord.payout_reference}</span>
                    </p>
                  )}
                  {ord.refund_reference && (
                    <p className="text-indigo-700 font-bold">
                      Refund Ref: <span className="font-mono">{ord.refund_reference}</span>
                    </p>
                  )}
                  {ord.dispute_reason && (
                    <p className="text-red-600 font-bold">Dispute: {ord.dispute_reason}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-start gap-2 shrink-0">
                  {canPerm(adminAccess, "chat.dispute_inspect") && (
                    <button
                      type="button"
                      onClick={() =>
                        setInspectChatTarget({
                          mode: ord.chat_thread_id ? "thread" : "lookup",
                          threadId: ord.chat_thread_id ? Number(ord.chat_thread_id) : null,
                          adId: Number(ord.ad_id || 0),
                          buyerId: Number(ord.buyer_id || 0),
                          sellerId: Number(ord.seller_id || 0),
                          contextType: "escrow_dispute",
                          contextRef: `Escrow ${ord.reference}`,
                          title: `Escrow Chat Inspection — ${ord.ad_title || `Order #${ord.id}`}`,
                          subtitle: `Buyer: ${ord.buyer_name} ↔ Seller: ${ord.seller_shop_name || ord.seller_name}`,
                          defaultReason: ord.dispute_reason
                            ? `JI Trust Escrow dispute mediation (${ord.reference}): ${String(ord.dispute_reason).slice(0, 120)}`
                            : `JI Trust Escrow order review (${ord.reference})`,
                        })
                      }
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      View Chat
                      {ord.chat_thread_id ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="In-app chat exists" />
                      ) : null}
                    </button>
                  )}

                  {canPerm(adminAccess, "trust.resolve") &&
                    ["disputed", "funded", "dispatched"].includes(ord.status) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setTrustRefInput("");
                            setPendingTrustAction({ order: ord, action: "release_to_seller" });
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Release to Seller
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTrustRefInput("");
                            setPendingTrustAction({ order: ord, action: "refund_buyer" });
                          }}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Mark as Refunded
                        </button>
                      </>
                    )}

                  {canPerm(adminAccess, "trust.resolve") && ord.status === "released" && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrustRefInput("");
                        setPendingTrustAction({ order: ord, action: "mark_paid_out" });
                      }}
                      className="px-3.5 py-1.5 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Mark Bank Payout Sent
                    </button>
                  )}

                  {canPerm(adminAccess, "trust.resolve") && ord.status === "refunded" && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrustRefInput("");
                        setPendingTrustAction({ order: ord, action: "mark_refund_sent" });
                      }}
                      className="px-3.5 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Mark Bank Refund Sent
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2B: REVIEWS MODERATION */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-base">Buyer &amp; Storefront Reviews Moderation</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Auto-flagged spam reviews appear at the top. Approve legitimate feedback or remove abuse.
            </p>
          </div>
          {adminReviews.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-500">No reviews submitted yet.</div>
          ) : (
            adminReviews.map((rev) => (
              <div key={rev.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-gray-900">{rev.reviewer_name || "Buyer"}</span>
                    <span className="text-xs font-black text-amber-500">{rev.rating}★</span>
                    <span className="text-xs text-gray-500">
                      → {rev.seller_shop_name || rev.seller_name} {rev.ad_title ? `(${rev.ad_title})` : "(Shop)"}
                    </span>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        rev.status === "flagged"
                          ? "bg-red-100 text-red-700"
                          : rev.status === "hidden"
                          ? "bg-gray-200 text-gray-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {rev.status}
                    </span>
                  </div>
                  {rev.flag_reason && (
                    <p className="text-[11px] font-bold text-red-600">Flag reason: {rev.flag_reason}</p>
                  )}
                  <p className="text-xs text-gray-700 leading-relaxed">{rev.comment}</p>
                  {rev.seller_reply && (
                    <p className="text-[11px] text-gray-500 italic">Seller reply: "{rev.seller_reply}"</p>
                  )}
                </div>

                <div className="flex items-start gap-2 shrink-0">
                  {rev.status !== "published" && (
                    <button
                      type="button"
                      onClick={() => handleModerateReview(rev.id, "published")}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                    >
                      Approve
                    </button>
                  )}
                  {rev.status === "published" && (
                    <button
                      type="button"
                      onClick={() => handleModerateReview(rev.id, "hidden")}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold"
                    >
                      Hide
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(rev.id)}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: 4-LEVEL CATEGORY TREE GOVERNANCE */}
      {activeTab === 'categories' && (
        <div className="space-y-6">
          {/* Add New Main Category (Level 1) */}
          <form
            onSubmit={handleCreateMainCategory}
            className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                New Main Category (Level 1) *
              </label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Phones & Tablets, Vehicles, Fashion..."
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
              />
            </div>

            <div className="w-full sm:w-48">
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                Category Icon
              </label>
              <select
                value={newCatIcon}
                onChange={(e) => setNewCatIcon(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange"
              >
                <option value="layers">General (Layers)</option>
                <option value="smartphone">Phones &amp; Tablets</option>
                <option value="car">Vehicles</option>
                <option value="home">Property</option>
                <option value="tv">Electronics / Laptops</option>
                <option value="sofa">Home &amp; Furniture</option>
                <option value="shirt">Fashion &amp; Beauty</option>
                <option value="briefcase">Jobs &amp; Services</option>
                <option value="wrench">Repair &amp; Construction</option>
                <option value="baby">Babies &amp; Kids</option>
                <option value="paw">Animals &amp; Pets</option>
                <option value="dumbbell">Sports &amp; Outdoors</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={creatingCat}
              className="px-5 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60"
            >
              {creatingCat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add Main Category
            </button>
          </form>

          {/* Inline Add Child Node Prompt */}
          {addingNodeTarget && (
            <form
              onSubmit={handleAddSubNode}
              className="bg-orange-50 border border-orange-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex-1">
                <p className="text-[11px] font-black text-brand-orange uppercase mb-1">
                  Adding inside: {addingNodeTarget.label}
                </p>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newNodeName}
                  onChange={(e) => setNewNodeName(e.target.value)}
                  placeholder="Enter subcategory name..."
                  className="w-full px-3.5 py-2 bg-white border border-orange-300 rounded-lg text-sm outline-none focus:border-brand-orange"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={savingNode}
                  className="px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  {savingNode && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Item
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingNodeTarget(null);
                    setNewNodeName('');
                  }}
                  className="px-3 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* 4-Level Category Tree List */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-gray-900 text-base">
                  4-Level Category Hierarchy (Auto-Popularity + Super Admin Overrides)
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Drag categories by the grip handle to reorder instantly (desktop or mobile), click the pencil icon to rename any category or subcategory, or reset to live popularity order.
                </p>
              </div>
              {savingCatDrag && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving order...
                </span>
              )}
              {canPerm(adminAccess, 'categories.pin') && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleResetAllCategoryOrder(false)}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-orange-50 text-gray-700 hover:text-brand-orange border border-gray-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Manual Positions
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetAllCategoryOrder(true)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 text-gray-600 hover:text-red-600 border border-gray-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    Reset All + Unpin
                  </button>
                  {canPerm(adminAccess, 'categories.delete') && (
                    <button
                      type="button"
                      disabled={restoringDefaultCats}
                      onClick={() => void handleRestoreDefaultCategories()}
                      className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
                    >
                      {restoringDefaultCats && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Restore Defaults
                    </button>
                  )}
                </div>
              )}
            </div>

            {categories.map((cat, catIdx) => {
              const isExpanded = !!expandedCatIds[cat.id];
              const tree: any[] = Array.isArray(cat.category_tree) ? cat.category_tree : [];
              const canPinOrOrder = canPerm(adminAccess, 'categories.pin');
              const canEditCats = canPerm(adminAccess, 'categories.edit');
              const isRenamingMain =
                renamingTarget !== null &&
                renamingTarget.catId === cat.id &&
                renamingTarget.path.length === 0;
              const isDraggingThis = draggedCatIdx === catIdx;
              const isDropTarget =
                draggedCatIdx !== null &&
                dragOverCatIdx === catIdx &&
                draggedCatIdx !== catIdx;

              return (
                <div
                  key={cat.id}
                  data-cat-drag-idx={catIdx}
                  draggable={canPinOrOrder && !isRenamingMain}
                  onDragStart={(e) => {
                    if (!canPinOrOrder || isRenamingMain) return;
                    setDraggedCatIdx(catIdx);
                    setDragOverCatIdx(catIdx);
                    e.dataTransfer.effectAllowed = 'move';
                    try {
                      e.dataTransfer.setData('text/plain', String(cat.id));
                    } catch {}
                  }}
                  onDragOver={(e) => {
                    if (!canPinOrOrder || draggedCatIdx === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverCatIdx !== catIdx) setDragOverCatIdx(catIdx);
                  }}
                  onDrop={(e) => {
                    if (!canPinOrOrder || draggedCatIdx === null) return;
                    e.preventDefault();
                    void handleCommitCategoryDrop(draggedCatIdx, catIdx);
                  }}
                  onDragEnd={() => {
                    setDraggedCatIdx(null);
                    setDragOverCatIdx(null);
                  }}
                  className={`p-4 transition ${
                    isDraggingThis
                      ? 'opacity-50 bg-orange-50/40'
                      : isDropTarget
                      ? 'bg-orange-50/70 ring-2 ring-inset ring-brand-orange'
                      : ''
                  }`}
                >
                  {/* Level 1 Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {canPinOrOrder && (
                        <span
                          title="Drag to reorder category"
                          onTouchStart={(e) => {
                            if (isRenamingMain) return;
                            e.stopPropagation();
                            setDraggedCatIdx(catIdx);
                            setDragOverCatIdx(catIdx);
                          }}
                          onTouchMove={(e) => {
                            if (draggedCatIdx === null) return;
                            const touch = e.touches[0];
                            if (!touch) return;
                            const el = document
                              .elementFromPoint(touch.clientX, touch.clientY)
                              ?.closest('[data-cat-drag-idx]') as HTMLElement | null;
                            if (el) {
                              const idxAttr = Number(el.getAttribute('data-cat-drag-idx'));
                              if (Number.isInteger(idxAttr) && idxAttr !== dragOverCatIdx) {
                                setDragOverCatIdx(idxAttr);
                              }
                            }
                          }}
                          onTouchEnd={() => {
                            if (draggedCatIdx !== null) {
                              void handleCommitCategoryDrop(draggedCatIdx, dragOverCatIdx);
                            }
                          }}
                          className="p-1 -ml-1 text-gray-400 hover:text-brand-orange cursor-grab active:cursor-grabbing touch-none shrink-0"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                      )}
                      <span className="text-[10px] font-black text-gray-400 w-5 text-center shrink-0">
                        #{catIdx + 1}
                      </span>
                      {cat.thumbnail_url && (
                        <img
                          src={cat.thumbnail_url}
                          alt={cat.name}
                          className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                      )}
                      {isRenamingMain ? (
                        <form
                          onSubmit={handleCommitRename}
                          className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[200px]"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setRenamingTarget(null);
                                setRenameValue('');
                              }
                            }}
                            className="flex-1 min-w-[160px] px-2.5 py-1.5 border border-brand-orange rounded-lg text-sm font-bold text-gray-900 bg-white outline-none focus:ring-2 focus:ring-brand-orange/20"
                          />
                          <button
                            type="submit"
                            disabled={savingRename}
                            className="px-2.5 py-1.5 bg-brand-orange hover:bg-orange-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {savingRename ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Check className="w-3 h-3" />
                            )}
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingTarget(null);
                              setRenameValue('');
                            }}
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg cursor-pointer"
                            title="Cancel rename"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCatIds((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                          }
                          className="flex flex-wrap items-center gap-2 text-left font-black text-sm text-gray-900 hover:text-brand-orange cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-brand-orange" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          )}
                          <span>{cat.name}</span>
                          <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                            {tree.length} sub
                          </span>
                          <span className="text-[10px] font-bold bg-orange-50 text-brand-orange border border-orange-200/80 px-2 py-0.5 rounded-full">
                            {Number(cat.ad_count || 0)} ads • {Number(cat.total_views || 0)} views • score {Number(cat.popularity_score || 0)}
                          </span>
                          {cat.is_pinned && (
                            <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">
                              Pinned
                            </span>
                          )}
                          {cat.is_manual_order ? (
                            <span className="text-[9px] font-black uppercase bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">
                              Manual #{cat.manual_order}
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold uppercase bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
                              Auto
                            </span>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {canEditCats && !isRenamingMain && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingTarget({
                              catId: cat.id,
                              path: [],
                              currentName: cat.name,
                            });
                            setRenameValue(cat.name);
                          }}
                          title="Rename category"
                          className="px-2 py-1 bg-white hover:bg-orange-50 text-gray-700 hover:text-brand-orange border border-gray-200 hover:border-brand-orange rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Rename
                        </button>
                      )}
                      {canPinOrOrder && (
                        <>
                          <button
                            type="button"
                            disabled={catIdx === 0}
                            onClick={() => handleMoveCategoryOrder(catIdx, -1)}
                            title="Move up in sidebar (Super Admin)"
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={catIdx === categories.length - 1}
                            onClick={() => handleMoveCategoryOrder(catIdx, 1)}
                            title="Move down in sidebar (Super Admin)"
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          {cat.is_manual_order && (
                            <button
                              type="button"
                              onClick={() => void handleClearCategoryManualSlot(cat)}
                              title="Return this category to automatic popularity sorting"
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-2.5 h-2.5" /> Auto
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleTogglePinCategory(cat)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
                              cat.is_pinned
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white hover:bg-emerald-50 text-gray-700 border-gray-200"
                            }`}
                          >
                            <Pin className="w-3 h-3" /> {cat.is_pinned ? "Pinned" : "Pin"}
                          </button>
                        </>
                      )}
                      <label className="px-2 py-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" /> Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadCategoryThumb(cat.id, f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setCategoryMediaPickerId(cat.id)}
                        className="px-2 py-1 bg-white hover:bg-orange-50 text-gray-700 hover:text-brand-orange border border-gray-200 hover:border-brand-orange rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ImageIcon className="w-3 h-3" /> Library
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedCatIds((prev) => ({ ...prev, [cat.id]: true }));
                          setAddingNodeTarget({
                            catId: cat.id,
                            path: [],
                            label: `${cat.name} (Level 2 Subcategory)`,
                          });
                          setNewNodeName('');
                        }}
                        className="px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add Subcategory
                      </button>
                      {canPerm(adminAccess, "categories.delete") && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMainCategory(cat)}
                          className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Tree (Levels 2 -> 3 -> 4) */}
                  {isExpanded && (
                    <div className="mt-3 pl-5 border-l-2 border-orange-100 space-y-2.5">
                      {tree.length === 0 ? (
                        <p className="text-xs text-gray-400 italic">
                          No subcategories yet. Click &ldquo;+ Add Subcategory&rdquo; above.
                        </p>
                      ) : (
                        tree.map((l2: any) => {
                          const isRenamingL2 =
                            renamingTarget !== null &&
                            renamingTarget.catId === cat.id &&
                            renamingTarget.path.length === 1 &&
                            renamingTarget.path[0] === l2.name;

                          return (
                            <div key={l2.name} className="bg-gray-50 rounded-xl p-3 space-y-2">
                              {/* Level 2 Row */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                {isRenamingL2 ? (
                                  <form
                                    onSubmit={handleCommitRename}
                                    className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[180px]"
                                  >
                                    <input
                                      type="text"
                                      autoFocus
                                      value={renameValue}
                                      onChange={(e) => setRenameValue(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Escape') {
                                          setRenamingTarget(null);
                                          setRenameValue('');
                                        }
                                      }}
                                      className="flex-1 min-w-[140px] px-2.5 py-1 border border-brand-orange rounded-lg text-xs font-bold bg-white outline-none"
                                    />
                                    <button
                                      type="submit"
                                      disabled={savingRename}
                                      className="px-2 py-1 bg-brand-orange text-white rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      {savingRename ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Check className="w-3 h-3" />
                                      )}
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRenamingTarget(null);
                                        setRenameValue('');
                                      }}
                                      className="p-1 bg-white border border-gray-200 text-gray-500 rounded cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </form>
                                ) : (
                                  <span className="text-xs font-bold text-gray-800">
                                    {l2.name}
                                    <span className="ml-2 text-[10px] font-normal text-gray-400">
                                      (Level 2)
                                    </span>
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5">
                                  {canEditCats && !isRenamingL2 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRenamingTarget({
                                          catId: cat.id,
                                          path: [l2.name],
                                          currentName: l2.name,
                                        });
                                        setRenameValue(l2.name);
                                      }}
                                      className="px-2 py-0.5 bg-white hover:bg-orange-50 text-gray-700 hover:text-brand-orange border border-gray-200 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" /> Rename
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAddingNodeTarget({
                                        catId: cat.id,
                                        path: [l2.name],
                                        label: `${cat.name} → ${l2.name} (Level 3 Sub-subcategory)`,
                                      });
                                      setNewNodeName('');
                                    }}
                                    className="px-2 py-0.5 bg-white hover:bg-orange-50 text-brand-orange border border-gray-200 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" /> Add Sub-sub
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSubNode(cat.id, [l2.name])}
                                    className="px-2 py-0.5 bg-white hover:bg-red-50 text-red-600 border border-gray-200 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" /> Remove
                                  </button>
                                </div>
                              </div>

                              {/* Level 3 Rows */}
                              {Array.isArray(l2.children) && l2.children.length > 0 && (
                                <div className="pl-4 border-l-2 border-gray-200 space-y-2">
                                  {l2.children.map((l3: any) => {
                                    const isRenamingL3 =
                                      renamingTarget !== null &&
                                      renamingTarget.catId === cat.id &&
                                      renamingTarget.path.length === 2 &&
                                      renamingTarget.path[0] === l2.name &&
                                      renamingTarget.path[1] === l3.name;

                                    return (
                                      <div
                                        key={l3.name}
                                        className="bg-white rounded-lg p-2.5 border border-gray-100 space-y-1.5"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          {isRenamingL3 ? (
                                            <form
                                              onSubmit={handleCommitRename}
                                              className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[160px]"
                                            >
                                              <input
                                                type="text"
                                                autoFocus
                                                value={renameValue}
                                                onChange={(e) => setRenameValue(e.target.value)}
                                                onKeyDown={(e) => {
                                                  if (e.key === 'Escape') {
                                                    setRenamingTarget(null);
                                                    setRenameValue('');
                                                  }
                                                }}
                                                className="flex-1 min-w-[120px] px-2 py-1 border border-brand-orange rounded text-xs font-semibold bg-white outline-none"
                                              />
                                              <button
                                                type="submit"
                                                disabled={savingRename}
                                                className="px-2 py-1 bg-brand-orange text-white rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                              >
                                                <Check className="w-3 h-3" /> Save
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setRenamingTarget(null);
                                                  setRenameValue('');
                                                }}
                                                className="p-1 bg-gray-100 text-gray-500 rounded cursor-pointer"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            </form>
                                          ) : (
                                            <span className="text-xs font-semibold text-gray-700">
                                              • {l3.name}
                                              <span className="ml-1.5 text-[10px] text-gray-400">
                                                (Level 3)
                                              </span>
                                            </span>
                                          )}
                                          <div className="flex items-center gap-1.5">
                                            {canEditCats && !isRenamingL3 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setRenamingTarget({
                                                    catId: cat.id,
                                                    path: [l2.name, l3.name],
                                                    currentName: l3.name,
                                                  });
                                                  setRenameValue(l3.name);
                                                }}
                                                className="px-2 py-0.5 bg-gray-50 hover:bg-orange-50 text-gray-700 hover:text-brand-orange border border-gray-200 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                              >
                                                <Edit3 className="w-3 h-3" /> Rename
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setAddingNodeTarget({
                                                  catId: cat.id,
                                                  path: [l2.name, l3.name],
                                                  label: `${cat.name} → ${l2.name} → ${l3.name} (Level 4)`,
                                                });
                                                setNewNodeName('');
                                              }}
                                              className="px-2 py-0.5 bg-orange-50 hover:bg-orange-100 text-brand-orange rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <Plus className="w-3 h-3" /> Add 4th Level
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleDeleteSubNode(cat.id, [l2.name, l3.name])
                                              }
                                              className="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <Trash2 className="w-3 h-3" /> Remove
                                            </button>
                                          </div>
                                        </div>

                                        {/* Level 4 Pills */}
                                        {Array.isArray(l3.children) && l3.children.length > 0 && (
                                          <div className="flex flex-wrap gap-1.5 pt-1 pl-3">
                                            {l3.children.map((l4: any) => {
                                              const isRenamingL4 =
                                                renamingTarget !== null &&
                                                renamingTarget.catId === cat.id &&
                                                renamingTarget.path.length === 3 &&
                                                renamingTarget.path[0] === l2.name &&
                                                renamingTarget.path[1] === l3.name &&
                                                renamingTarget.path[2] === l4.name;

                                              if (isRenamingL4) {
                                                return (
                                                  <form
                                                    key={l4.name}
                                                    onSubmit={handleCommitRename}
                                                    className="inline-flex items-center gap-1 bg-white border border-brand-orange rounded-full px-2 py-0.5"
                                                  >
                                                    <input
                                                      type="text"
                                                      autoFocus
                                                      value={renameValue}
                                                      onChange={(e) => setRenameValue(e.target.value)}
                                                      onKeyDown={(e) => {
                                                        if (e.key === 'Escape') {
                                                          setRenamingTarget(null);
                                                          setRenameValue('');
                                                        }
                                                      }}
                                                      className="w-28 text-[11px] font-semibold outline-none"
                                                    />
                                                    <button
                                                      type="submit"
                                                      disabled={savingRename}
                                                      className="text-brand-orange hover:text-orange-700 cursor-pointer"
                                                      title="Save rename"
                                                    >
                                                      <Check className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setRenamingTarget(null);
                                                        setRenameValue('');
                                                      }}
                                                      className="text-gray-400 hover:text-gray-700 cursor-pointer"
                                                      title="Cancel"
                                                    >
                                                      <X className="w-3.5 h-3.5" />
                                                    </button>
                                                  </form>
                                                );
                                              }

                                              return (
                                                <span
                                                  key={l4.name}
                                                  className="inline-flex items-center gap-1 bg-orange-50 text-gray-800 border border-orange-200 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                                                >
                                                  <span>{l4.name}</span>
                                                  {canEditCats && (
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setRenamingTarget({
                                                          catId: cat.id,
                                                          path: [l2.name, l3.name, l4.name],
                                                          currentName: l4.name,
                                                        });
                                                        setRenameValue(l4.name);
                                                      }}
                                                      title={`Rename ${l4.name}`}
                                                      className="text-gray-500 hover:text-brand-orange cursor-pointer"
                                                    >
                                                      <Edit3 className="w-3 h-3" />
                                                    </button>
                                                  )}
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleDeleteSubNode(cat.id, [
                                                        l2.name,
                                                        l3.name,
                                                        l4.name,
                                                      ])
                                                    }
                                                    title={`Remove ${l4.name}`}
                                                    className="text-red-500 hover:text-red-700 cursor-pointer"
                                                  >
                                                    <XCircle className="w-3.5 h-3.5" />
                                                  </button>
                                                </span>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: SEO BLOG CMS */}
      {activeTab === 'blog' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <div>
              <h2 className="font-bold text-gray-900 text-base">SEO Editorial &amp; Blog Publisher</h2>
              <p className="text-xs text-gray-500">
                Publish buying guides, market insights, and safety tips indexed at /blog.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewPostEditor}
              className="px-4 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" /> Write New Article
            </button>
          </div>

          <BlogAgentQueuePanel
            apiUrl={API_URL}
            getAuthHeaders={getAuthHeaders}
            posts={posts}
            onOpenDraftPost={openEditPostEditor}
            onDraftCreated={() => loadAdminData()}
            canManagePairing={canPerm(adminAccess, 'automation.manage')}
            notify={notify}
          />

          {savingPost && (
            <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-3 shadow-2xl border border-gray-200">
                <Loader2 className="w-10 h-10 animate-spin text-brand-orange mx-auto" />
                <h3 className="text-base font-black text-gray-900">
                  {editingPost ? 'Updating Article...' : 'Publishing Article...'}
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Saving your article and refreshing the live blog. Please wait a moment and do not click again.
                </p>
              </div>
            </div>
          )}

          {showBlogEditor && (
            <form
              onSubmit={handleSaveBlogPost}
              className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="font-black text-gray-900">
                  {editingPost ? `Edit Article: ${editingPost.title}` : 'Publish New Article'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBlogEditor(false)}
                  className="text-xs font-bold text-gray-500 hover:text-gray-800"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={blogForm.title}
                    onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                    placeholder="e.g. How to Safely Buy Tokunbo Cars in Abuja & Lagos"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Custom URL Slug (Optional)
                  </label>
                  <input
                    type="text"
                    value={blogForm.slug}
                    onChange={(e) => setBlogForm({ ...blogForm, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Cover Image (Cloudinary)
                  </label>
                  <div className="flex items-center gap-3">
                    {!coverFile && editingPost?.cover_image && (
                      <img
                        src={editingPost.cover_image}
                        alt={editingPost.title || 'Current cover'}
                        className="w-14 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                        title="Current cover image"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Publish Status
                  </label>
                  <select
                    value={blogForm.status}
                    onChange={(e) => setBlogForm({ ...blogForm, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="scheduled">Scheduled (Auto-Publish)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>

                {blogForm.status === 'scheduled' && (
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      Scheduled Auto-Publish Date &amp; Time (Your Local Time)
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={blogForm.publish_at}
                      onChange={(e) => setBlogForm({ ...blogForm, publish_at: e.target.value })}
                      className="w-full sm:w-80 px-3.5 py-2.5 border border-orange-300 bg-orange-50/40 rounded-lg text-sm outline-none focus:border-brand-orange"
                    />
                    <p className="text-[11px] text-gray-500 mt-1">
                      Article will stay hidden until this local time, then publish automatically and refresh the blog &amp; sitemap.
                    </p>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Short Excerpt
                  </label>
                  <textarea
                    rows={3}
                    value={blogForm.excerpt}
                    onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                    placeholder="Brief summary shown on the blog feed..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange resize-y"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    Article Body (Visual WordPress-Style Editor) *
                  </label>
                  <RichBlogEditor
                    value={blogForm.content}
                    onChange={(html) => setBlogForm((prev) => ({ ...prev, content: html }))}
                    apiUrl={API_URL}
                    getAuthHeaders={getAuthHeaders}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    SEO Meta Title
                  </label>
                  <input
                    type="text"
                    value={blogForm.seo_title}
                    onChange={(e) => setBlogForm({ ...blogForm, seo_title: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    SEO Keywords (Comma Separated)
                  </label>
                  <input
                    type="text"
                    value={blogForm.seo_keywords}
                    onChange={(e) => setBlogForm({ ...blogForm, seo_keywords: e.target.value })}
                    placeholder="nigeria marketplace, buy phones lagos, abuja cars"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase">
                      SEO Meta Description (Google Search Preview)
                    </label>
                    <span
                      className={`text-[11px] font-bold ${
                        blogForm.seo_description.length > 160
                          ? 'text-amber-600'
                          : blogForm.seo_description.length >= 140
                          ? 'text-emerald-600'
                          : 'text-gray-400'
                      }`}
                    >
                      {blogForm.seo_description.length} / 160 chars
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={blogForm.seo_description}
                    onChange={(e) =>
                      setBlogForm({ ...blogForm, seo_description: e.target.value })
                    }
                    placeholder="140–160 characters summarizing what readers get (prices, specs, Abuja/Lagos tips)..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingPost}
                  className="px-6 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 disabled:opacity-60"
                >
                  {savingPost && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingPost
                    ? 'Update Article'
                    : blogForm.status === 'scheduled'
                    ? 'Schedule Article'
                    : blogForm.status === 'draft'
                    ? 'Save Draft'
                    : 'Publish Article'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {tabLoading && posts.length === 0 ? (
              <div className="p-4 space-y-3 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex items-center justify-between gap-4 py-2">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-16 h-12 rounded-lg bg-gray-200 shrink-0" />
                      <div className="space-y-2 flex-1 max-w-md">
                        <div className="h-4 bg-gray-200 rounded w-3/4" />
                        <div className="h-3 bg-gray-100 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="h-8 w-20 bg-gray-100 rounded-lg shrink-0" />
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="p-10 text-center text-xs text-gray-500">
                No blog articles yet. Click &ldquo;Write New Article&rdquo; to publish your first post.
              </div>
            ) : (
              posts.map((post) => (
                <div
                  key={post.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    {post.cover_image && (
                      <img
                        src={post.cover_image}
                        alt={post.title}
                        className="w-16 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/blog/${post.slug}`}
                          className="font-bold text-sm text-gray-900 hover:text-brand-orange"
                        >
                          {post.title}
                        </Link>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            post.status === 'published'
                              ? 'bg-emerald-100 text-emerald-700'
                              : post.status === 'scheduled'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {post.status === 'scheduled' && post.publish_at
                            ? `Scheduled: ${new Date(post.publish_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`
                            : post.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        /blog/{post.slug} • {new Date(post.created_at).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {post.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => handlePublishScheduledNow(post)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                        title="Publish this scheduled article right now"
                      >
                        Publish Now
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditPostEditor(post)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: BUYER REQUESTS MODERATION */}
      {activeTab === 'requests' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-base">Buyer Sourcing Requests Moderation</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Monitor buyer requests, enforce anti-spam quality, or close/delete abusive leads.
            </p>
          </div>
          {adminBuyerRequests.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-500">
              No buyer requests submitted yet.
            </div>
          ) : (
            adminBuyerRequests.map((br) => (
              <div key={br.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        br.status === 'open' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {br.status}
                    </span>
                    <span className="text-xs font-black text-gray-900">{br.title}</span>
                    <span className="text-[11px] text-brand-orange font-bold">
                      ({br.location_scope === 'lga' ? br.sub_region_name : br.location_scope === 'state' ? br.region_name : 'All Nigeria'})
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">{br.description}</p>
                  <p className="text-[11px] text-gray-500">
                    Buyer: <strong>{br.buyer_name}</strong> ({br.buyer_email} • {br.buyer_phone}) • Quotes: <strong>{br.quotes_count}/{br.max_quotes}</strong>
                  </p>
                </div>

                <div className="flex items-start gap-2 shrink-0">
                  {br.status === 'open' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`${API_URL}/buyer-requests/admin/${br.id}/status`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                          body: JSON.stringify({ status: 'closed' }),
                        });
                        if (res.ok) {
                          notify('Buyer request closed');
                          loadAdminData();
                        }
                      }}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold"
                    >
                      Close
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm('Delete this buyer request permanently?')) return;
                      const res = await fetch(`${API_URL}/buyer-requests/admin/${br.id}`, {
                        method: 'DELETE',
                        headers: getAuthHeaders(),
                      });
                      if (res.ok) {
                        notify('Buyer request deleted');
                        loadAdminData();
                      }
                    }}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: MARKET & PLATFORM INTELLIGENCE */}
      {activeTab === 'intelligence' && (
        <div className="space-y-6">
          {/* Row 1: Top Common Searches & Zero-Result Unmet Demand */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-black text-gray-900 text-sm">
                  Top Buyer Search Terms ({(marketIntel.topSearches || []).length})
                </h3>
                <p className="text-[11px] text-gray-500">
                  Most searched keywords across Nigeria with average matching ads.
                </p>
              </div>
              {(marketIntel.topSearches || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  Search telemetry will populate automatically as buyers search the marketplace.
                </div>
              ) : (
                <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                  {(marketIntel.topSearches || []).map((s: any, idx: number) => (
                    <div key={idx} className="px-4 py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-black text-gray-900">"{s.query}"</span>
                        <span className="ml-2 text-[11px] text-gray-500">
                          Avg {s.avg_results} ad(s)
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-brand-orange font-black text-[11px]">
                        {s.search_count} searches
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-black text-gray-900 text-sm">
                  Unmet Buyer Demand (Zero-Result Searches)
                </h3>
                <p className="text-[11px] text-gray-500">
                  Items buyers searched for that returned 0 listings — recruit sellers in these niches!
                </p>
              </div>
              {(marketIntel.zeroResultSearches || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No zero-result searches recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                  {(marketIntel.zeroResultSearches || []).map((s: any, idx: number) => (
                    <div key={idx} className="px-4 py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-black text-red-600">"{s.query}"</span>
                        {s.sample_location && (
                          <span className="ml-2 text-[11px] text-gray-500">• {s.sample_location}</span>
                        )}
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 font-black text-[11px]">
                        {s.search_count} missed
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Most Viewed Items */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-black text-gray-900 text-sm">
                Most Viewed Listings ({(marketIntel.mostViewed || []).length})
              </h3>
              <p className="text-[11px] text-gray-500">
                Highest-traffic products and sellers driving buyer engagement.
              </p>
            </div>
            <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {(marketIntel.mostViewed || []).map((item: any, idx: number) => (
                <div key={item.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <Link href={getAdPath(item)} className="font-black text-gray-900 hover:text-brand-orange">
                      #{idx + 1} • {item.title}
                    </Link>
                    <p className="text-[11px] text-gray-500">
                      {item.category_name || 'Uncategorized'} • Seller: {item.seller_shop_name || item.seller_name} • ₦
                      {Number(item.price || 0).toLocaleString('en-NG')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-black">
                      {Number(item.total_views || 0).toLocaleString()} views
                    </span>
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-bold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Row 3: Seller Price Change Log */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-black text-gray-900 text-sm">
                Price Change Intelligence ({(marketIntel.priceChanges || []).length})
              </h3>
              <p className="text-[11px] text-gray-500">
                Historical log of seller price drops and price increases across the marketplace.
              </p>
            </div>
            {(marketIntel.priceChanges || []).length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                No price edits recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                {(marketIntel.priceChanges || []).map((pc: any) => {
                  const isDrop = Number(pc.new_price) < Number(pc.old_price);
                  return (
                    <div key={pc.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-black text-gray-900">{pc.ad_title || `Ad #${pc.ad_id}`}</p>
                        <p className="text-[11px] text-gray-500">
                          Seller: {pc.seller_shop_name || pc.seller_name} •{' '}
                          {new Date(pc.created_at).toLocaleString('en-GB')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="line-through text-gray-400">
                          ₦{Number(pc.old_price || 0).toLocaleString('en-NG')}
                        </span>
                        <span className="font-black text-gray-900">
                          &rarr; ₦{Number(pc.new_price || 0).toLocaleString('en-NG')}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isDrop ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {Number(pc.change_pct) > 0 ? `+${pc.change_pct}%` : `${pc.change_pct}%`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: IN-CHAT CUSTOM QUOTES & DISPUTE AUDIT LEDGER */}
      {activeTab === 'chat-quotes' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-black text-gray-900 text-base">
                In-Chat Custom Order Quotes &amp; Dispute Audit Ledger ({adminChatQuotes.length})
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Immutable record of all per-buyer price, quantity, and specification updates issued in chat for JI Trust funds disbursement &amp; dispute resolution.
              </p>
            </div>
            <input
              type="text"
              value={quoteAuditSearch}
              onChange={(e) => setQuoteAuditSearch(e.target.value)}
              placeholder="Search quote #, escrow ref, buyer, seller..."
              className="px-3.5 py-2 border border-gray-300 rounded-xl text-xs outline-none focus:border-brand-orange w-full sm:w-64"
            />
          </div>

          {adminChatQuotes.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-500">
              No custom in-chat quotes recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {adminChatQuotes
                .filter((q) => {
                  if (!quoteAuditSearch.trim()) return true;
                  const s = quoteAuditSearch.toLowerCase();
                  return (
                    String(q.id).includes(s) ||
                    String(q.escrow_reference || '').toLowerCase().includes(s) ||
                    String(q.ad_title || '').toLowerCase().includes(s) ||
                    String(q.buyer_name || '').toLowerCase().includes(s) ||
                    String(q.seller_name || '').toLowerCase().includes(s) ||
                    String(q.seller_shop_name || '').toLowerCase().includes(s)
                  );
                })
                .map((q) => (
                  <div key={q.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-gray-900 text-white text-xs font-black">
                          Quote #{q.id}
                        </span>
                        <span className="text-sm font-black text-gray-900">{q.ad_title}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            q.status === 'paid_in_escrow'
                              ? 'bg-emerald-100 text-emerald-800'
                              : q.status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {q.status === 'paid_in_escrow' ? 'Paid in Escrow' : q.status}
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-400 font-semibold">
                        {new Date(q.created_at).toLocaleString('en-GB')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 text-xs">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Agreed Quote Breakdown</p>
                        <p className="font-black text-brand-orange text-sm mt-0.5">
                          ₦{Number(q.total_amount || 0).toLocaleString('en-NG')}
                        </p>
                        <p className="text-[11px] text-gray-600">
                          {q.quantity} × ₦{Number(q.unit_price || 0).toLocaleString('en-NG')} (Public Ad: ₦
                          {Number(q.ad_public_price || 0).toLocaleString('en-NG')})
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Seller</p>
                        <p className="font-bold text-gray-900 mt-0.5">
                          {q.seller_shop_name || q.seller_name}
                        </p>
                        <p className="text-[11px] text-gray-600">
                          {q.seller_email} • {q.seller_phone || 'No phone'}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Buyer</p>
                        <p className="font-bold text-gray-900 mt-0.5">{q.buyer_name}</p>
                        <p className="text-[11px] text-gray-600">
                          {q.buyer_email} • {q.buyer_phone || 'No phone'}
                        </p>
                      </div>
                    </div>

                    {(q.specifications || q.description) && (
                      <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200/80 text-xs space-y-1">
                        {q.specifications && (
                          <p className="text-gray-800">
                            <strong>Agreed Specifications:</strong> {q.specifications}
                          </p>
                        )}
                        {q.description && (
                          <p className="text-gray-800">
                            <strong>Agreed Delivery / Terms:</strong> {q.description}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                      <div>
                        {q.escrow_reference ? (
                          <span className="font-bold text-emerald-700">
                            Linked JI Trust Escrow: {q.escrow_reference} ({q.escrow_status || 'funded'}) • Net Seller Payout: ₦
                            {Number(q.escrow_seller_payout || 0).toLocaleString('en-NG')}
                          </span>
                        ) : (
                          <span className="text-[11px] text-gray-400 font-medium">
                            Thread #{q.thread_id}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {canPerm(adminAccess, 'chat.dispute_inspect') && q.thread_id && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectChatTarget({
                                mode: 'thread',
                                threadId: Number(q.thread_id),
                                contextType: 'chat_quote',
                                contextRef: `Quote #${q.id}`,
                                title: `Quote Audit Chat — ${q.ad_title || `Quote #${q.id}`}`,
                                subtitle: `Buyer: ${q.buyer_name} ↔ Seller: ${q.seller_shop_name || q.seller_name}`,
                                defaultReason: `Verifying agreed custom quote & delivery terms for Quote #${q.id}`,
                              })
                            }
                            className="px-2.5 py-1 bg-gray-900 hover:bg-brand-orange text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                          >
                            <MessageCircle className="w-3 h-3" /> Inspect Chat
                          </button>
                        )}
                        {q.escrow_reference && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('trust')}
                            className="text-xs font-black text-brand-orange hover:underline cursor-pointer"
                          >
                            Open in JI Trust Tab &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: NEWSLETTER & EMAIL CAMPAIGNS */}
      {activeTab === 'newsletter' && (
        <div className="space-y-6">
          {/* Subscriber KPIs + CSV Export */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-black text-gray-900 text-base">Newsletter Subscribers &amp; Resend Sync</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Automatically collects registration opt-ins &amp; footer signups and syncs contacts to Resend.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch(`${API_URL}/newsletter/admin/export-csv`, {
                      headers: getAuthHeaders(),
                    });
                    if (!res.ok) {
                      notify('Failed to export CSV');
                      return;
                    }
                    const blob = await res.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'ji_africa_subscribers.csv';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    window.URL.revokeObjectURL(url);
                    notify('Subscribers CSV downloaded!');
                  } catch {
                    notify('Error exporting CSV');
                  }
                }}
                className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 self-start"
              >
                <Download className="w-3.5 h-3.5 text-brand-orange" /> Export Active CSV
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-100">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Active Subscribers</p>
                <p className="text-2xl font-black text-brand-orange mt-1">
                  {newsletterData.stats.totalActive}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Registration Opt-In</p>
                <p className="text-2xl font-black text-gray-900 mt-1">
                  {newsletterData.stats.fromSignup}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Footer Signups</p>
                <p className="text-2xl font-black text-gray-900 mt-1">
                  {newsletterData.stats.fromFooter}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Verified Sellers</p>
                <p className="text-2xl font-black text-emerald-700 mt-1">
                  {newsletterData.stats.verifiedSellers}
                </p>
              </div>
            </div>
          </div>

          {/* Campaign Composer with Editable Featured Listings & Editable Recipients */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-gray-900 text-base">Compose &amp; Broadcast Newsletter Campaign</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Customize featured deals, edit the exact recipient email list, preview the HTML email, and send.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailPreview(true)}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-xl text-xs font-black flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5 text-brand-orange" /> Preview Email
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Email Subject Line *
                </label>
                <input
                  type="text"
                  value={campaignSubject}
                  onChange={(e) => setCampaignSubject(e.target.value)}
                  placeholder="e.g. This Week's Top Verified Deals on ji.africa"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Audience Preset
                </label>
                <select
                  value={campaignSegment}
                  onChange={(e) => {
                    const nextSeg = e.target.value as 'all' | 'verified_sellers' | 'buyers';
                    campaignSegmentRef.current = nextSeg;
                    setCampaignSegment(nextSeg);
                    setEditableRecipients(computeSegmentEmails(newsletterData.subscribers, nextSeg));
                  }}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm bg-white outline-none focus:border-brand-orange"
                >
                  <option value="all">All Active Subscribers ({newsletterData.stats.totalActive})</option>
                  <option value="verified_sellers">Verified Sellers Only ({newsletterData.stats.verifiedSellers})</option>
                  <option value="buyers">Buyers &amp; Guests Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Campaign Intro Message *
              </label>
              <textarea
                rows={3}
                value={campaignIntro}
                onChange={(e) => setCampaignIntro(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs leading-relaxed outline-none focus:border-brand-orange"
              />
            </div>

            {/* EDITABLE FEATURED ITEMS / ADS */}
            <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-200/80 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeHotDeals}
                    onChange={(e) => setIncludeHotDeals(e.target.checked)}
                    className="w-4 h-4 accent-brand-orange"
                  />
                  <span className="text-xs font-black text-gray-900">
                    Include Featured Deals ({selectedCampaignDeals.length} selected)
                  </span>
                </label>

                {includeHotDeals && (
                  <div className="flex items-center gap-2">
                    <select
                      value={adToAddId}
                      onChange={(e) => setAdToAddId(e.target.value)}
                      className="px-2.5 py-1.5 border border-gray-300 rounded-xl text-xs bg-white outline-none focus:border-brand-orange max-w-[230px]"
                    >
                      <option value="">+ Select listing to add...</option>
                      {newsletterData.availableAds
                        .filter((a) => !selectedCampaignDeals.some((s) => Number(s.id) === Number(a.id)))
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.title} (₦{Number(a.price || 0).toLocaleString('en-NG')})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!adToAddId}
                      onClick={() => {
                        const found = newsletterData.availableAds.find(
                          (a) => Number(a.id) === Number(adToAddId)
                        );
                        if (found) {
                          setSelectedCampaignDeals((prev) => [...prev, found]);
                          setAdToAddId('');
                        }
                      }}
                      className="px-3 py-1.5 bg-gray-900 text-white rounded-xl text-xs font-black flex items-center gap-1 disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                )}
              </div>

              {includeHotDeals && (
                selectedCampaignDeals.length === 0 ? (
                  <p className="text-xs text-gray-500 py-2">
                    No deals selected. Pick a listing from the dropdown above to attach it to this email.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {selectedCampaignDeals.map((deal, idx) => (
                      <div
                        key={deal.id}
                        className="p-2.5 rounded-xl border border-gray-200 bg-white flex items-center justify-between gap-2 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">{deal.title}</p>
                          <p className="text-xs font-black text-brand-orange">
                            ₦{Number(deal.price || 0).toLocaleString('en-NG')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            title="Move earlier"
                            onClick={() => {
                              if (idx === 0) return;
                              const copy = [...selectedCampaignDeals];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              setSelectedCampaignDeals(copy);
                            }}
                            className="p-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 disabled:opacity-30"
                          >
                            <ArrowLeftIcon className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedCampaignDeals.length - 1}
                            title="Move later"
                            onClick={() => {
                              if (idx === selectedCampaignDeals.length - 1) return;
                              const copy = [...selectedCampaignDeals];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              setSelectedCampaignDeals(copy);
                            }}
                            className="p-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 disabled:opacity-30"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Remove from newsletter"
                            onClick={() =>
                              setSelectedCampaignDeals((prev) =>
                                prev.filter((item) => Number(item.id) !== Number(deal.id))
                              )
                            }
                            className="p-1 rounded bg-red-50 hover:bg-red-100 text-red-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* EDITABLE RECIPIENT EMAIL LIST */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black text-gray-900">
                    Editable Recipient List ({editableRecipients.length} email{editableRecipients.length === 1 ? '' : 's'} will receive this campaign)
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Remove any address with &times; or add extra emails manually before sending.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditableRecipients(computeSegmentEmails(newsletterData.subscribers, campaignSegment))
                  }
                  className="text-[11px] font-black text-brand-orange hover:underline"
                >
                  Reset to Preset ({computeSegmentEmails(newsletterData.subscribers, campaignSegment).length})
                </button>
              </div>

              {/* Add Email(s) Input */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newRecipientInput}
                  onChange={(e) => setNewRecipientInput(e.target.value)}
                  placeholder="Add email(s) separated by comma or space..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white outline-none focus:border-brand-orange"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-700 px-2">
                  <input
                    type="checkbox"
                    checked={saveNewToDb}
                    onChange={(e) => setSaveNewToDb(e.target.checked)}
                    className="accent-brand-orange"
                  />
                  Save to subscribers
                </label>
                <button
                  type="button"
                  disabled={!newRecipientInput.trim()}
                  onClick={async () => {
                    const parsed = Array.from(
                      new Set(
                        newRecipientInput
                          .split(/[\s,;]+/)
                          .map((e) => e.trim().toLowerCase())
                          .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
                      )
                    );
                    if (parsed.length === 0) {
                      notify('Enter at least one valid email address');
                      return;
                    }
                    setEditableRecipients((prev) => Array.from(new Set([...prev, ...parsed])));
                    setNewRecipientInput('');
                    if (saveNewToDb) {
                      try {
                        const res = await fetch(`${API_URL}/newsletter/admin/subscribers`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                          body: JSON.stringify({ emails: parsed }),
                        });
                        if (res.ok) {
                          notify(`Added ${parsed.length} email(s) & saved to subscriber list`);
                          loadAdminData();
                        }
                      } catch {}
                    } else {
                      notify(`Added ${parsed.length} email(s) to this send list`);
                    }
                  }}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Email
                </button>
              </div>

              {/* Recipient Chips */}
              {editableRecipients.length === 0 ? (
                <p className="text-xs text-red-600 font-bold py-2">
                  Recipient list is empty. Add at least one email address above to broadcast.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2.5 bg-white rounded-xl border border-gray-200">
                  {editableRecipients.map((em) => (
                    <span
                      key={em}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-bold text-gray-800"
                    >
                      <span>{em}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${em}`}
                        onClick={() =>
                          setEditableRecipients((prev) => prev.filter((item) => item !== em))
                        }
                        className="text-gray-500 hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Test Preview */}
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={testRecipientEmail}
                  onChange={(e) => setTestRecipientEmail(e.target.value)}
                  placeholder="Test email (e.g. aminulive@gmail.com)"
                  className="px-3 py-2 border border-gray-300 rounded-xl text-xs outline-none focus:border-brand-orange w-56"
                />
                <button
                  type="button"
                  disabled={sendingCampaign || !testRecipientEmail.trim()}
                  onClick={async () => {
                    setSendingCampaign(true);
                    try {
                      const res = await fetch(`${API_URL}/newsletter/admin/send`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                        body: JSON.stringify({
                          subject: campaignSubject,
                          intro_text: campaignIntro,
                          segment: campaignSegment,
                          include_deals: includeHotDeals,
                          selected_ad_ids: includeHotDeals ? selectedCampaignDeals.map((d) => d.id) : [],
                          test_email: testRecipientEmail.trim(),
                        }),
                      });
                      const data = await res.json().catch(() => ({}));
                      notify(res.ok ? data.message || 'Test email sent!' : data.error || 'Failed to send test');
                    } catch {
                      notify('Network error sending test');
                    } finally {
                      setSendingCampaign(false);
                    }
                  }}
                  className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-xl text-xs font-black disabled:opacity-50"
                >
                  Send Test
                </button>
              </div>

              {/* Live Broadcast */}
              <button
                type="button"
                disabled={
                  sendingCampaign ||
                  !campaignSubject.trim() ||
                  !campaignIntro.trim() ||
                  editableRecipients.length === 0
                }
                onClick={async () => {
                  if (
                    !confirm(
                      `Broadcast this newsletter campaign now to ${editableRecipients.length} selected recipient(s)?`
                    )
                  )
                    return;
                  setSendingCampaign(true);
                  try {
                    const res = await fetch(`${API_URL}/newsletter/admin/send`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                      body: JSON.stringify({
                        subject: campaignSubject,
                        intro_text: campaignIntro,
                        segment: 'custom',
                        include_deals: includeHotDeals,
                        selected_ad_ids: includeHotDeals ? selectedCampaignDeals.map((d) => d.id) : [],
                        custom_recipients: editableRecipients,
                      }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) {
                      notify(data.message || 'Campaign broadcast sent!');
                      loadAdminData();
                    } else {
                      notify(data.error || 'Failed to send campaign');
                    }
                  } catch {
                    notify('Network error broadcasting campaign');
                  } finally {
                    setSendingCampaign(false);
                  }
                }}
                className="px-5 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {sendingCampaign ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Broadcast to {editableRecipients.length} Recipient(s)
              </button>
            </div>
          </div>

          {/* Campaign Logs & Manageable Subscribers Database */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm">Sent Campaign History</h3>
              </div>
              {newsletterData.campaigns.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No campaigns broadcast yet.
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {newsletterData.campaigns.map((c) => (
                    <div key={c.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-black text-gray-900">{c.subject}</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {new Date(c.created_at).toLocaleDateString('en-GB')}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                        {c.recipients_count} sent
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm">Saved Subscribers Database</h3>
              </div>
              {newsletterData.subscribers.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No subscribers recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                  {newsletterData.subscribers.map((s) => (
                    <div key={s.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-gray-800 truncate">{s.email}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold uppercase">
                          {s.source || 'signup'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black ${
                            s.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {s.is_active ? 'Active' : 'Unsubscribed'}
                        </span>
                        <button
                          type="button"
                          title="Delete subscriber"
                          onClick={async () => {
                            if (!confirm(`Remove ${s.email} permanently from subscriber list?`)) return;
                            const res = await fetch(`${API_URL}/newsletter/admin/subscribers/${s.id}`, {
                              method: 'DELETE',
                              headers: getAuthHeaders(),
                            });
                            if (res.ok) {
                              notify('Subscriber removed');
                              loadAdminData();
                            }
                          }}
                          className="p-1 rounded bg-red-50 hover:bg-red-100 text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* LIVE EMAIL PREVIEW MODAL */}
          {showEmailPreview && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
                <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-sm font-black text-gray-900">Mobile Email Preview</h3>
                  <button
                    type="button"
                    onClick={() => setShowEmailPreview(false)}
                    className="p-1 text-gray-500 hover:text-gray-900"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-4 overflow-y-auto bg-gray-50 space-y-4">
                  <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                    <div className="bg-brand-orange p-5 text-white">
                      <p className="text-base font-black">ji.africa</p>
                      <h4 className="text-lg font-extrabold mt-1 leading-snug">{campaignSubject}</h4>
                    </div>
                    <div className="p-5 space-y-4">
                      <p className="text-xs text-gray-700 whitespace-pre-line leading-relaxed">
                        {campaignIntro}
                      </p>
                      {includeHotDeals &&
                        selectedCampaignDeals.map((d) => (
                          <div
                            key={d.id}
                            className="p-3.5 rounded-xl border border-gray-200 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-black text-gray-900 truncate">{d.title}</p>
                              <p className="text-sm font-black text-brand-orange mt-0.5">
                                ₦{Number(d.price || 0).toLocaleString('en-NG')}
                              </p>
                            </div>
                            <span className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-[11px] font-bold shrink-0">
                              View Deal &rarr;
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: FEATURED ADS CURATION & PRIORITY LABELS (TIER 1 SUPER ADMIN ONLY) */}
      {activeTab === 'featured' && canPerm(adminAccess, 'featured.manage') && (
        <FeaturedAdsPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          notify={notify}
          onCountChange={handleFeaturedCountChange}
        />
      )}

      {/* TAB: FULL SITE CMS STUDIO */}
      {activeTab === 'cms' && canPerm(adminAccess, 'cms.view') && (
        <SiteCmsPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          notify={notify}
          canDelete={canPerm(adminAccess, 'cms.delete')}
          canMaintenance={canPerm(adminAccess, 'cms.maintenance')}
        />
      )}

      {/* TAB: CMS MEDIA LIBRARY */}
      {activeTab === 'media' && canPerm(adminAccess, 'cms.view') && (
        <MediaLibraryPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          notify={notify}
          canManageBranding={canPerm(adminAccess, 'branding.manage')}
          canDelete={canPerm(adminAccess, 'cms.delete')}
        />
      )}

      {/* Reusable Category Thumbnail Picker Modal */}
      <MediaLibraryModal
        isOpen={Boolean(categoryMediaPickerId)}
        onClose={() => setCategoryMediaPickerId(null)}
        initialFolder="categories"
        title="Choose Category Photo from Media Library"
        apiUrl={API_URL}
        getAuthHeaders={getAuthHeaders}
        onSelect={(asset) => {
          if (categoryMediaPickerId) {
            void handleSelectCategoryThumbFromLibrary(categoryMediaPickerId, asset.url);
          }
        }}
      />

      {/* TAB: PLATFORM AUTOMATION CONTROL CENTER (TIER 1 SUPER ADMIN ONLY) */}
      {activeTab === 'automation' && canPerm(adminAccess, 'automation.manage') && (
        <AutomationControlPanel
          apiUrl={API_URL}
          getAuthHeaders={getAuthHeaders}
          onToast={notify}
        />
      )}

      {/* TAB: ADMIN ACTIVITY AUDIT LOG (TIER 1 SUPER ADMIN ONLY) */}
      {activeTab === 'audit' && canPerm(adminAccess, 'audit.view') && (
        <AuditLogPanel apiUrl={API_URL} getAuthHeaders={getAuthHeaders} />
      )}

      {/* TAB 5: CONTACT INBOX */}
      {activeTab === 'messages' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-base">Support &amp; Contact Inquiries</h2>
          </div>
          {messages.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-500">
              No contact messages received yet.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-gray-900">{m.full_name}</span>
                    <span className="text-xs text-gray-500">({m.email})</span>
                    {m.status === 'unread' && (
                      <span className="bg-brand-orange text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-gray-700">{m.subject || 'General Inquiry'}</p>
                  <p className="text-xs text-gray-600 leading-relaxed">{m.message}</p>
                  <p className="text-[10px] text-gray-400">
                    {new Date(m.created_at).toLocaleString('en-GB')}
                  </p>
                </div>

                <div className="flex items-start gap-2 shrink-0">
                  <a
                    href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject || 'ji.africa Support')}`}
                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-bold"
                  >
                    Reply via Email
                  </a>
                  {m.status === 'unread' && (
                    <button
                      type="button"
                      onClick={() => handleMarkMessageRead(m.id)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* High-Stakes Escrow Resolution Confirmation Modal */}
      {pendingTrustAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-gray-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <h3 className="text-base font-black text-gray-900">
              {pendingTrustAction.action === 'release_to_seller'
                ? 'Confirm Release to Seller?'
                : pendingTrustAction.action === 'refund_buyer'
                ? 'Approve & Mark as Refunded?'
                : pendingTrustAction.action === 'mark_refund_sent'
                ? 'Confirm Bank Refund Sent to Buyer?'
                : 'Confirm Bank Payout Disbursed?'}
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Order <strong>{pendingTrustAction.order.reference}</strong> (
              <strong>
                ₦{Number(pendingTrustAction.order.item_amount || 0).toLocaleString('en-NG')}
              </strong>
              ) —{' '}
              {pendingTrustAction.action === 'release_to_seller'
                ? `Unlock ₦${Number(pendingTrustAction.order.seller_payout_amount || 0).toLocaleString('en-NG')} for seller payout?`
                : pendingTrustAction.action === 'refund_buyer'
                ? `Approve full buyer refund for ${pendingTrustAction.order.buyer_name} and queue for bank transfer?`
                : pendingTrustAction.action === 'mark_refund_sent'
                ? `Confirm that ₦${Number(pendingTrustAction.order.item_amount || 0).toLocaleString('en-NG')} has been refunded to ${pendingTrustAction.order.buyer_name}'s bank account?`
                : `Mark seller payout for ${pendingTrustAction.order.seller_shop_name || pendingTrustAction.order.seller_name} as disbursed?`}
            </p>
            {(pendingTrustAction.action === 'mark_paid_out' ||
              pendingTrustAction.action === 'mark_refund_sent') && (
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                  Bank Transfer Reference (Optional)
                </label>
                <input
                  type="text"
                  value={trustRefInput}
                  onChange={(e) => setTrustRefInput(e.target.value)}
                  placeholder={
                    pendingTrustAction.action === 'mark_refund_sent'
                      ? 'e.g. NIP-REFUND-20261228...'
                      : 'e.g. NIP-PAYOUT-20261228...'
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-mono outline-none focus:border-brand-orange"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={resolvingTrustModal}
                onClick={() => {
                  setPendingTrustAction(null);
                  setTrustRefInput('');
                }}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resolvingTrustModal}
                onClick={async () => {
                  setResolvingTrustModal(true);
                  try {
                    await handleResolveTrust(
                      pendingTrustAction.order.id,
                      pendingTrustAction.action,
                      trustRefInput
                    );
                  } finally {
                    setResolvingTrustModal(false);
                    setPendingTrustAction(null);
                    setTrustRefInput('');
                  }
                }}
                className={`px-4 py-2 rounded-xl text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer ${
                  pendingTrustAction.action === 'refund_buyer'
                    ? 'bg-red-600 hover:bg-red-700'
                    : pendingTrustAction.action === 'mark_refund_sent'
                    ? 'bg-indigo-700 hover:bg-indigo-800'
                    : pendingTrustAction.action === 'release_to_seller'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-gray-900 hover:bg-black'
                }`}
              >
                {resolvingTrustModal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audited Read-Only Dispute Chat Inspector Modal (Tier 1 & Tier 2 ONLY) */}
      <DisputeChatInspectorModal
        target={inspectChatTarget}
        apiUrl={API_URL}
        getAuthHeaders={getAuthHeaders}
        onClose={() => setInspectChatTarget(null)}
      />
    </div>
  );
}