'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Globe,
  Search,
  Upload,
  Link2,
  Package,
  Truck,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Download,
  Pause,
  Play,
  Trash2,
  ShieldCheck,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Camera,
  Store,
  MessageCircle,
  Send,
  KeyRound,
  Copy,
  Eye,
  EyeOff,
  MapPin,
  Warehouse,
  Plane,
  RotateCcw,
} from 'lucide-react';
import { AdminAccessInfo } from '../../lib/adminRbac';

interface DropshipStudioPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  adminAccess: AdminAccessInfo | null;
  onNotify: (msg: string) => void;
  onStatsChanged?: () => void;
}

interface PricingPreview {
  mode: string;
  fulfillmentType: string;
  sourceCurrency: string;
  sourcePrice: number;
  billableWeightKg: number;
  weightEstimated: boolean;
  itemCostNgn: number;
  intlFreightNgn: number;
  clearingBufferNgn: number;
  landedCostNgn: number;
  paystackFeeNgn: number;
  listedPriceNgn: number;
  estimatedNetProfitNgn: number;
  actualMarginPct: number;
  freightSharePct: number;
  warnings: string[];
}

interface CandidateItem {
  _key: string;
  external_product_id?: string;
  sku?: string;
  supplier_code: string;
  mode: 'cross_border_dropship' | 'local_affiliate';
  title: string;
  description?: string;
  images: string[];
  source_price: number;
  source_currency: string;
  weight_kg?: number;
  freight_tier?: string;
  category_name?: string;
  category_id?: number;
  subcategory?: string;
  secondary_category_id?: number | null;
  secondary_category_name?: string;
  secondary_subcategory?: string;
  brand?: string;
  external_url?: string;
  external_affiliate_url?: string;
  estimated_delivery_label?: string;
  stock_quantity?: number | null;
  variants?: any[];
  pricing: PricingPreview;
}

const MILESTONE_OPTIONS = [
  { value: 'awaiting_sourcing', label: 'Awaiting Supplier Order' },
  { value: 'ordered_from_supplier', label: 'Ordered from Supplier' },
  { value: 'at_origin_hub', label: 'Received at Origin Hub' },
  { value: 'in_transit_nigeria', label: 'In Transit to Nigeria (Air)' },
  { value: 'cleared_lagos', label: 'Cleared Lagos Customs' },
  { value: 'out_for_local_delivery', label: 'Out for Local Delivery' },
  { value: 'delivered', label: 'Delivered (Starts 48h Inspection)' },
];

const DROPSHIP_CSV_SAMPLE = `title,source_price,source_currency,weight_kg,freight_tier,category_name,subcategory,image_url,external_url,description
"Ultra Pro Bluetooth Smartwatch AMOLED",12.5,USD,0.35,sensitive,"Phones & Tablets","Accessories","https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800","https://cjdropshipping.com","Water-resistant AMOLED smartwatch with heart-rate monitor and Bluetooth calling."
"Minimalist Polarized Aviator Sunglasses",5.8,USD,0.2,normal,"Fashion","Accessories","https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800","https://1688.com","UV400 polarized lenses with lightweight alloy frame."`;

const AFFILIATE_CSV_SAMPLE = `title,price,partner,category_name,subcategory,image_url,affiliate_url,description
"Oraimo FreePods Lite Wireless Earbuds",21500,jumia_affiliate,"Phones & Tablets","Accessories","https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800","https://www.jumia.com.ng/","Official Jumia Nigeria affiliate listing with fast nationwide dispatch."`;

function formatNaira(n: number | string | null | undefined) {
  return `₦${Math.round(Number(n || 0)).toLocaleString('en-NG')}`;
}

function getFirstImage(raw: any): string {
  if (!raw) return 'https://placehold.co/160x120/f8fafc/94a3b8?text=JI+Global';
  if (Array.isArray(raw)) return raw[0] || 'https://placehold.co/160x120/f8fafc/94a3b8?text=JI+Global';
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed[0]) return parsed[0];
    } catch {}
    return raw;
  }
  return 'https://placehold.co/160x120/f8fafc/94a3b8?text=JI+Global';
}

export default function DropshipStudioPanel({
  apiUrl,
  getAuthHeaders,
  adminAccess,
  onNotify,
  onStatsChanged,
}: DropshipStudioPanelProps) {
  const isSuperAdmin = adminAccess?.tier === 1;

  const [subTab, setSubTab] = useState<'import' | 'catalog' | 'orders' | 'chats' | 'settings'>('import');
  const [importSource, setImportSource] = useState<'cj' | 'bulk_csv' | 'affiliate'>('cj');

  // Overview + Config + Categories
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [config, setConfig] = useState<any>(null);
  const [storeAccount, setStoreAccount] = useState<any>(null);
  const [states, setStates] = useState<string[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<
    Array<{ key: string; label: string; defaultFee: number; states: string[] }>
  >([]);
  const [defaultStateRates, setDefaultStateRates] = useState<Record<string, number>>({});
  const [flatFeeInput, setFlatFeeInput] = useState('4000');
  const [zoneFeeInputs, setZoneFeeInputs] = useState<Record<string, string>>({});
  const [stateFilter, setStateFilter] = useState('');
  const [categories, setCategories] = useState<
    Array<{
      id: number;
      name: string;
      subcategories?: string[] | string;
      category_tree?: Array<{ name: string; children?: any[] }>;
    }>
  >([]);

  const getSubcategoriesForCat = useCallback(
    (catIdStr: string | number | null | undefined): string[] => {
      if (!catIdStr) return [];
      const cat = categories.find((c) => Number(c.id) === Number(catIdStr));
      if (!cat) return [];
      if (Array.isArray(cat.category_tree) && cat.category_tree.length > 0) {
        return cat.category_tree.map((n) => String(n?.name || '').trim()).filter(Boolean);
      }
      if (Array.isArray(cat.subcategories)) {
        return cat.subcategories.map((s) => String(s || '').trim()).filter(Boolean);
      }
      if (typeof cat.subcategories === 'string' && cat.subcategories.trim()) {
        try {
          const parsed = JSON.parse(cat.subcategories);
          if (Array.isArray(parsed)) {
            return parsed
              .map((item: any) => (typeof item === 'string' ? item : item?.name || ''))
              .map((s: string) => s.trim())
              .filter(Boolean);
          }
        } catch {
          return cat.subcategories
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
      return [];
    },
    [categories]
  );
  const [summary, setSummary] = useState({
    totalProducts: 0,
    pendingApproval: 0,
    liveProducts: 0,
    liveAffiliate: 0,
    pausedProducts: 0,
    activeOrders: 0,
    totalOrders: 0,
    unreadChats: 0,
  });

  // CJ Search State
  const [cjKeyword, setCjKeyword] = useState('');
  const [cjMaxUsd, setCjMaxUsd] = useState('35');
  const [cjLoading, setCjLoading] = useState(false);
  const [cjError, setCjError] = useState('');
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});
  const [defaultCategoryId, setDefaultCategoryId] = useState<string>('');
  const [importing, setImporting] = useState(false);

  // Bulk CSV / JSON State
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkPartner, setBulkPartner] = useState('1688_agent');
  const [parsingBulk, setParsingBulk] = useState(false);

  // Mode A Single Affiliate Form
  const [affTitle, setAffTitle] = useState('');
  const [affPrice, setAffPrice] = useState('');
  const [affPartner, setAffPartner] = useState<'jumia_affiliate' | 'konga_affiliate'>('jumia_affiliate');
  const [affImage, setAffImage] = useState('');
  const [affUrl, setAffUrl] = useState('');
  const [affDesc, setAffDesc] = useState('');
  const [affBulkText, setAffBulkText] = useState('');

  // Catalog & Approvals State
  const [catalog, setCatalog] = useState<any[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState<
    'all' | 'pending_approval' | 'approved' | 'affiliate' | 'paused' | 'rejected'
  >('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [busyProductId, setBusyProductId] = useState<number | null>(null);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [syncingPrices, setSyncingPrices] = useState(false);

  // Fulfillment Queue State
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderDrafts, setOrderDrafts] = useState<Record<number, any>>({});
  const [savingOrderId, setSavingOrderId] = useState<number | null>(null);

  // 1-Click CJdropshipping Order Dispatch & Tracking Sync State
  const [cjModalOrder, setCjModalOrder] = useState<any | null>(null);
  const [cjPrepLoading, setCjPrepLoading] = useState(false);
  const [cjPrepError, setCjPrepError] = useState('');
  const [cjPrepData, setCjPrepData] = useState<any | null>(null);
  const [cjDestMode, setCjDestMode] = useState<'china_warehouse' | 'direct_nigeria'>('china_warehouse');
  const [cjSelectedVid, setCjSelectedVid] = useState('');
  const [cjSelectedLogistic, setCjSelectedLogistic] = useState('');
  const [cjQuantity, setCjQuantity] = useState(1);
  const [cjPayWithBalance, setCjPayWithBalance] = useState(false);
  const [cjDestForm, setCjDestForm] = useState({
    recipientName: '',
    phone: '',
    province: 'Guangdong',
    city: 'Guangzhou',
    address: '',
    zip: '510000',
    shippingMark: 'JI-GLOBAL',
  });
  const [submittingCj, setSubmittingCj] = useState(false);
  const [syncingCjOrderId, setSyncingCjOrderId] = useState<number | null>(null);
  const [cjTrackingEvents, setCjTrackingEvents] = useState<
    Record<number, Array<{ acceptAddress: string; acceptTime: string; remark: string }>>
  >({});

  // Settings Draft State (Super Admin)
  const [cfgDraft, setCfgDraft] = useState<any>(null);
  const [cjKeyInput, setCjKeyInput] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingCj, setTestingCj] = useState(false);
  const [showAllStates, setShowAllStates] = useState(false);

  // JI Global Storefront Branding State (Super Admin)
  const [storeDraft, setStoreDraft] = useState({
    shop_name: 'JI Global',
    shop_address: 'Lagos Hub • Nationwide Delivery',
    shop_description: '',
    phone: '',
    whatsapp_link: '',
    instagram: '',
    facebook: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [bannerPreview, setBannerPreview] = useState<string>('');
  const [savingStorefront, setSavingStorefront] = useState(false);

  // Inline Catalog Product Quick Edit State (Super Admin)
  const [editingCatalogId, setEditingCatalogId] = useState<number | null>(null);
  const [catalogEditDraft, setCatalogEditDraft] = useState<{
    title: string;
    category_id: string;
    subcategory: string;
    secondary_category_id: string;
    secondary_subcategory: string;
    weight_kg: string;
    freight_tier: string;
    manual_price_ngn: string;
    extra_delivery_fee_ngn: string;
  }>({
    title: '',
    category_id: '',
    subcategory: '',
    secondary_category_id: '',
    secondary_subcategory: '',
    weight_kg: '0.35',
    freight_tier: 'normal',
    manual_price_ngn: '',
    extra_delivery_fee_ngn: '0',
  });
  const [savingCatalogEdit, setSavingCatalogEdit] = useState(false);

  // JI Global Direct Login Credentials State (Super Admin Tier 1 ONLY)
  const [loginEmailDraft, setLoginEmailDraft] = useState('jiglobal@ji.africa');
  const [loginPasswordDraft, setLoginPasswordDraft] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);

  // Built-In JI Global Buyer Chat Inbox State (Tier 1 & Tier 2)
  const [chatThreads, setChatThreads] = useState<any[]>([]);
  const [chatsLoading, setChatsLoading] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
  const [activeThreadInfo, setActiveThreadInfo] = useState<any>(null);
  const [threadMessages, setThreadMessages] = useState<any[]>([]);
  const [threadMessagesLoading, setThreadMessagesLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [jiGlobalAccountId, setJiGlobalAccountId] = useState<number | null>(null);

  const getJsonHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    }),
    [getAuthHeaders]
  );

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setOverviewError('');
    try {
      const res = await fetch(`${apiUrl}/dropship/overview`, { headers: getAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setConfig(data.config || null);
        setCfgDraft(
          data.config
            ? {
                ...data.config,
                state_delivery_rates: { ...(data.config.state_delivery_rates || {}) },
                china_warehouse: { ...(data.config.china_warehouse || {}) },
              }
            : null
        );
        if (Array.isArray(data.zones)) {
          setDeliveryZones(data.zones);
          setZoneFeeInputs((prev) => {
            const next = { ...prev };
            for (const z of data.zones) {
              if (next[z.key] === undefined) {
                next[z.key] = String(z.defaultFee ?? 4500);
              }
            }
            return next;
          });
        }
        if (data.defaultStateRates && typeof data.defaultStateRates === 'object') {
          setDefaultStateRates(data.defaultStateRates);
        }
        setStoreAccount(data.storeAccount || null);
        if (data.storeAccount) {
          setStoreDraft({
            shop_name: data.storeAccount.shop_name || data.storeAccount.full_name || 'JI Global',
            shop_address: data.storeAccount.shop_address || 'Lagos Hub • Nationwide Delivery',
            shop_description: data.storeAccount.shop_description || '',
            phone: data.storeAccount.phone || '',
            whatsapp_link: data.storeAccount.whatsapp_link || '',
            instagram: data.storeAccount.instagram || '',
            facebook: data.storeAccount.facebook || '',
          });
          setLogoPreview(data.storeAccount.profile_image || '');
          setBannerPreview(data.storeAccount.shop_image || '');
          if (data.storeAccount.email) setLoginEmailDraft(data.storeAccount.email);
          if (data.storeAccount.id) setJiGlobalAccountId(Number(data.storeAccount.id));
        }
        setStates(Array.isArray(data.states) ? data.states : []);
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        if (data.summary) setSummary(data.summary);
      } else {
        const msg = data.error || `Could not load Dropship Studio overview (HTTP ${res.status}).`;
        setOverviewError(msg);
        onNotify(msg);
      }
    } catch {
      const msg = 'Network error loading Dropship Studio.';
      setOverviewError(msg);
      onNotify(msg);
    } finally {
      setLoadingOverview(false);
    }
  }, [apiUrl, getAuthHeaders, onNotify]);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const qs = new URLSearchParams({ filter: catalogFilter });
      if (catalogSearch.trim()) qs.set('search', catalogSearch.trim());
      const res = await fetch(`${apiUrl}/dropship/catalog?${qs.toString()}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCatalog(Array.isArray(data.products) ? data.products : []);
      }
    } catch {
      onNotify('Could not load Dropship catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, [apiUrl, catalogFilter, catalogSearch, getAuthHeaders, onNotify]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/orders`, { headers: getAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const list = Array.isArray(data.orders) ? data.orders : [];
        setOrders(list);
        const drafts: Record<number, any> = {};
        for (const o of list) {
          drafts[o.id] = {
            milestone_status: o.milestone_status || 'awaiting_sourcing',
            supplier_order_ref: o.supplier_order_ref || '',
            consolidation_batch: o.consolidation_batch || '',
            intl_awb_no: o.intl_awb_no || '',
            local_courier: o.local_courier || 'GIGL',
            local_tracking_no: o.local_tracking_no || '',
            admin_notes: o.admin_notes || '',
          };
        }
        setOrderDrafts(drafts);
      }
    } catch {
      onNotify('Could not load Fulfillment Queue.');
    } finally {
      setOrdersLoading(false);
    }
  }, [apiUrl, getAuthHeaders, onNotify]);

  const loadChats = useCallback(async () => {
    setChatsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/chats`, { headers: getAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const list = Array.isArray(data.threads) ? data.threads : [];
        setChatThreads(list);
        if (data.storeAccountId) setJiGlobalAccountId(Number(data.storeAccountId));
        if (list.length > 0 && !activeThreadId) {
          setActiveThreadId(Number(list[0].id));
        }
      }
    } catch {
      onNotify('Could not load JI Global buyer chats.');
    } finally {
      setChatsLoading(false);
    }
  }, [activeThreadId, apiUrl, getAuthHeaders, onNotify]);

  const loadThreadMessages = useCallback(
    async (threadId: number) => {
      setThreadMessagesLoading(true);
      try {
        const res = await fetch(`${apiUrl}/dropship/chats/${threadId}`, {
          headers: getAuthHeaders(),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setActiveThreadInfo(data.thread || null);
          setThreadMessages(Array.isArray(data.messages) ? data.messages : []);
          if (data.storeAccountId) setJiGlobalAccountId(Number(data.storeAccountId));
          setChatThreads((prev) =>
            prev.map((t) => (Number(t.id) === threadId ? { ...t, unread_count: 0 } : t))
          );
        }
      } finally {
        setThreadMessagesLoading(false);
      }
    },
    [apiUrl, getAuthHeaders]
  );

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (subTab === 'catalog') void loadCatalog();
    if (subTab === 'orders') void loadOrders();
    if (subTab === 'chats') void loadChats();
  }, [subTab, loadCatalog, loadOrders, loadChats]);

  useEffect(() => {
    if (subTab === 'chats' && activeThreadId) {
      void loadThreadMessages(activeThreadId);
    }
  }, [subTab, activeThreadId, loadThreadMessages]);

  const handleSearchCj = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCjError('');
    setCjLoading(true);
    try {
      const qs = new URLSearchParams({
        keyword: cjKeyword.trim(),
        page: '1',
        size: '20',
      });
      if (cjMaxUsd && Number(cjMaxUsd) > 0) qs.set('maxPriceUsd', cjMaxUsd);

      const res = await fetch(`${apiUrl}/dropship/cj/search?${qs.toString()}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCjError(data.error || 'CJdropshipping search failed.');
        setCandidates([]);
        return;
      }
      const list: CandidateItem[] = (data.items || []).map((it: any, idx: number) => ({
        ...it,
        _key: `cj_${it.external_product_id || idx}_${idx}`,
      }));
      setCandidates(list);
      setSelectedKeys({});
      if (list.length === 0) {
        setCjError('No matching products returned from CJdropshipping for that query.');
      }
    } catch {
      setCjError('Network error contacting CJdropshipping API.');
    } finally {
      setCjLoading(false);
    }
  };

  const handleParseBulk = async (mode: 'cross_border_dropship' | 'local_affiliate') => {
    const rawText = mode === 'local_affiliate' ? affBulkText : bulkRawText;
    if (!rawText.trim()) {
      onNotify('Paste or upload a CSV or JSON product sheet first.');
      return;
    }
    setParsingBulk(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/parse-bulk`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          format: 'auto',
          rawText,
          defaultMode: mode,
          defaultPartner: mode === 'local_affiliate' ? affPartner : bulkPartner,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(data.error || 'Could not parse file.');
        return;
      }
      const list: CandidateItem[] = (data.items || []).map((it: any, idx: number) => ({
        ...it,
        _key: `bulk_${Date.now()}_${idx}`,
      }));
      setCandidates(list);
      const allSelected: Record<string, boolean> = {};
      list.forEach((it) => {
        allSelected[it._key] = true;
      });
      setSelectedKeys(allSelected);
      onNotify(`Loaded ${list.length} product(s) with live Naira landed-cost preview!`);
    } catch {
      onNotify('Network error parsing bulk sheet.');
    } finally {
      setParsingBulk(false);
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'bulk_csv' | 'affiliate'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      if (target === 'affiliate') setAffBulkText(content);
      else setBulkRawText(content);
      onNotify(`Loaded ${file.name}. Click "Preview Pricing" to review items.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddSingleAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affTitle.trim() || !affPrice || !affUrl.trim()) {
      onNotify('Title, Naira price, and official affiliate URL are required.');
      return;
    }
    setImporting(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/import`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          defaultCategoryId: defaultCategoryId ? Number(defaultCategoryId) : undefined,
          items: [
            {
              title: affTitle.trim(),
              source_price: Number(affPrice),
              source_currency: 'NGN',
              mode: 'local_affiliate',
              supplier_code: affPartner,
              images: affImage.trim() ? [affImage.trim()] : [],
              external_affiliate_url: affUrl.trim(),
              external_url: affUrl.trim(),
              description: affDesc.trim(),
            },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Affiliate partner listing submitted!');
        setAffTitle('');
        setAffPrice('');
        setAffImage('');
        setAffUrl('');
        setAffDesc('');
        await loadOverview();
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Could not save partner listing.');
      }
    } catch {
      onNotify('Network error saving partner listing.');
    } finally {
      setImporting(false);
    }
  };

  const selectedItems = candidates.filter((c) => selectedKeys[c._key]);

  const handleImportSelected = async () => {
    if (selectedItems.length === 0) {
      onNotify('Select at least one product first.');
      return;
    }
    setImporting(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/import`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          defaultCategoryId: defaultCategoryId ? Number(defaultCategoryId) : undefined,
          items: selectedItems,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || `Imported ${data.createdCount} item(s)!`);
        setSelectedKeys({});
        await loadOverview();
        onStatsChanged?.();
        if (!isSuperAdmin) {
          setSubTab('catalog');
          setCatalogFilter('pending_approval');
        }
      } else {
        onNotify(data.error || 'Import failed.');
      }
    } catch {
      onNotify('Network error importing products.');
    } finally {
      setImporting(false);
    }
  };

  const handleApproveItem = async (id: number) => {
    setBusyProductId(id);
    try {
      const res = await fetch(`${apiUrl}/dropship/catalog/${id}/approve`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Approved and published to JI Global!');
        await Promise.all([loadCatalog(), loadOverview()]);
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Approval failed.');
      }
    } finally {
      setBusyProductId(null);
    }
  };

  const handleBulkApproveAllPending = async () => {
    const pendingIds = catalog
      .filter((p) => p.approval_status === 'pending_approval')
      .map((p) => Number(p.id));
    if (pendingIds.length === 0) return;
    setBulkApproving(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/catalog/bulk-approve`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({ ids: pendingIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || `Approved ${pendingIds.length} listing(s)!`);
        await Promise.all([loadCatalog(), loadOverview()]);
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Bulk approval failed.');
      }
    } finally {
      setBulkApproving(false);
    }
  };

  const handleRejectItem = async (id: number) => {
    const reason = window.prompt('Optional reason for rejecting this listing:', 'Pricing or product fit needs adjustment');
    if (reason === null) return;
    setBusyProductId(id);
    try {
      const res = await fetch(`${apiUrl}/dropship/catalog/${id}/reject`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({ reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Listing rejected.');
        await Promise.all([loadCatalog(), loadOverview()]);
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Could not reject listing.');
      }
    } finally {
      setBusyProductId(null);
    }
  };

  const handleTogglePause = async (id: number, wantActive: boolean) => {
    setBusyProductId(id);
    try {
      const res = await fetch(`${apiUrl}/dropship/catalog/${id}/toggle-status`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify({ active: wantActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Status updated.');
        await Promise.all([loadCatalog(), loadOverview()]);
      } else {
        onNotify(data.error || 'Could not update status.');
      }
    } finally {
      setBusyProductId(null);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!window.confirm('Delete this JI Global listing permanently?')) return;
    setBusyProductId(id);
    try {
      const res = await fetch(`${apiUrl}/dropship/catalog/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Deleted.');
        await Promise.all([loadCatalog(), loadOverview()]);
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Delete failed.');
      }
    } finally {
      setBusyProductId(null);
    }
  };

  const handleSyncAllPrices = async () => {
    setSyncingPrices(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/sync-prices`, {
        method: 'POST',
        headers: getJsonHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'All active JI Global prices synchronized!');
        await Promise.all([loadOverview(), subTab === 'catalog' ? loadCatalog() : Promise.resolve()]);
      } else {
        onNotify(data.error || 'Sync failed.');
      }
    } finally {
      setSyncingPrices(false);
    }
  };

  const handleSaveConfig = async (andSync = false) => {
    if (!cfgDraft) return;
    setSavingConfig(true);
    try {
      const payload = {
        ...cfgDraft,
        ...(cjKeyInput.trim() ? { cj_api_key: cjKeyInput.trim() } : {}),
      };
      const res = await fetch(`${apiUrl}/dropship/config`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCjKeyInput('');
        setConfig(data.config);
        setCfgDraft({
          ...data.config,
          state_delivery_rates: { ...(data.config.state_delivery_rates || {}) },
          china_warehouse: { ...(data.config.china_warehouse || {}) },
        });
        onNotify(data.message || 'Settings saved!');
        if (andSync) {
          await handleSyncAllPrices();
        }
      } else {
        onNotify(data.error || 'Could not save settings.');
      }
    } finally {
      setSavingConfig(false);
    }
  };

  const handleApplyFlatDeliveryFee = () => {
    const val = Math.max(0, Math.round(Number(flatFeeInput || 0)));
    if (!Number.isFinite(val) || !cfgDraft) return;
    const nextRates: Record<string, number> = { ...(cfgDraft.state_delivery_rates || {}) };
    for (const st of states) {
      nextRates[st] = val;
    }
    setCfgDraft((prev: any) => ({
      ...prev,
      default_delivery_fee_ngn: val,
      state_delivery_rates: nextRates,
    }));
    onNotify(`Applied ${formatNaira(val)} to all ${states.length} states. Click "Save Delivery Fees" to publish.`);
  };

  const handleApplyZoneDeliveryFee = (zone: { key: string; label: string; states: string[] }) => {
    const val = Math.max(0, Math.round(Number(zoneFeeInputs[zone.key] ?? 0)));
    if (!Number.isFinite(val) || !cfgDraft) return;
    const nextRates: Record<string, number> = { ...(cfgDraft.state_delivery_rates || {}) };
    for (const st of zone.states) {
      nextRates[st] = val;
    }
    setCfgDraft((prev: any) => ({
      ...prev,
      state_delivery_rates: nextRates,
    }));
    onNotify(
      `Updated ${zone.label} (${zone.states.length} state${zone.states.length === 1 ? '' : 's'}) to ${formatNaira(val)}. Click Save to publish.`
    );
  };

  const handleResetDefaultStateRates = () => {
    if (!cfgDraft || Object.keys(defaultStateRates).length === 0) return;
    setCfgDraft((prev: any) => ({
      ...prev,
      default_delivery_fee_ngn: 4500,
      free_delivery_enabled: false,
      state_delivery_rates: { ...defaultStateRates },
    }));
    onNotify('Restored recommended 37-state delivery rates. Click Save to publish.');
  };

  const fetchCjPrepareForOrder = async (
    order: any,
    destMode: 'china_warehouse' | 'direct_nigeria',
    vidOverride?: string,
    qtyOverride?: number,
    preserveDestForm = false
  ) => {
    setCjPrepLoading(true);
    setCjPrepError('');
    try {
      const res = await fetch(`${apiUrl}/dropship/orders/${order.id}/cj-prepare`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          destinationMode: destMode,
          ...(vidOverride ? { vid: vidOverride } : {}),
          quantity: qtyOverride ?? (Number(order.order_quantity) || 1),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCjPrepError(data.error || 'Could not load CJ variants & live freight quotes.');
        setCjPrepData(null);
        return;
      }
      setCjPrepData(data);
      if (data.selectedVid) setCjSelectedVid(String(data.selectedVid));
      const opts = Array.isArray(data.freightOptions) ? data.freightOptions : [];
      setCjSelectedLogistic(opts[0]?.logisticName || '');
      if (!preserveDestForm) {
        if (destMode === 'china_warehouse') {
          const wh = data.chinaWarehouse || {};
          setCjDestForm({
            recipientName: wh.recipientName || '',
            phone: wh.phone || '',
            province: wh.province || 'Guangdong',
            city: wh.city || 'Guangzhou',
            address: wh.address || '',
            zip: wh.zip || '510000',
            shippingMark: wh.shippingMark || 'JI-GLOBAL',
          });
        } else {
          const bd = data.buyerDestination || {};
          setCjDestForm({
            recipientName: bd.recipientName || order.buyer_name || '',
            phone: bd.phone || order.buyer_phone || '',
            province: bd.province || order.delivery_state || 'Lagos',
            city: bd.city || order.delivery_state || 'Lagos',
            address: bd.address || order.delivery_address || '',
            zip: bd.zip || '100001',
            shippingMark: '',
          });
        }
      }
    } catch {
      setCjPrepError('Network error contacting CJdropshipping API.');
    } finally {
      setCjPrepLoading(false);
    }
  };

  const handleOpenCjDispatch = (order: any) => {
    const qty = Math.max(1, Number(order.order_quantity || 1));
    setCjModalOrder(order);
    setCjDestMode('china_warehouse');
    setCjSelectedVid('');
    setCjSelectedLogistic('');
    setCjQuantity(qty);
    setCjPayWithBalance(false);
    setCjPrepData(null);
    setCjPrepError('');
    void fetchCjPrepareForOrder(order, 'china_warehouse', undefined, qty, false);
  };

  const handleSubmitOrderToCj = async () => {
    if (!cjModalOrder) return;
    const selectedQuote = (cjPrepData?.freightOptions || []).find(
      (o: any) => o.logisticName === cjSelectedLogistic
    );
    setSubmittingCj(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/orders/${cjModalOrder.id}/cj-submit`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          destinationMode: cjDestMode,
          vid: cjSelectedVid,
          logisticName: cjSelectedLogistic,
          quantity: cjQuantity,
          payWithBalance: isSuperAdmin && cjPayWithBalance,
          shippingCostUsd: selectedQuote?.logisticPriceUsd ?? null,
          destination: cjDestForm,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || `Order sent to CJdropshipping (${data.cjOrderId})!`);
        setCjModalOrder(null);
        await Promise.all([loadOrders(), loadOverview()]);
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Could not submit order to CJdropshipping.');
      }
    } finally {
      setSubmittingCj(false);
    }
  };

  const handleSyncCjTracking = async (orderId: number) => {
    setSyncingCjOrderId(orderId);
    try {
      const res = await fetch(`${apiUrl}/dropship/orders/${orderId}/cj-sync`, {
        method: 'POST',
        headers: getJsonHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Synced live status from CJdropshipping!');
        if (Array.isArray(data.trackingEvents) && data.trackingEvents.length > 0) {
          setCjTrackingEvents((prev) => ({ ...prev, [orderId]: data.trackingEvents }));
        }
        await loadOrders();
      } else {
        onNotify(data.error || 'Could not sync CJ order status.');
      }
    } finally {
      setSyncingCjOrderId(null);
    }
  };

  const handleTestCj = async () => {
    setTestingCj(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/config/test-cj`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(cjKeyInput.trim() ? { cj_api_key: cjKeyInput.trim() } : {}),
      });
      const data = await res.json().catch(() => ({}));
      onNotify(res.ok ? data.message : data.error || 'CJ API connection failed.');
    } finally {
      setTestingCj(false);
    }
  };

  const handleSaveOrderMilestone = async (orderId: number) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;
    setSavingOrderId(orderId);
    try {
      const res = await fetch(`${apiUrl}/dropship/orders/${orderId}/milestone`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify(data.message || 'Milestone updated and buyer notified!');
        await Promise.all([loadOrders(), loadOverview()]);
        onStatsChanged?.();
      } else {
        onNotify(data.error || 'Could not update milestone.');
      }
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSaveStorefrontBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStorefront(true);
    try {
      const formData = new FormData();
      formData.append('shop_name', storeDraft.shop_name);
      formData.append('shop_address', storeDraft.shop_address);
      formData.append('shop_description', storeDraft.shop_description);
      formData.append('phone', storeDraft.phone);
      formData.append('whatsapp_link', storeDraft.whatsapp_link);
      formData.append('instagram', storeDraft.instagram);
      formData.append('facebook', storeDraft.facebook);
      if (logoFile) formData.append('profile_image', logoFile);
      if (bannerFile) formData.append('shop_image', bannerFile);

      const res = await fetch(`${apiUrl}/dropship/storefront`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setLogoFile(null);
        setBannerFile(null);
        if (data.storeAccount) {
          setStoreAccount(data.storeAccount);
          setLogoPreview(data.storeAccount.profile_image || '');
          setBannerPreview(data.storeAccount.shop_image || '');
          if (data.storeAccount.email) setLoginEmailDraft(data.storeAccount.email);
          if (data.storeAccount.id) setJiGlobalAccountId(Number(data.storeAccount.id));
        }
        onNotify(data.message || 'JI Global storefront updated!');
        await loadOverview();
      } else {
        onNotify(data.error || 'Could not update JI Global storefront.');
      }
    } catch {
      onNotify('Network error saving JI Global storefront.');
    } finally {
      setSavingStorefront(false);
    }
  };

  const handleStartEditCatalogItem = (item: any) => {
    setEditingCatalogId(Number(item.id));
    setCatalogEditDraft({
      title: String(item.title || ''),
      category_id: item.category_id ? String(item.category_id) : '',
      subcategory: String(item.subcategory || ''),
      secondary_category_id: item.secondary_category_id ? String(item.secondary_category_id) : '',
      secondary_subcategory: String(item.secondary_subcategory || ''),
      weight_kg: String(item.weight_kg || 0.35),
      freight_tier: String(item.freight_tier || 'normal'),
      manual_price_ngn: '',
      extra_delivery_fee_ngn: String(Number(item.extra_delivery_fee_ngn || 0)),
    });
  };

  const handleSaveCatalogEdit = async (id: number) => {
    setSavingCatalogEdit(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/catalog/${id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          title: catalogEditDraft.title.trim(),
          category_id: catalogEditDraft.category_id ? Number(catalogEditDraft.category_id) : undefined,
          subcategory: catalogEditDraft.subcategory.trim(),
          secondary_category_id: catalogEditDraft.secondary_category_id
            ? Number(catalogEditDraft.secondary_category_id)
            : null,
          secondary_subcategory: catalogEditDraft.secondary_category_id
            ? catalogEditDraft.secondary_subcategory.trim()
            : '',
          weight_kg: Number(catalogEditDraft.weight_kg) || 0.35,
          freight_tier: catalogEditDraft.freight_tier,
          extra_delivery_fee_ngn: Math.max(0, Math.round(Number(catalogEditDraft.extra_delivery_fee_ngn || 0))),
          ...(catalogEditDraft.manual_price_ngn.trim()
            ? { manual_price_ngn: Number(catalogEditDraft.manual_price_ngn) }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEditingCatalogId(null);
        onNotify(data.message || 'Product updated & repriced!');
        await loadCatalog();
      } else {
        onNotify(data.error || 'Could not update product.');
      }
    } finally {
      setSavingCatalogEdit(false);
    }
  };

  const handleSetStorefrontCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginPasswordDraft.trim().length < 8) {
      onNotify('Password must be at least 8 characters long.');
      return;
    }
    setSavingCredentials(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/storefront/credentials`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          email: loginEmailDraft.trim(),
          password: loginPasswordDraft.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setLoginPasswordDraft('');
        if (data.email) setLoginEmailDraft(data.email);
        onNotify(data.message || 'JI Global login credentials updated!');
        await loadOverview();
      } else {
        onNotify(data.error || 'Could not update credentials.');
      }
    } catch {
      onNotify('Network error updating credentials.');
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleSendChatReply = async (e?: React.FormEvent, quickText?: string) => {
    if (e) e.preventDefault();
    const text = (quickText ?? replyText).trim();
    if (!activeThreadId || !text) return;
    setSendingReply(true);
    try {
      const res = await fetch(`${apiUrl}/dropship/chats/${activeThreadId}/reply`, {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({ body: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.message) {
        setThreadMessages((prev) => [...prev, data.message]);
        setChatThreads((prev) =>
          prev.map((t) =>
            Number(t.id) === activeThreadId
              ? { ...t, last_message: text, last_message_at: new Date().toISOString() }
              : t
          )
        );
        if (!quickText) setReplyText('');
        void loadOverview();
      } else {
        onNotify(data.error || 'Could not send reply.');
      }
    } finally {
      setSendingReply(false);
    }
  };

  const downloadCsvTemplate = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loadingOverview && !config) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 flex items-center justify-center gap-2 text-xs font-bold text-gray-500">
        <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading JI Global Dropship Studio...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Unified Studio Header */}
      {overviewError && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-red-800 font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{overviewError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-brand-orange" />
                JI Global — Auto-Dropship Studio
              </h2>
              <span
                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                  isSuperAdmin
                    ? 'bg-purple-50 text-purple-800 border-purple-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isSuperAdmin
                  ? 'Super Admin • Direct Publish & Approvals'
                  : 'Tier 2 Admin • Submits to Super Admin Approval'}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              All items publish cleanly under the verified{' '}
              <Link
                href={`/shop/${storeAccount?.username || 'jiglobal'}`}
                target="_blank"
                className="font-bold text-brand-orange hover:underline inline-flex items-center gap-0.5"
              >
                {config?.store_name || 'JI Global'} <ExternalLink className="w-3 h-3" />
              </Link>{' '}
              storefront. Nigeria state-based delivery is calculated automatically at JI Trust checkout so product prices stay attractive.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <button
                type="button"
                disabled={syncingPrices}
                onClick={handleSyncAllPrices}
                className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingPrices ? 'animate-spin' : ''}`} />
                Sync All Prices
              </button>
            )}
          </div>
        </div>

        {/* Clean Studio KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3.5 py-2.5">
            <p className="text-[10px] font-extrabold uppercase text-emerald-700">Live on JI Global</p>
            <p className="text-xl font-black text-emerald-950 mt-0.5">{summary.liveProducts}</p>
            <p className="text-[10px] font-semibold text-emerald-700/80">{summary.liveAffiliate} Mode A affiliate</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubTab('catalog');
              setCatalogFilter('pending_approval');
            }}
            className={`text-left rounded-xl border px-3.5 py-2.5 transition cursor-pointer ${
              summary.pendingApproval > 0
                ? 'bg-amber-50 border-amber-300 hover:border-amber-500'
                : 'bg-gray-50 border-gray-200 hover:border-gray-300'
            }`}
          >
            <p className="text-[10px] font-extrabold uppercase text-amber-700">Pending Approval</p>
            <p className="text-xl font-black text-amber-950 mt-0.5">{summary.pendingApproval}</p>
            <p className="text-[10px] font-semibold text-amber-700/80">Tier 2 Admin queue</p>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`text-left rounded-xl border px-3.5 py-2.5 transition cursor-pointer ${
              summary.activeOrders > 0
                ? 'bg-orange-50 border-orange-300 hover:border-brand-orange'
                : 'bg-gray-50 border-gray-200 hover:border-gray-300'
            }`}
          >
            <p className="text-[10px] font-extrabold uppercase text-brand-orange">Active Orders</p>
            <p className="text-xl font-black text-gray-900 mt-0.5">{summary.activeOrders}</p>
            <p className="text-[10px] font-semibold text-gray-500">{summary.totalOrders} total fulfilled</p>
          </button>
          <div className="rounded-xl bg-gray-50 border border-gray-200 px-3.5 py-2.5">
            <p className="text-[10px] font-extrabold uppercase text-gray-500">Active FX &amp; Margin</p>
            <p className="text-sm font-black text-gray-900 mt-1">
              ₦{Number(config?.usd_ngn_rate || 1600).toLocaleString('en-NG')}/$ • {config?.default_margin_pct || 25}%
            </p>
            <p className="text-[10px] font-semibold text-gray-500">
              CJ API: {config?.has_cj_api_key ? 'Connected' : 'Not configured'}
            </p>
          </div>
        </div>

        {/* Clean 5-Tab Bar (horizontally scrollable on mobile, wraps cleanly on desktop) */}
        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-2 pt-2 pb-1 sm:pb-0 border-t border-gray-100 -mx-1 px-1">
          {[
            { key: 'import' as const, label: 'Import Products', icon: <Upload className="w-3.5 h-3.5" /> },
            {
              key: 'catalog' as const,
              label:
                summary.pendingApproval > 0
                  ? `Catalog & Approvals (${summary.pendingApproval})`
                  : 'Catalog & Approvals',
              icon: <Package className="w-3.5 h-3.5" />,
            },
            {
              key: 'orders' as const,
              label:
                summary.activeOrders > 0
                  ? `Fulfillment Queue (${summary.activeOrders})`
                  : 'Fulfillment Queue',
              icon: <Truck className="w-3.5 h-3.5" />,
            },
            {
              key: 'chats' as const,
              label:
                (summary.unreadChats || 0) > 0
                  ? `Buyer Chats (${summary.unreadChats})`
                  : 'Buyer Chats',
              icon: <MessageCircle className="w-3.5 h-3.5" />,
            },
            {
              key: 'settings' as const,
              label: 'Pricing, Delivery & API',
              icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap ${
                subTab === tab.key
                  ? 'bg-brand-orange text-white shadow-xs'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: IMPORT PRODUCTS                                        */}
      {/* ================================================================= */}
      {subTab === 'import' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-5">
          {/* Source Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-nowrap overflow-x-auto sm:inline-flex sm:flex-wrap max-w-full p-1 bg-gray-100 rounded-xl gap-1">
              {[
                { key: 'cj' as const, label: 'CJdropshipping API', icon: <Globe className="w-3.5 h-3.5" /> },
                { key: 'bulk_csv' as const, label: 'Bulk CSV / JSON (1688 / Amazon / Ali)', icon: <Upload className="w-3.5 h-3.5" /> },
                { key: 'affiliate' as const, label: 'Jumia & Konga Affiliate (Mode A)', icon: <Link2 className="w-3.5 h-3.5" /> },
              ].map((src) => (
                <button
                  key={src.key}
                  type="button"
                  onClick={() => {
                    setImportSource(src.key);
                    setCandidates([]);
                    setSelectedKeys({});
                    setCjError('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap ${
                    importSource === src.key
                      ? 'bg-white text-brand-orange shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {src.icon} {src.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-gray-500">Category Override:</label>
              <select
                value={defaultCategoryId}
                onChange={(e) => setDefaultCategoryId(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-800 bg-white outline-none focus:border-brand-orange"
              >
                <option value="">Auto-Detect per product (Recommended)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SOURCE A: CJdropshipping API Search */}
          {importSource === 'cj' && (
            <div className="space-y-4">
              {!config?.has_cj_api_key && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-amber-900">
                    <p className="font-black">CJdropshipping API key not configured yet</p>
                    <p className="mt-0.5 text-amber-800">
                      Add your free CJ Open Platform API key in Pricing, Delivery &amp; API to search live factory products directly. Meanwhile, you can use Bulk CSV / JSON import right away.
                    </p>
                  </div>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setSubTab('settings')}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shrink-0 cursor-pointer"
                    >
                      Configure CJ API Key &rarr;
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSearchCj} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={cjKeyword}
                    onChange={(e) => setCjKeyword(e.target.value)}
                    placeholder="Search CJdropshipping (e.g. smartwatch, wireless earbuds, LED lamp, sunglasses)..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs font-medium outline-none focus:border-brand-orange"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-xl border border-gray-200 bg-white overflow-hidden focus-within:border-brand-orange">
                    <span className="pl-2.5 pr-1.5 text-[11px] font-extrabold text-gray-500 whitespace-nowrap select-none">
                      Max $
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={cjMaxUsd}
                      onChange={(e) => setCjMaxUsd(e.target.value)}
                      aria-label="Max supplier price in USD"
                      placeholder="35"
                      className="w-16 pr-2.5 py-2.5 text-xs font-bold outline-none bg-transparent"
                      title="Max supplier price in USD"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={cjLoading}
                    className="px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {cjLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    Search CJ
                  </button>
                </div>
              </form>

              {cjError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {cjError}
                </div>
              )}
            </div>
          )}

          {/* SOURCE B: Bulk CSV / JSON Importer (1688, AliExpress, Amazon, Temu) */}
          {importSource === 'bulk_csv' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs font-bold text-gray-600">Source Tag:</label>
                  <select
                    value={bulkPartner}
                    onChange={(e) => setBulkPartner(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold bg-white"
                  >
                    <option value="1688_agent">1688 Procurement Agent</option>
                    <option value="aliexpress">AliExpress</option>
                    <option value="amazon_us">Amazon US / UK</option>
                    <option value="temu">Temu</option>
                    <option value="csv_import">Custom Supplier Sheet</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadCsvTemplate('ji_global_dropship_template.csv', DROPSHIP_CSV_SAMPLE)}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkRawText(DROPSHIP_CSV_SAMPLE)}
                    className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-brand-orange text-xs font-bold cursor-pointer"
                  >
                    Load Sample Rows
                  </button>
                  <label className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload CSV / JSON
                    <input
                      type="file"
                      accept=".csv,.json,.txt"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, 'bulk_csv')}
                    />
                  </label>
                </div>
              </div>

              <textarea
                rows={6}
                value={bulkRawText}
                onChange={(e) => setBulkRawText(e.target.value)}
                placeholder="Paste CSV rows or a JSON array of products (title, source_price, source_currency, weight_kg, freight_tier, image_url, external_url, description)..."
                className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono outline-none focus:border-brand-orange"
              />

              <button
                type="button"
                disabled={parsingBulk}
                onClick={() => handleParseBulk('cross_border_dropship')}
                className="px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {parsingBulk ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Preview Landed Cost &amp; Margins
              </button>
            </div>
          )}

          {/* SOURCE C: Mode A Official Affiliate Importer (Jumia & Konga) */}
          {importSource === 'affiliate' && (
            <div className="space-y-5">
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 text-xs text-blue-900">
                <strong>Mode A — Official Partner Affiliate (Jumia &amp; Konga):</strong> Zero COD or return risk on ji.africa. Shoppers see the partner price and click directly through your tracked affiliate link to buy on Jumia or Konga.
              </div>

              <form onSubmit={handleAddSingleAffiliate} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200">
                <div className="md:col-span-2 flex items-center justify-between">
                  <p className="text-xs font-black text-gray-800">Quick Add Single Partner Product</p>
                  <select
                    value={affPartner}
                    onChange={(e) => setAffPartner(e.target.value as 'jumia_affiliate' | 'konga_affiliate')}
                    className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-bold bg-white"
                  >
                    <option value="jumia_affiliate">Jumia Nigeria</option>
                    <option value="konga_affiliate">Konga</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={affTitle}
                  onChange={(e) => setAffTitle(e.target.value)}
                  placeholder="Product Title *"
                  className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-brand-orange"
                />
                <input
                  type="number"
                  required
                  min={500}
                  value={affPrice}
                  onChange={(e) => setAffPrice(e.target.value)}
                  placeholder="Partner Price in ₦ (e.g. 21500) *"
                  className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold outline-none focus:border-brand-orange"
                />
                <input
                  type="url"
                  required
                  value={affUrl}
                  onChange={(e) => setAffUrl(e.target.value)}
                  placeholder="Tracked Jumia / Konga Affiliate URL *"
                  className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-brand-orange"
                />
                <input
                  type="url"
                  value={affImage}
                  onChange={(e) => setAffImage(e.target.value)}
                  placeholder="Product Image URL"
                  className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-brand-orange"
                />
                <input
                  type="text"
                  value={affDesc}
                  onChange={(e) => setAffDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-brand-orange"
                />
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={importing}
                    className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isSuperAdmin ? 'Publish Partner Deal to JI Global' : 'Submit Partner Deal for Super Admin Approval'}
                  </button>
                </div>
              </form>

              <div className="space-y-2.5 pt-2 border-t border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black text-gray-800">Or Bulk Import Affiliate Feed (CSV / JSON)</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadCsvTemplate('ji_affiliate_feed_template.csv', AFFILIATE_CSV_SAMPLE)}
                      className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Affiliate Template
                    </button>
                    <label className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Upload Feed
                      <input
                        type="file"
                        accept=".csv,.json,.txt"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'affiliate')}
                      />
                    </label>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={affBulkText}
                  onChange={(e) => setAffBulkText(e.target.value)}
                  placeholder="Paste Jumia/Konga affiliate CSV or JSON rows..."
                  className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono outline-none focus:border-brand-orange"
                />
                <button
                  type="button"
                  disabled={parsingBulk}
                  onClick={() => handleParseBulk('local_affiliate')}
                  className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {parsingBulk && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Preview Affiliate Feed
                </button>
              </div>
            </div>
          )}

          {/* Candidate Preview & Selection List */}
          {candidates.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-gray-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black text-gray-900">
                  Preview Results ({candidates.length}) — {selectedItems.length} selected
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      candidates.forEach((c) => {
                        next[c._key] = true;
                      });
                      setSelectedKeys(next);
                    }}
                    className="text-xs font-bold text-brand-orange hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedKeys({})}
                    className="text-xs font-bold text-gray-500 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
                {candidates.map((item) => {
                  const checked = Boolean(selectedKeys[item._key]);
                  const p = item.pricing;
                  return (
                    <div
                      key={item._key}
                      onClick={() =>
                        setSelectedKeys((prev) => ({ ...prev, [item._key]: !prev[item._key] }))
                      }
                      className={`p-3 rounded-xl border transition cursor-pointer flex gap-3 ${
                        checked
                          ? 'border-brand-orange bg-orange-50/40 ring-1 ring-brand-orange/30'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {}}
                        className="mt-1 accent-brand-orange shrink-0"
                      />
                      <img
                        src={getFirstImage(item.images)}
                        alt={item.title}
                        className="w-16 h-16 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">
                          {item.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="font-black text-brand-orange text-xs">
                            List: {formatNaira(p.listedPriceNgn)}
                          </span>
                          {item.mode === 'cross_border_dropship' ? (
                            <>
                              <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">
                                Src: {p.sourceCurrency} {p.sourcePrice}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">
                                {p.weightEstimated ? `~${p.billableWeightKg}kg est.` : `${p.billableWeightKg}kg`} ({item.freight_tier || 'normal'})
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                                Profit: {formatNaira(p.estimatedNetProfitNgn)} ({p.actualMarginPct}%)
                              </span>
                            </>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">
                              Mode A Affiliate ({item.supplier_code})
                            </span>
                          )}
                        </div>
                        <div
                          className="flex flex-wrap items-center gap-1.5 pt-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={item.category_id ? String(item.category_id) : ''}
                            onChange={(e) => {
                              const nextId = e.target.value ? Number(e.target.value) : undefined;
                              const nextName =
                                categories.find((c) => Number(c.id) === nextId)?.name || '';
                              setCandidates((prev) =>
                                prev.map((c) =>
                                  c._key === item._key
                                    ? { ...c, category_id: nextId, category_name: nextName, subcategory: '' }
                                    : c
                                )
                              );
                            }}
                            className="px-2 py-0.5 rounded border border-gray-200 bg-white text-[10px] font-bold text-gray-700 outline-none focus:border-brand-orange"
                            title="Main category for this product"
                          >
                            <option value="">Auto Category</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          {(() => {
                            const subs = getSubcategoriesForCat(item.category_id);
                            if (subs.length === 0) return null;
                            return (
                              <select
                                value={item.subcategory || ''}
                                onChange={(e) => {
                                  const nextSub = e.target.value;
                                  setCandidates((prev) =>
                                    prev.map((c) =>
                                      c._key === item._key ? { ...c, subcategory: nextSub } : c
                                    )
                                  );
                                }}
                                className="px-2 py-0.5 rounded border border-gray-200 bg-white text-[10px] font-bold text-brand-orange outline-none focus:border-brand-orange"
                                title="Subcategory for this product"
                              >
                                <option value="">All Subcategories</option>
                                {subs.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            );
                          })()}
                          {item.secondary_category_name && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200/70 text-[9.5px] font-bold">
                              +2nd: {item.secondary_category_name}
                              {item.secondary_subcategory ? ` › ${item.secondary_subcategory}` : ''}
                            </span>
                          )}
                          {p.weightEstimated && item.supplier_code === 'cj' && (
                            <span className="text-[10px] font-semibold text-indigo-600">
                              Exact CJ weight &amp; full gallery auto-fetched on publish
                            </span>
                          )}
                        </div>
                        {p.warnings && p.warnings.length > 0 && (
                          <div className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 flex items-start gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{p.warnings[0]}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  {isSuperAdmin
                    ? 'As Super Admin, selected items will publish immediately under JI Global.'
                    : 'Selected items will be sent to the Super Admin Approval Queue before going live.'}
                </p>
                <button
                  type="button"
                  disabled={importing || selectedItems.length === 0}
                  onClick={handleImportSelected}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {isSuperAdmin
                    ? `Publish ${selectedItems.length} Item(s) to JI Global`
                    : `Submit ${selectedItems.length} Item(s) for Approval`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: CATALOG & SUPER ADMIN APPROVALS                        */}
      {/* ================================================================= */}
      {subTab === 'catalog' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', 'All'],
                  ['pending_approval', `Pending Approval (${summary.pendingApproval})`],
                  ['approved', 'Live'],
                  ['affiliate', 'Mode A Affiliate'],
                  ['paused', 'Paused'],
                  ['rejected', 'Rejected'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCatalogFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    catalogFilter === key
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {isSuperAdmin &&
                catalog.some((p) => p.approval_status === 'pending_approval') && (
                  <button
                    type="button"
                    disabled={bulkApproving}
                    onClick={handleBulkApproveAllPending}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {bulkApproving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Approve All Pending
                  </button>
                )}
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search title / SKU..."
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs outline-none focus:border-brand-orange"
              />
            </div>
          </div>

          {catalogLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-gray-500 font-bold">
              <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading catalog...
            </div>
          ) : catalog.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-500 font-semibold">
              No dropship or affiliate listings in this filter yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {catalog.map((item) => {
                const isPending = item.approval_status === 'pending_approval';
                const isLive = item.approval_status === 'approved' && item.sync_status === 'active';
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      isPending ? 'bg-amber-50/40 border-amber-300' : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <img
                        src={getFirstImage(item.image)}
                        alt={item.title}
                        className="w-14 h-14 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs font-black text-gray-900 truncate max-w-md">
                            {item.title}
                          </p>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              isPending
                                ? 'bg-amber-100 text-amber-800'
                                : isLive
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.approval_status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {isPending
                              ? 'Pending Super Admin Approval'
                              : isLive
                              ? 'Live'
                              : item.approval_status === 'rejected'
                              ? 'Rejected'
                              : item.sync_status}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                            {item.mode === 'local_affiliate'
                              ? `Mode A • ${item.supplier_code}`
                              : `Cross-Border • ${item.supplier_code}`}
                          </span>
                          {item.category_name && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-brand-orange border border-orange-200/70">
                              {item.category_name}
                              {item.subcategory ? ` › ${item.subcategory}` : ''}
                            </span>
                          )}
                          {item.secondary_category_name && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/70">
                              + {item.secondary_category_name}
                              {item.secondary_subcategory ? ` › ${item.secondary_subcategory}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-600">
                          <span className="font-black text-brand-orange">
                            {formatNaira(item.ad_price || item.listed_price_ngn)}
                          </span>
                          {item.mode !== 'local_affiliate' && (
                            <>
                              <span>Landed: {formatNaira(item.calculated_landed_ngn)}</span>
                              <span className="font-bold text-emerald-700">
                                Est. Profit: {formatNaira(item.estimated_net_profit_ngn)} ({item.actual_margin_pct}%)
                              </span>
                              <span>{item.weight_kg}kg</span>
                              {Number(item.extra_delivery_fee_ngn || 0) > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                                  +{formatNaira(item.extra_delivery_fee_ngn)} bulky delivery
                                </span>
                              )}
                            </>
                          )}
                          {item.submitted_by_name && (
                            <span className="text-gray-400">By {item.submitted_by_name}</span>
                          )}
                          <span className="text-gray-400">{item.views_count || 0} views</span>
                        </div>
                        {item.rejection_reason && (
                          <p className="text-[11px] font-semibold text-red-600">
                            Reason: {item.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isPending && isSuperAdmin && (
                        <>
                          <button
                            type="button"
                            disabled={busyProductId === item.id}
                            onClick={() => handleApproveItem(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Go Live
                          </button>
                          <button
                            type="button"
                            disabled={busyProductId === item.id}
                            onClick={() => handleRejectItem(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}

                      {item.approval_status === 'approved' && (
                        <>
                          <Link
                            href={`/ad/${item.slug || item.ad_id}`}
                            target="_blank"
                            className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold inline-flex items-center gap-1"
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </Link>
                          <button
                            type="button"
                            disabled={busyProductId === item.id}
                            onClick={() => handleTogglePause(item.id, !isLive)}
                            className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {isLive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            {isLive ? 'Pause' : 'Resume'}
                          </button>
                        </>
                      )}

                      {isSuperAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              editingCatalogId === Number(item.id)
                                ? setEditingCatalogId(null)
                                : handleStartEditCatalogItem(item)
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="Edit category, weight, or price"
                          >
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyProductId === item.id}
                            onClick={() => handleDeleteProduct(item.id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete listing"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Inline Super Admin Quick-Edit Drawer for Selected Catalog Item */}
          {isSuperAdmin && editingCatalogId && (
            <div className="p-4 rounded-xl bg-orange-50/60 border border-orange-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-gray-900">
                  Quick Edit JI Global Product #{editingCatalogId} (Auto-recalculates Naira price)
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingCatalogId(null)}
                  className="text-xs font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Title</label>
                  <input
                    type="text"
                    value={catalogEditDraft.title}
                    onChange={(e) => setCatalogEditDraft((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Main Category</label>
                  <select
                    value={catalogEditDraft.category_id}
                    onChange={(e) =>
                      setCatalogEditDraft((p) => ({
                        ...p,
                        category_id: e.target.value,
                        subcategory: '',
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Main Subcategory</label>
                  <select
                    value={catalogEditDraft.subcategory}
                    onChange={(e) => setCatalogEditDraft((p) => ({ ...p, subcategory: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  >
                    <option value="">All / General</option>
                    {getSubcategoriesForCat(catalogEditDraft.category_id).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    2nd Category (Optional)
                  </label>
                  <select
                    value={catalogEditDraft.secondary_category_id}
                    onChange={(e) =>
                      setCatalogEditDraft((p) => ({
                        ...p,
                        secondary_category_id: e.target.value,
                        secondary_subcategory: '',
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  >
                    <option value="">None</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    2nd Subcategory (Optional)
                  </label>
                  <select
                    disabled={!catalogEditDraft.secondary_category_id}
                    value={catalogEditDraft.secondary_subcategory}
                    onChange={(e) =>
                      setCatalogEditDraft((p) => ({ ...p, secondary_subcategory: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold disabled:bg-gray-100"
                  >
                    <option value="">All / General</option>
                    {getSubcategoriesForCat(catalogEditDraft.secondary_category_id).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Weight (kg) &amp; Tier</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      value={catalogEditDraft.weight_kg}
                      onChange={(e) => setCatalogEditDraft((p) => ({ ...p, weight_kg: e.target.value }))}
                      className="w-20 px-2 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                    />
                    <select
                      value={catalogEditDraft.freight_tier}
                      onChange={(e) => setCatalogEditDraft((p) => ({ ...p, freight_tier: e.target.value }))}
                      className="flex-1 px-2 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                    >
                      <option value="normal">Normal</option>
                      <option value="sensitive">Sensitive</option>
                      <option value="us_air">US Air</option>
                      <option value="sea">Sea</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    Manual Price ₦ (Blank = Auto)
                  </label>
                  <input
                    type="number"
                    min={500}
                    value={catalogEditDraft.manual_price_ngn}
                    onChange={(e) => setCatalogEditDraft((p) => ({ ...p, manual_price_ngn: e.target.value }))}
                    placeholder="Leave blank to auto-price"
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    Bulky Delivery Surcharge (₦)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={catalogEditDraft.extra_delivery_fee_ngn}
                    onChange={(e) =>
                      setCatalogEditDraft((p) => ({ ...p, extra_delivery_fee_ngn: e.target.value }))
                    }
                    placeholder="0 (e.g. 4000 for heavy items)"
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingCatalogEdit}
                  onClick={() => void handleSaveCatalogEdit(editingCatalogId)}
                  className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {savingCatalogEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save &amp; Reprice Live Ad
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: FULFILLMENT & CONSOLIDATION QUEUE                      */}
      {/* ================================================================= */}
      {subTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-gray-900">
                JI Global Cross-Border Fulfillment Queue
              </h3>
              <p className="text-xs text-gray-500">
                Paid JI Trust orders appear here automatically. Updating a milestone emails &amp; notifies the buyer; 48h inspection only starts when marked Delivered.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {ordersLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-gray-500 font-bold">
              <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-500 font-semibold">
              No funded JI Global cross-border orders yet. Once buyers complete JI Trust checkout on a JI Global listing, orders will appear here automatically.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => {
                const draft = orderDrafts[ord.id] || {};
                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-black text-gray-900">
                            {ord.escrow_reference}
                          </span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            Escrow: {ord.escrow_status || 'funded'}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-brand-orange">
                            {ord.delivery_state || 'Nigeria'} (Delivery {formatNaira(ord.delivery_fee_ngn)})
                          </span>
                        </div>
                        <p className="text-xs font-bold text-gray-800 mt-1">{ord.ad_title}</p>
                        <p className="text-[11px] text-gray-500">
                          Buyer: <strong>{ord.buyer_name}</strong> ({ord.buyer_phone}) • Address:{' '}
                          {ord.delivery_address}
                        </p>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-sm font-black text-emerald-700">
                          Paid: {formatNaira(ord.total_paid_ngn)}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          Item {formatNaira(ord.item_subtotal_ngn)} + Delivery {formatNaira(ord.delivery_fee_ngn)}
                        </p>
                        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 mt-1">
                          {ord.external_url && (
                            <a
                              href={ord.external_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-0.5"
                            >
                              Open Supplier Product <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {String(ord.supplier_code || '').toLowerCase() === 'cj' && !ord.cj_order_id && (
                            <button
                              type="button"
                              onClick={() => handleOpenCjDispatch(ord)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-xs cursor-pointer"
                            >
                              <Send className="w-3 h-3" /> Send to CJdropshipping
                            </button>
                          )}
                          {ord.cj_order_id && (
                            <button
                              type="button"
                              disabled={syncingCjOrderId === ord.id}
                              onClick={() => void handleSyncCjTracking(ord.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black inline-flex items-center gap-1 disabled:opacity-60 cursor-pointer"
                            >
                              <RefreshCw
                                className={`w-3 h-3 ${syncingCjOrderId === ord.id ? 'animate-spin' : ''}`}
                              />
                              Sync CJ Tracking
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {ord.cj_order_id && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-indigo-50/80 border border-indigo-200 px-3 py-2 text-[11px] text-indigo-950">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-indigo-800">CJ API Linked:</span>
                          <span className="font-mono font-bold">{ord.cj_order_id}</span>
                          {ord.cj_order_status && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-indigo-200 font-black text-[10px] text-indigo-800">
                              {ord.cj_order_status}
                            </span>
                          )}
                          {ord.cj_logistic_name && (
                            <span className="text-indigo-800/90 font-semibold">• {ord.cj_logistic_name}</span>
                          )}
                          {ord.cj_destination_mode && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 font-bold text-[10px]">
                              {ord.cj_destination_mode === 'china_warehouse'
                                ? 'China Consolidator Hub'
                                : 'Direct to Nigeria'}
                            </span>
                          )}
                        </div>
                        {ord.cj_shipping_cost_usd !== null && ord.cj_shipping_cost_usd !== undefined && (
                          <span className="font-bold text-indigo-900">
                            CJ Postage: ${Number(ord.cj_shipping_cost_usd).toFixed(2)}
                          </span>
                        )}
                      </div>
                    )}

                    {Array.isArray(cjTrackingEvents[ord.id]) && cjTrackingEvents[ord.id].length > 0 && (
                      <div className="rounded-lg bg-white border border-gray-200 p-3 space-y-1.5">
                        <p className="text-[10px] font-black uppercase text-gray-500">
                          Latest CJ Tracking Checkpoints
                        </p>
                        <div className="space-y-1 max-h-36 overflow-y-auto">
                          {cjTrackingEvents[ord.id].slice(0, 6).map((ev, idx) => (
                            <div key={idx} className="text-[11px] text-gray-700 flex flex-wrap gap-x-2">
                              <span className="font-mono text-[10px] text-gray-400 shrink-0">
                                {ev.acceptTime || '—'}
                              </span>
                              <span className="font-semibold text-gray-900">{ev.remark}</span>
                              {ev.acceptAddress && (
                                <span className="text-gray-500">({ev.acceptAddress})</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-gray-200/80">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                          Fulfillment Milestone
                        </label>
                        <select
                          value={draft.milestone_status || 'awaiting_sourcing'}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...prev[ord.id], milestone_status: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                        >
                          {MILESTONE_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                          Supplier Order Ref
                        </label>
                        <input
                          type="text"
                          value={draft.supplier_order_ref || ''}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...prev[ord.id], supplier_order_ref: e.target.value },
                            }))
                          }
                          placeholder="CJ / 1688 Order #"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                          Intl Air Waybill (AWB)
                        </label>
                        <input
                          type="text"
                          value={draft.intl_awb_no || ''}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...prev[ord.id], intl_awb_no: e.target.value },
                            }))
                          }
                          placeholder="China → Lagos AWB"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                          Local Courier
                        </label>
                        <input
                          type="text"
                          value={draft.local_courier || ''}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...prev[ord.id], local_courier: e.target.value },
                            }))
                          }
                          placeholder="GIGL / DHL / Dispatch"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                          Local Tracking #
                        </label>
                        <input
                          type="text"
                          value={draft.local_tracking_no || ''}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...prev[ord.id], local_tracking_no: e.target.value },
                            }))
                          }
                          placeholder="Waybill / Tracking code"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          disabled={savingOrderId === ord.id}
                          onClick={() => handleSaveOrderMilestone(ord.id)}
                          className="w-full py-2 px-3 rounded-lg bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                        >
                          {savingOrderId === ord.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Save &amp; Notify Buyer
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 4: BUILT-IN JI GLOBAL BUYER CHAT INBOX                    */}
      {/* ================================================================= */}
      {subTab === 'chats' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-brand-orange" /> JI Global Buyer Inbox
              </h3>
              <p className="text-[11px] text-gray-500">
                Reply directly to buyer inquiries as <strong>JI Global</strong> without logging out of your Admin account (keeps JI Global Online &amp; updates chat reply speed automatically).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadChats()}
              className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${chatsLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[440px]">
            {/* Thread List */}
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-gray-100 divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
              {chatsLoading && chatThreads.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500 font-bold flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading chats...
                </div>
              ) : chatThreads.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500 font-semibold">
                  No buyer chats on JI Global yet. When a shopper messages JI Global on any listing, it appears right here.
                </div>
              ) : (
                chatThreads.map((t) => {
                  const active = Number(t.id) === activeThreadId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveThreadId(Number(t.id))}
                      className={`w-full text-left p-3.5 flex items-start gap-2.5 transition cursor-pointer ${
                        active ? 'bg-orange-50/70' : 'hover:bg-gray-50'
                      }`}
                    >
                      <img
                        src={getFirstImage(t.ad_image)}
                        alt={t.ad_title || 'Listing'}
                        className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0 bg-gray-100"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-gray-900 truncate">
                            {t.buyer_shop_name || t.buyer_name || 'Buyer'}
                          </span>
                          {Number(t.unread_count || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-brand-orange text-white text-[9px] font-black">
                              {t.unread_count}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-bold text-brand-orange truncate">
                          {t.ad_title} • {formatNaira(t.ad_price)}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">{t.last_message}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Active Conversation */}
            <div className="md:col-span-8 flex flex-col max-h-[500px]">
              {!activeThreadId ? (
                <div className="flex-1 flex items-center justify-center text-xs text-gray-400 font-semibold p-8">
                  Select a buyer conversation on the left to reply as JI Global.
                </div>
              ) : (
                <>
                  {activeThreadInfo && (
                    <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/70 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-gray-900 truncate">
                          {activeThreadInfo.buyer_name} ({activeThreadInfo.buyer_phone || activeThreadInfo.buyer_email || 'Buyer'})
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {activeThreadInfo.ad_title} • {formatNaira(activeThreadInfo.ad_price)}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex-1 p-4 space-y-2.5 overflow-y-auto bg-gray-50/30">
                    {threadMessagesLoading ? (
                      <div className="py-10 text-center text-xs text-gray-400 font-bold flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading messages...
                      </div>
                    ) : (
                      threadMessages.map((m) => {
                        const fromJiGlobal =
                          jiGlobalAccountId && Number(m.sender_id) === Number(jiGlobalAccountId);
                        return (
                          <div
                            key={m.id}
                            className={`flex ${fromJiGlobal ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs ${
                                fromJiGlobal
                                  ? 'bg-brand-orange text-white rounded-br-sm'
                                  : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{m.body}</p>
                              <p
                                className={`text-[9px] mt-1 ${
                                  fromJiGlobal ? 'text-orange-100 text-right' : 'text-gray-400'
                                }`}
                              >
                                {fromJiGlobal ? 'JI Global' : m.sender_name || 'Buyer'} •{' '}
                                {m.created_at
                                  ? new Date(m.created_at).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : ''}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Quick Reply Chips + Input */}
                  <div className="p-3 border-t border-gray-100 bg-white space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Yes, available! Tap "Order Safely with JI Trust" on the product page to lock your order.',
                        'Ships from abroad in 7–14 working days with full air cargo & local delivery tracking.',
                        'Delivery fee is calculated automatically by your Nigerian state at JI Trust checkout.',
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={sendingReply}
                          onClick={() => void handleSendChatReply(undefined, chip)}
                          className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-orange-50 hover:text-brand-orange text-[10px] font-bold text-gray-700 transition cursor-pointer"
                        >
                          {chip.slice(0, 48)}...
                        </button>
                      ))}
                    </div>
                    <form onSubmit={(e) => void handleSendChatReply(e)} className="flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Reply to buyer as JI Global..."
                        className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-brand-orange"
                      />
                      <button
                        type="submit"
                        disabled={sendingReply || !replyText.trim()}
                        className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {sendingReply ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Send
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 5: PRICING, DELIVERY ZONES & CJ API (SUPER ADMIN TIER 1)  */}
      {/* ================================================================= */}
      {subTab === 'settings' && !cfgDraft && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
          <p className="text-xs font-bold text-gray-600">
            {loadingOverview
              ? 'Loading Pricing, Delivery & API settings...'
              : overviewError || 'Settings did not finish loading.'}
          </p>
          {!loadingOverview && (
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reload Settings
            </button>
          )}
        </div>
      )}

      {subTab === 'settings' && cfgDraft && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-5">
          {!isSuperAdmin && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-bold text-amber-900">
              Read-only view: Only a Tier 1 Super Admin can change FX rates, freight fees, state delivery pricing, or API keys.
            </div>
          )}

          {/* JI Global Storefront Branding (Logo, Banner, Bio & Contact) */}
          {isSuperAdmin && (
            <form
              onSubmit={handleSaveStorefrontBranding}
              className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200/80 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-brand-orange" /> JI Global Storefront Profile &amp; Branding
                  </h3>
                  <p className="text-[11px] text-gray-600">
                    Customize the banner, profile logo, description, and WhatsApp/phone shown on{' '}
                    <Link
                      href={`/shop/${storeAccount?.username || 'jiglobal'}`}
                      target="_blank"
                      className="font-bold text-brand-orange hover:underline"
                    >
                      /shop/{storeAccount?.username || 'jiglobal'}
                    </Link>
                    .
                  </p>
                </div>
              </div>

              {/* Banner & Logo Upload Preview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-[10px] font-extrabold uppercase text-gray-500">
                    Storefront Banner Image
                  </label>
                  <div className="relative h-24 rounded-xl overflow-hidden border border-gray-200 bg-gradient-to-r from-slate-900 via-gray-800 to-brand-orange/90 flex items-center justify-center">
                    {bannerPreview && (
                      <img src={bannerPreview} alt="JI Global banner" className="w-full h-full object-cover" />
                    )}
                    <label className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-gray-950/80 hover:bg-black text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                      <Camera className="w-3.5 h-3.5" /> {bannerFile ? 'Banner Selected' : 'Upload Banner'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setBannerFile(f);
                            setBannerPreview(URL.createObjectURL(f));
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-extrabold uppercase text-gray-500">
                    Profile / Shop Logo
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-full border-2 border-white shadow-sm overflow-hidden bg-white flex items-center justify-center text-brand-orange font-black text-xl shrink-0">
                      {logoPreview ? (
                        <img src={logoPreview} alt="JI Global logo" className="w-full h-full object-cover" />
                      ) : (
                        'JG'
                      )}
                    </div>
                    <label className="px-3 py-1.5 rounded-lg bg-white hover:bg-gray-100 border border-gray-200 text-gray-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                      <Camera className="w-3.5 h-3.5" /> {logoFile ? 'Logo Selected' : 'Upload Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setLogoFile(f);
                            setLogoPreview(URL.createObjectURL(f));
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Storefront Name</label>
                  <input
                    type="text"
                    value={storeDraft.shop_name}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, shop_name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Hub / Location Label</label>
                  <input
                    type="text"
                    value={storeDraft.shop_address}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, shop_address: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Support Phone Number</label>
                  <input
                    type="tel"
                    value={storeDraft.phone}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="e.g. 08012345678"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">WhatsApp Link (Optional)</label>
                  <input
                    type="text"
                    value={storeDraft.whatsapp_link}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, whatsapp_link: e.target.value }))}
                    placeholder="https://wa.me/234..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Instagram (Optional)</label>
                  <input
                    type="text"
                    value={storeDraft.instagram}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, instagram: e.target.value }))}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Facebook (Optional)</label>
                  <input
                    type="text"
                    value={storeDraft.facebook}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, facebook: e.target.value }))}
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Shop Description / Bio</label>
                  <textarea
                    rows={2}
                    value={storeDraft.shop_description}
                    onChange={(e) => setStoreDraft((p) => ({ ...p, shop_description: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingStorefront}
                  className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {savingStorefront && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save JI Global Storefront
                </button>
              </div>
            </form>
          )}

          {/* JI Global Direct Account Login Credentials (Super Admin Tier 1 ONLY) */}
          {isSuperAdmin && (
            <form
              onSubmit={handleSetStorefrontCredentials}
              className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-3"
            >
              <div>
                <h3 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-emerald-700" /> JI Global Direct Account Login Access
                </h3>
                <p className="text-[11px] text-gray-600 mt-0.5">
                  Set or reset the login password for the official <strong>JI Global</strong> account so you can sign in directly at <code>/login</code> (e.g. on your phone or another browser) to manage chats, quotes, and reviews — or reply directly inside the <strong>Buyer Chats</strong> tab above without logging out.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    JI Global Login Email
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="email"
                      required
                      value={loginEmailDraft}
                      onChange={(e) => setLoginEmailDraft(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(loginEmailDraft);
                        onNotify(`Copied ${loginEmailDraft}`);
                      }}
                      className="px-2.5 py-2 rounded-lg bg-white hover:bg-gray-100 border border-gray-200 text-gray-600 cursor-pointer"
                      title="Copy login email"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    Set / Reset Password (min 8 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={loginPasswordDraft}
                      onChange={(e) => setLoginPasswordDraft(e.target.value)}
                      placeholder="Enter strong password for JI Global..."
                      className="w-full pl-3 pr-9 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-700 cursor-pointer"
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingCredentials || loginPasswordDraft.length < 8}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {savingCredentials && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Set JI Global Login Password
                </button>
              </div>
            </form>
          )}

          {/* CJdropshipping API Key */}
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-brand-orange" /> CJdropshipping Open API Key
                </h3>
                <p className="text-[11px] text-gray-500">
                  Status:{' '}
                  {config?.has_cj_api_key ? (
                    <span className="font-bold text-emerald-700">
                      Connected ({config.cj_api_key_masked})
                    </span>
                  ) : (
                    <span className="font-bold text-amber-700">Not configured</span>
                  )}
                </p>
              </div>
              {isSuperAdmin && (
                <button
                  type="button"
                  disabled={testingCj}
                  onClick={handleTestCj}
                  className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {testingCj && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Test CJ Connection
                </button>
              )}
            </div>
            {isSuperAdmin && (
              <input
                type="password"
                value={cjKeyInput}
                onChange={(e) => setCjKeyInput(e.target.value)}
                placeholder="Paste new CJdropshipping API key (leave blank to keep current key)"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono outline-none focus:border-brand-orange"
              />
            )}
          </div>

          {/* China Air-Cargo Consolidator Warehouse (for 1-Click CJ Order Dispatch) */}
          <div className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                  <Warehouse className="w-4 h-4 text-indigo-700" /> China Consolidator Warehouse (For 1-Click CJ Shipping)
                </h3>
                <p className="text-[11px] text-gray-600">
                  Save your Nigeria freight forwarder&apos;s Guangzhou / Yiwu warehouse address once. When you click <strong>Send to CJdropshipping</strong> in Fulfillment Queue, you can route orders straight here for low-cost China air cargo consolidation.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                ['recipientName', 'Warehouse Recipient / Contact Name', 'e.g. Chrisvicmall / Your Agent'],
                ['phone', 'China Warehouse Phone', 'e.g. +86 13800138000'],
                ['shippingMark', 'Shipping Mark / Customer Code', 'e.g. JI-GLOBAL'],
                ['province', 'China Province', 'Guangdong'],
                ['city', 'China City', 'Guangzhou'],
                ['zip', 'Postal / ZIP Code', '510000'],
              ].map(([key, label, placeholder]) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                    {label}
                  </label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={cfgDraft.china_warehouse?.[key] ?? ''}
                    onChange={(e) =>
                      setCfgDraft((prev: any) => ({
                        ...prev,
                        china_warehouse: {
                          ...(prev.china_warehouse || {}),
                          [key]: e.target.value,
                        },
                      }))
                    }
                    placeholder={placeholder}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-900 disabled:bg-gray-100 outline-none focus:border-indigo-600"
                  />
                </div>
              ))}
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                  Full China Warehouse Street Address
                </label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={cfgDraft.china_warehouse?.address ?? ''}
                  onChange={(e) =>
                    setCfgDraft((prev: any) => ({
                      ...prev,
                      china_warehouse: {
                        ...(prev.china_warehouse || {}),
                        address: e.target.value,
                      },
                    }))
                  }
                  placeholder="e.g. Room 204, Building B, Baiyun District Cargo Warehouse, Guangzhou, China"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-900 disabled:bg-gray-100 outline-none focus:border-indigo-600"
                />
              </div>
            </div>
            {isSuperAdmin && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void handleSaveConfig(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {savingConfig && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Warehouse
                </button>
              </div>
            )}
          </div>

          {/* FX, International Cargo & Margin Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              ['store_name', 'Official Storefront Name', 'text'],
              ['default_lead_time_label', 'Storefront Delivery ETA Badge', 'text'],
              ['usd_ngn_rate', 'USD → NGN Rate (₦)', 'number'],
              ['cny_ngn_rate', 'CNY → NGN Rate (₦)', 'number'],
              ['fx_buffer_pct', 'FX Volatility Buffer (%)', 'number'],
              ['china_air_normal_usd_kg', 'China Air Normal ($/kg)', 'number'],
              ['china_air_sensitive_usd_kg', 'China Air Battery/Liquid ($/kg)', 'number'],
              ['us_air_usd_kg', 'US / UK Air Cargo ($/kg)', 'number'],
              ['china_sea_usd_cbm', 'China Sea Groupage ($/CBM)', 'number'],
              ['origin_courier_usd', 'Origin Domestic Courier ($)', 'number'],
              ['clearing_buffer_ngn', 'Clearing / Packaging Buffer (₦)', 'number'],
              ['default_margin_pct', 'Default Target Margin (%)', 'number'],
              ['min_margin_floor_pct', 'Auto-Pause Margin Floor (%)', 'number'],
              ['default_delivery_fee_ngn', 'Fallback Local Delivery Fee (₦)', 'number'],
            ].map(([field, label, type]) => (
              <div key={field}>
                <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">
                  {label}
                </label>
                <input
                  type={type}
                  step={type === 'number' ? 'any' : undefined}
                  disabled={!isSuperAdmin}
                  value={cfgDraft[field] ?? ''}
                  onChange={(e) =>
                    setCfgDraft((prev: any) => ({
                      ...prev,
                      [field]: type === 'number' ? Number(e.target.value) : e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-900 disabled:bg-gray-100 outline-none focus:border-brand-orange"
                />
              </div>
            ))}
          </div>

          {/* State-Based Nigeria Checkout Delivery Rate Table + Quick Bulk Controls */}
          <div className="p-4 rounded-xl bg-orange-50/40 border border-orange-200/80 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-brand-orange" />
                    Nigeria State-Based Delivery Fees (Added at JI Trust Checkout)
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      cfgDraft.free_delivery_enabled
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-orange-100 text-brand-orange border border-orange-200'
                    }`}
                  >
                    {cfgDraft.free_delivery_enabled ? 'Free Delivery Promo ON' : 'State Rates Active'}
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 mt-0.5">
                  Kept separate from listed product prices so shoppers see lower base prices first, then select their state at checkout.
                </p>
              </div>

              {isSuperAdmin && (
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-black text-emerald-900 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(cfgDraft.free_delivery_enabled)}
                    onChange={(e) =>
                      setCfgDraft((prev: any) => ({
                        ...prev,
                        free_delivery_enabled: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                  Free Nationwide Delivery
                </label>
              )}
            </div>

            {cfgDraft.free_delivery_enabled && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-900 font-semibold">
                <strong>Free Delivery Promo active:</strong> Base state delivery fees show as <strong>FREE (₦0)</strong> at checkout while your custom 37-state rates stay saved below. Explicit per-product bulky item surcharges still apply if configured.
              </div>
            )}

            {/* Quick Bulk Controls: Set Flat Fee for All 37 + Reset Defaults */}
            {isSuperAdmin && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end bg-white p-3 rounded-xl border border-orange-200/70">
                <div className="lg:col-span-5">
                  <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">
                    Set Flat Fee for All 37 States (₦)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={flatFeeInput}
                      onChange={(e) => setFlatFeeInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-black text-gray-900 outline-none focus:border-brand-orange"
                    />
                    <button
                      type="button"
                      onClick={handleApplyFlatDeliveryFee}
                      className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-[11px] font-black whitespace-nowrap cursor-pointer"
                    >
                      Apply to All 37
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-7 flex flex-wrap items-center justify-start lg:justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleResetDefaultStateRates}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllStates((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showAllStates ? (
                      <>
                        Hide 37 States <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Edit Individual 37 States <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={savingConfig}
                    onClick={() => void handleSaveConfig(false)}
                    className="px-3.5 py-1.5 rounded-lg bg-brand-orange hover:bg-orange-700 text-white text-[11px] font-black inline-flex items-center gap-1 disabled:opacity-60 cursor-pointer"
                  >
                    {savingConfig && <Loader2 className="w-3 h-3 animate-spin" />}
                    Save Delivery Fees
                  </button>
                </div>
              </div>
            )}

            {/* Quick 7-Zone Presets */}
            {isSuperAdmin && deliveryZones.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase text-gray-500">
                  Quick-Edit by Nigerian Zone (Sets every state in that zone at once)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {deliveryZones.map((zone) => (
                    <div
                      key={zone.key}
                      className="bg-white rounded-lg border border-gray-200 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-black text-gray-900 truncate">
                          {zone.label}
                        </span>
                        <span className="text-[9px] font-bold text-gray-400 shrink-0">
                          {zone.states.length} {zone.states.length === 1 ? 'state' : 'states'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={zoneFeeInputs[zone.key] ?? String(zone.defaultFee)}
                          onChange={(e) =>
                            setZoneFeeInputs((prev) => ({ ...prev, [zone.key]: e.target.value }))
                          }
                          className="w-full px-2 py-1 rounded border border-gray-200 text-xs font-black text-gray-900 outline-none focus:border-brand-orange"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyZoneDeliveryFee(zone)}
                          className="px-2.5 py-1 rounded bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 text-[10px] font-black shrink-0 cursor-pointer"
                        >
                          Set
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showAllStates && (
              <div className="space-y-2.5 pt-1">
                <div className="relative max-w-xs">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    placeholder="Filter state (e.g. Lagos, Abuja, Kano)..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-brand-orange"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {states
                    .filter((st) =>
                      !stateFilter.trim()
                        ? true
                        : st.toLowerCase().includes(stateFilter.trim().toLowerCase())
                    )
                    .map((st) => (
                      <div key={st} className="bg-white rounded-lg border border-gray-200 px-2.5 py-1.5">
                        <label className="block text-[10px] font-bold text-gray-500 truncate">{st}</label>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          disabled={!isSuperAdmin}
                          value={cfgDraft.state_delivery_rates?.[st] ?? cfgDraft.default_delivery_fee_ngn ?? 4500}
                          onChange={(e) =>
                            setCfgDraft((prev: any) => ({
                              ...prev,
                              state_delivery_rates: {
                                ...(prev.state_delivery_rates || {}),
                                [st]: Number(e.target.value),
                              },
                            }))
                          }
                          className="w-full text-xs font-black text-gray-900 outline-none mt-0.5 disabled:text-gray-500"
                        />
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          {isSuperAdmin && (
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
              <button
                type="button"
                disabled={savingConfig}
                onClick={() => void handleSaveConfig(false)}
                className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {savingConfig && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Settings
              </button>
              <button
                type="button"
                disabled={savingConfig || syncingPrices}
                onClick={() => void handleSaveConfig(true)}
                className="px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {(savingConfig || syncingPrices) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save &amp; Sync All Active Prices
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 1-CLICK SEND ORDER TO CJDROPSHIPPING MODAL                        */}
      {/* ================================================================= */}
      {cjModalOrder && (
        <div className="fixed inset-0 z-50 bg-gray-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-gray-900">
            <div className="p-4 bg-indigo-900 text-white flex items-center justify-between gap-2 sticky top-0 z-10">
              <div className="min-w-0">
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <Send className="w-4 h-4 text-amber-300" />
                  1-Click Send Order to CJdropshipping
                </h3>
                <p className="text-[11px] text-indigo-200 truncate">
                  {cjModalOrder.escrow_reference} • {cjModalOrder.ad_title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCjModalOrder(null)}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Destination Mode Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCjDestMode('china_warehouse');
                    void fetchCjPrepareForOrder(
                      cjModalOrder,
                      'china_warehouse',
                      cjSelectedVid || undefined,
                      cjQuantity,
                      false
                    );
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    cjDestMode === 'china_warehouse'
                      ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                      : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                    <Warehouse className="w-4 h-4 text-indigo-600" />
                    China Consolidator Warehouse
                  </p>
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    Recommended for Nigeria. Cheap China domestic delivery to your Guangzhou/Yiwu air-cargo agent.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCjDestMode('direct_nigeria');
                    void fetchCjPrepareForOrder(
                      cjModalOrder,
                      'direct_nigeria',
                      cjSelectedVid || undefined,
                      cjQuantity,
                      false
                    );
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    cjDestMode === 'direct_nigeria'
                      ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                      : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                    <Plane className="w-4 h-4 text-brand-orange" />
                    Direct to Customer in Nigeria
                  </p>
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    CJ ships directly to {cjModalOrder.buyer_name} ({cjModalOrder.delivery_state || 'Nigeria'}). Check live USD postage below first.
                  </p>
                </button>
              </div>

              {cjPrepLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs font-bold text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  Fetching live CJ product variants &amp; freight quotes...
                </div>
              ) : cjPrepError ? (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-800 font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{cjPrepError}</span>
                </div>
              ) : cjPrepData ? (
                <>
                  {/* Variant & Quantity Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">
                        CJ Product Variant ({(cjPrepData.variants || []).length} available)
                      </label>
                      <select
                        value={cjSelectedVid}
                        onChange={(e) => {
                          const nextVid = e.target.value;
                          setCjSelectedVid(nextVid);
                          void fetchCjPrepareForOrder(cjModalOrder, cjDestMode, nextVid, cjQuantity, true);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                      >
                        {(cjPrepData.variants || []).map((v: any) => (
                          <option key={v.vid} value={v.vid}>
                            {v.name || v.sku || v.vid}
                            {v.priceUsd ? ` — $${Number(v.priceUsd).toFixed(2)}` : ''}
                            {v.weightKg ? ` (${v.weightKg}kg)` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={cjQuantity}
                        onChange={(e) => {
                          const nextQty = Math.max(1, Number(e.target.value) || 1);
                          setCjQuantity(nextQty);
                          void fetchCjPrepareForOrder(cjModalOrder, cjDestMode, cjSelectedVid, nextQty, true);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-bold"
                      />
                    </div>
                  </div>

                  {/* Live CJ Freight Quotes */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-extrabold uppercase text-gray-500">
                      Select Live CJ Shipping Method ({cjDestMode === 'china_warehouse' ? 'CN → CN Warehouse' : 'CN → Nigeria'})
                    </label>
                    {cjPrepData.freightError && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900 font-semibold">
                        {cjPrepData.freightError}
                      </div>
                    )}
                    {(cjPrepData.freightOptions || []).length === 0 ? (
                      <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-xs text-gray-600">
                        CJ returned no automated shipping lines for this destination/variant. Try switching between China Consolidator Warehouse and Direct to Nigeria, or place the order directly on CJ.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                        {(cjPrepData.freightOptions || []).map((opt: any) => {
                          const active = cjSelectedLogistic === opt.logisticName;
                          return (
                            <button
                              key={opt.logisticName}
                              type="button"
                              onClick={() => setCjSelectedLogistic(opt.logisticName)}
                              className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                active
                                  ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                                  : 'bg-white border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-gray-900 truncate">
                                  {opt.logisticName}
                                </span>
                                <span className="text-xs font-black text-emerald-700 shrink-0">
                                  ${Number(opt.logisticPriceUsd || 0).toFixed(2)}
                                </span>
                              </div>
                              <p className="text-[10px] text-gray-500 mt-0.5">
                                ≈ {formatNaira(opt.estimatedNgn)}
                                {opt.logisticAging ? ` • Est. ${opt.logisticAging} days` : ''}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Destination Address Confirmation */}
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-black text-gray-900">
                        {cjDestMode === 'china_warehouse'
                          ? 'China Consolidator Warehouse Address'
                          : 'Customer Delivery Address in Nigeria'}
                      </p>
                      {cjDestMode === 'china_warehouse' && !cjPrepData.chinaWarehouseReady && (
                        <button
                          type="button"
                          onClick={() => {
                            setCjModalOrder(null);
                            setSubTab('settings');
                          }}
                          className="text-[11px] font-bold text-brand-orange hover:underline cursor-pointer"
                        >
                          Save permanently in Pricing &amp; API →
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={cjDestForm.recipientName}
                        onChange={(e) => setCjDestForm((p) => ({ ...p, recipientName: e.target.value }))}
                        placeholder="Recipient Name *"
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={cjDestForm.phone}
                        onChange={(e) => setCjDestForm((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="Phone Number *"
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={cjDestForm.province}
                        onChange={(e) => setCjDestForm((p) => ({ ...p, province: e.target.value }))}
                        placeholder={cjDestMode === 'china_warehouse' ? 'Province (e.g. Guangdong)' : 'State (e.g. Lagos)'}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={cjDestForm.city}
                        onChange={(e) => setCjDestForm((p) => ({ ...p, city: e.target.value }))}
                        placeholder={cjDestMode === 'china_warehouse' ? 'City (e.g. Guangzhou)' : 'City / Area'}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={cjDestForm.address}
                        onChange={(e) => setCjDestForm((p) => ({ ...p, address: e.target.value }))}
                        placeholder="Full Street / Warehouse Address *"
                        className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs"
                      />
                    </div>
                  </div>

                  {/* Safe Payment Option */}
                  <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 space-y-1.5">
                    <label className="inline-flex items-start gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isSuperAdmin}
                        checked={isSuperAdmin && cjPayWithBalance}
                        onChange={(e) => setCjPayWithBalance(e.target.checked)}
                        className="w-4 h-4 mt-0.5 accent-amber-600"
                      />
                      <span>
                        Auto-pay instantly using CJ Wallet Balance (Tier 1 Super Admin only)
                        <span className="block text-[11px] font-medium text-amber-900/85 mt-0.5">
                          {cjPayWithBalance
                            ? 'CJ will immediately deduct the product + shipping cost from your CJ Wallet and dispatch.'
                            : 'Safe Default (Recommended): Creates the order in MyCJ with zero automatic charge so you can review and pay in MyCJ.'}
                        </span>
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setCjModalOrder(null)}
                      className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={
                        submittingCj ||
                        !cjSelectedVid ||
                        !cjSelectedLogistic ||
                        !cjDestForm.recipientName.trim() ||
                        !cjDestForm.phone.trim() ||
                        !cjDestForm.address.trim()
                      }
                      onClick={() => void handleSubmitOrderToCj()}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {submittingCj ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {cjPayWithBalance
                        ? 'Submit & Pay via CJ Wallet'
                        : 'Confirm & Send Draft Order to CJ'}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
