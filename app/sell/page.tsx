"use client";

import { getAdPath, getAdUrl, slugifyAdTitle } from '../lib/adUrl';
import { useState, useEffect, Suspense, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Loader2,
  Plus,
  X,
  ChevronRight,
  ArrowLeft,
  MapPin,
  Search,
  Check,
  AlertCircle,
  Truck,
  Building2,
} from 'lucide-react';
import { CategoryIcon } from '../lib/categoryIcons';
import { getCategorySpecConfig } from '../lib/categorySpecs';
import { getMinimumAdPrice } from '../lib/priceGuard';
import TurnstileWidget, { useTurnstileSiteKey } from '../components/TurnstileWidget';
import { parseInitialShopLocation } from '../components/ShopLocationFields';

const API_URL = 'https://ji-africa-backend.onrender.com/api';

interface ExtraLocationItem {
  region_id: string;
  sub_region_id: string;
  label: string;
}

function normStateName(val: string): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+state$/i, '')
    .replace(/\s*\(fct\)$/i, '')
    .replace(/^federal capital territory$/i, 'abuja')
    .replace(/\s+/g, ' ');
}

interface CategoryNode {
  name: string;
  children: CategoryNode[];
}

function buildCategoryTree(cat: any): CategoryNode[] {
  if (Array.isArray(cat?.category_tree) && cat.category_tree.length > 0) {
    return cat.category_tree;
  }
  const raw = cat?.subcategories;
  if (Array.isArray(raw)) {
    return raw
      .map((item: any) =>
        typeof item === 'string'
          ? { name: item, children: [] }
          : item?.name
          ? { name: item.name, children: Array.isArray(item.children) ? item.children : [] }
          : null
      )
      .filter(Boolean) as CategoryNode[];
  }
  return [];
}

function SellFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const isEdit = !!editId;

  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState('');

  // Reference Data
  const [categories, setCategories] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [subRegions, setSubRegions] = useState<any[]>([]);

  // Form States
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [subSubcategory, setSubSubcategory] = useState('');
  const [displayCategory, setDisplayCategory] = useState('Select Category');

  // Optional Secondary Category (allows sellers to list in up to 2 categories/subcategories)
  const [secondaryCategoryId, setSecondaryCategoryId] = useState('');
  const [secondarySubcategory, setSecondarySubcategory] = useState('');
  const [secondarySubSubcategory, setSecondarySubSubcategory] = useState('');
  const [displaySecondaryCategory, setDisplaySecondaryCategory] = useState('');
  const [categoryPickerTarget, setCategoryPickerTarget] = useState<'primary' | 'secondary'>('primary');

  const [regionId, setRegionId] = useState('');
  const [subRegionId, setSubRegionId] = useState('');
  const [displayLocation, setDisplayLocation] = useState('Select State/LGA');
  const [extraLocations, setExtraLocations] = useState<ExtraLocationItem[]>([]);
  const [locationPickerTarget, setLocationPickerTarget] = useState<'primary' | 'extra'>('primary');
  const [sellerShopDefaultLoc, setSellerShopDefaultLoc] = useState<ExtraLocationItem | null>(null);

  // Industry-Specific Specifications (Type, Brand, Model, Condition)
  const [itemType, setItemType] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [condition, setCondition] = useState('Brand New');

  const [status, setStatus] = useState('Available');
  const [stockQuantity, setStockQuantity] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [nationwideDelivery, setNationwideDelivery] = useState(false);
  const [localDeliveryMode, setLocalDeliveryMode] = useState<
    '' | 'Pickup Available' | 'Pay on Delivery (Local)'
  >('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [isNegotiable, setIsNegotiable] = useState('false');
  const [jiTrustEnabled, setJiTrustEnabled] = useState(false);
  const [publishedShareAd, setPublishedShareAd] = useState<any>(null);
  const [showJiTrustTerms, setShowJiTrustTerms] = useState(false);
  const [smartCaption, setSmartCaption] = useState('');
  const [smartParsedNote, setSmartParsedNote] = useState('');
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [missingPhone, setMissingPhone] = useState(false);
  const [customSlug, setCustomSlug] = useState('');
  const { configured: turnstileConfigured } = useTurnstileSiteKey();
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [postingQuota, setPostingQuota] = useState<{
    unlimited: boolean;
    dailyLimit: number | null;
    usedToday: number;
    remainingToday: number | null;
    nextResetAt: string | null;
    role?: string;
  } | null>(null);

  const handleSmartCaptionAutoFill = (overrideText?: string) => {
    const raw = (overrideText !== undefined ? overrideText : smartCaption).trim();
    if (!raw) return;
    const lower = raw.toLowerCase();

    // 1. Extract Price (e.g., 950k, 1.5m, ₦450,000, 120000)
    const mMatch = lower.match(/(?:₦|ngn|n)?\s*(\d+(?:\.\d+)?)\s*m\b/);
    const kMatch = lower.match(/(?:₦|ngn|n)?\s*(\d+(?:\.\d+)?)\s*k\b/);
    const numMatch = raw.replace(/,/g, '').match(/(?:₦|NGN|N)?\s*(\d{4,9})\b/);
    if (mMatch) {
      setPrice(String(Math.round(parseFloat(mMatch[1]) * 1_000_000)));
    } else if (kMatch) {
      setPrice(String(Math.round(parseFloat(kMatch[1]) * 1_000)));
    } else if (numMatch) {
      setPrice(numMatch[1]);
    }

    // 2. Extract Condition
    if (/tokunbo|uk used|us used|foreign used|direct belgium|belgium/.test(lower)) {
      setCondition('Foreign Used (Tokunbo)');
    } else if (/nigerian used|naija used|fairly used/.test(lower)) {
      setCondition('Nigerian Used');
    } else if (/brand new|sealed|new/.test(lower)) {
      setCondition('Brand New');
    }

    // 3. Extract Negotiable
    if (/negotiable|neg\b|last price|ono/.test(lower)) {
      setIsNegotiable('true');
    }

    // 4. Match Category automatically
    const catRules: Array<{ keywords: RegExp; catMatch: RegExp }> = [
      { keywords: /iphone|samsung|pixel|tecno|infinix|redmi|xiaomi|ipad|tablet|airpods|earpiece|smartwatch/, catMatch: /phone/i },
      { keywords: /laptop|macbook|hp |dell|lenovo|asus|acer|ps5|ps4|xbox|tv|television|speaker|camera|printer/, catMatch: /electronic/i },
      { keywords: /toyota|honda|lexus|mercedes|benz|camry|corolla|accord|suv|car|bus|truck|keke|motorcycle/, catMatch: /vehicle/i },
      { keywords: /apartment|flat|duplex|bungalow|land|plot|shop|office|rent|for sale|self contain/, catMatch: /property/i },
      { keywords: /sofa|bed|mattress|fridge|freezer|ac |air conditioner|generator|gas cooker|washing machine/, catMatch: /home|furniture/i },
      { keywords: /shoe|sneaker|bag|watch|dress|gown|shirt|perfume|wig|hair/, catMatch: /fashion|beauty/i },
    ];
    for (const rule of catRules) {
      if (rule.keywords.test(lower)) {
        const matchedCat = categories.find((c) => rule.catMatch.test(c.name));
        if (matchedCat) {
          setCategoryId(String(matchedCat.id));
          setDisplayCategory(matchedCat.name);
        }
        break;
      }
    }

    // 5. Match Nigerian State automatically
    for (const reg of regions) {
      const stateName = reg.name.replace(/\s*State$/i, '').toLowerCase();
      if (
        lower.includes(stateName) ||
        (stateName.includes('abuja') && /abuja|wuse|garki|maitama|gwarinpa|kubwa|lugbe|jabi/.test(lower)) ||
        (stateName.includes('lagos') && /lagos|ikeja|lekki|ajah|yaba|surulere|victoria island/.test(lower))
      ) {
        setRegionId(String(reg.id));
        setDisplayLocation(reg.name.replace(/\s*State$/i, ''));
        break;
      }
    }

    // 6. Clean Title (first line or first ~65 chars) + full Description
    const firstLine = raw.split(/\n|\./)[0].trim();
    if (!title.trim()) {
      setTitle(firstLine.slice(0, 70));
    }
    if (!description.trim()) {
      setDescription(raw);
    }

    setSmartParsedNote('Auto-filled details from your caption! Review category/LGA and upload photos.');
  };

  // Images State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  // 4-Level Category Modal Navigation Stack
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [pickerMainCat, setPickerMainCat] = useState<any>(null);
  const [pickerPath, setPickerPath] = useState<CategoryNode[]>([]);

  // Location Modal States
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [activeRegionForLga, setActiveRegionForLga] = useState<any>(null);
  const [loadingLgas, setLoadingLgas] = useState(false);

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => String(c.id) === String(categoryId)) || null,
    [categories, categoryId]
  );

  const specConfig = useMemo(
    () => getCategorySpecConfig(selectedCategoryObj?.name || displayCategory),
    [selectedCategoryObj, displayCategory]
  );

  const availableModelsForBrand = useMemo(() => {
    const found = specConfig.brands.find(
      (b) => b.name.toLowerCase() === brand.trim().toLowerCase()
    );
    return found ? found.models : [];
  }, [specConfig, brand]);

  
  // Hydrate /sell automatically when arriving from the Free WhatsApp Flyer Maker
  useEffect(() => {
    if (isEdit || typeof window === 'undefined') return;
    const rawDraft = localStorage.getItem('ji_flyer_draft');
    if (!rawDraft) return;
    try {
      const draft = JSON.parse(rawDraft);
      if (draft.title) setTitle(String(draft.title));
      if (draft.price) setPrice(String(draft.price));
      if (draft.condition) setCondition(String(draft.condition));
      if (typeof draft.is_negotiable === 'boolean') {
        setIsNegotiable(draft.is_negotiable ? 'true' : 'false');
      }
      if (draft.ji_trust_enabled) setJiTrustEnabled(true);
      if (draft.location || draft.phone) {
        const locPart = draft.location ? `Location: ${draft.location}. ` : '';
        const phonePart = draft.phone ? `Call / WhatsApp: ${draft.phone}` : '';
        setDescription(`${locPart}${phonePart}`.trim());
      }
      if (draft.imageDataUrl && String(draft.imageDataUrl).startsWith('data:image/')) {
        fetch(draft.imageDataUrl)
          .then((r) => r.blob())
          .then((blob) => {
            const ext = blob.type.includes('png') ? 'png' : 'jpg';
            const file = new File([blob], `whatsapp-flyer-product.${ext}`, {
              type: blob.type || 'image/jpeg',
            });
            setSelectedFiles((prev) => (prev.length === 0 ? [file] : prev));
          })
          .catch(() => {});
      }
      localStorage.removeItem('ji_flyer_draft');
    } catch {}
  }, [isEdit]);

  // 1. Auth Guard + Load Categories, Regions & Existing Ad (if editing)
  useEffect(() => {
    const token = localStorage.getItem('ji_token');
    if (!token) {
      const target = editId ? `/sell?edit=${encodeURIComponent(editId)}` : '/sell';
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    try {
      const u = JSON.parse(localStorage.getItem('ji_user') || '{}');
      setIsAdminUser(
        ['admin', 'super_admin', 'moderator', 'country_manager'].includes(
          String(u?.role || '').toLowerCase()
        )
      );
      setMissingPhone(!String(u?.phone || '').trim());
    } catch {}

    async function initData() {
      try {
        const [catRes, regRes, quotaRes] = await Promise.all([
          fetch(`${API_URL}/categories`),
          fetch(`${API_URL}/locations/countries/1/regions`),
          fetch(`${API_URL}/ads/posting-quota`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ]);

        if (quotaRes && quotaRes.ok) {
          const qData = await quotaRes.json().catch(() => null);
          if (qData && typeof qData.unlimited === 'boolean') {
            setPostingQuota(qData);
          }
        }

        const catData = catRes.ok ? await catRes.json() : [];
        const regData = regRes.ok ? await regRes.json() : [];

        catData.sort(
          (a: any, b: any) => (Number(a.display_order) || 99) - (Number(b.display_order) || 99)
        );
        regData.sort((a: any, b: any) => a.name.localeCompare(b.name));

        const enrichedCats = catData.map((c: any) => ({
          ...c,
          tree: buildCategoryTree(c),
        }));
        setCategories(enrichedCats);
        setRegions(regData);

        // Resolve seller's saved shop location (State + LGA) so new ads auto-fill primary location
        try {
          const savedUser = JSON.parse(localStorage.getItem('ji_user') || '{}');
          const parsedShop = parseInitialShopLocation(savedUser);
          if (parsedShop.state && Array.isArray(regData) && regData.length > 0) {
            const matchedShopReg = regData.find(
              (r: any) => normStateName(r.name) === normStateName(parsedShop.state)
            );
            if (matchedShopReg) {
              const cleanState = matchedShopReg.name.replace(/\s*State$/i, '');
              let resolvedShopLoc: ExtraLocationItem = {
                region_id: String(matchedShopReg.id),
                sub_region_id: '',
                label: cleanState,
              };
              if (parsedShop.lga) {
                try {
                  const subRes = await fetch(
                    `${API_URL}/locations/regions/${matchedShopReg.id}/sub-regions`
                  );
                  const subList = subRes.ok ? await subRes.json() : [];
                  const targetLgaLow = parsedShop.lga.trim().toLowerCase();
                  const matchedSub = Array.isArray(subList)
                    ? subList.find(
                        (s: any) =>
                          String(s.name || '').trim().toLowerCase() === targetLgaLow ||
                          String(s.name || '').trim().toLowerCase().includes(targetLgaLow)
                      )
                    : null;
                  if (matchedSub) {
                    resolvedShopLoc = {
                      region_id: String(matchedShopReg.id),
                      sub_region_id: String(matchedSub.id),
                      label: `${matchedSub.name}, ${cleanState}`,
                    };
                  }
                } catch {}
              }
              setSellerShopDefaultLoc(resolvedShopLoc);
              if (!editId) {
                setRegionId(resolvedShopLoc.region_id);
                setSubRegionId(resolvedShopLoc.sub_region_id);
                setDisplayLocation(resolvedShopLoc.label);
              }
            }
          }
        } catch {}

        if (editId) {
          let adData: any = null;
          const singleRes = await fetch(`${API_URL}/ads/${editId}`, { cache: 'no-store' });
          if (singleRes.ok) {
            const raw = await singleRes.json();
            adData = raw.ad || raw;
          } else {
            const listRes = await fetch(`${API_URL}/ads?page=1&limit=100`);
            if (listRes.ok) {
              const listJson = await listRes.json();
              adData = (listJson.ads || []).find((a: any) => String(a.id) === String(editId));
            }
          }

          if (adData) {
            setTitle(adData.title || '');
            setCustomSlug(adData.slug || '');
            setCategoryId(String(adData.category_id || ''));
            setSubcategory(adData.subcategory || '');
            setSubSubcategory(adData.sub_subcategory || '');

            const matchedCat = enrichedCats.find(
              (c: any) => String(c.id) === String(adData.category_id)
            );
            const labelParts = [adData.subcategory, adData.sub_subcategory].filter(Boolean);
            setDisplayCategory(
              labelParts.length > 0 ? labelParts.join(' • ') : matchedCat?.name || 'Select Category'
            );

            const loadedSecCatId =
              adData.secondary_category_id || adData.attributes?.secondary_category_id || '';
            const loadedSecSub =
              adData.secondary_subcategory || adData.attributes?.secondary_subcategory || '';
            const loadedSecSubSub =
              adData.secondary_sub_subcategory || adData.attributes?.secondary_sub_subcategory || '';
            if (loadedSecCatId) {
              setSecondaryCategoryId(String(loadedSecCatId));
              setSecondarySubcategory(String(loadedSecSub || ''));
              setSecondarySubSubcategory(String(loadedSecSubSub || ''));
              const matchedSecCat = enrichedCats.find(
                (c: any) => String(c.id) === String(loadedSecCatId)
              );
              const secLabelParts = [loadedSecSub, loadedSecSubSub].filter(Boolean);
              setDisplaySecondaryCategory(
                secLabelParts.length > 0
                  ? `${matchedSecCat?.name ? `${matchedSecCat.name} • ` : ''}${secLabelParts.join(' • ')}`
                  : matchedSecCat?.name || ''
              );
            }

            setItemType(adData.type || '');
            setBrand(adData.brand || '');
            setModel(adData.attributes?.model || '');
            setCondition(adData.condition || 'Brand New');

            if (adData.region_id) {
              setRegionId(String(adData.region_id));
              const matchedReg = regData.find(
                (r: any) => String(r.id) === String(adData.region_id)
              );
              const cleanState = matchedReg ? matchedReg.name.replace(/\s*State$/i, '') : '';
              if (adData.sub_region_id) {
                setSubRegionId(String(adData.sub_region_id));
                try {
                  const subRes = await fetch(
                    `${API_URL}/locations/regions/${adData.region_id}/sub-regions`
                  );
                  const subList = subRes.ok ? await subRes.json() : [];
                  const matchedSub = subList.find(
                    (s: any) => String(s.id) === String(adData.sub_region_id)
                  );
                  if (matchedSub && cleanState) {
                    setDisplayLocation(`${matchedSub.name}, ${cleanState}`);
                  } else if (cleanState) {
                    setDisplayLocation(cleanState);
                  }
                } catch {
                  if (cleanState) setDisplayLocation(cleanState);
                }
              } else if (cleanState) {
                setDisplayLocation(cleanState);
              }
            }

            setStatus(adData.status === 'Sold' ? 'Out of Stock' : adData.status || 'Available');
            setStockQuantity(
              adData.stock_quantity !== null && adData.stock_quantity !== undefined
                ? String(adData.stock_quantity)
                : ''
            );
            setExternalLink(adData.youtube_link || '');
            const rawDelivery = String(adData.delivery_option || '');
            setNationwideDelivery(
              Boolean(
                adData.nationwide_delivery ||
                  adData.attributes?.nationwide_delivery ||
                  /nationwide/i.test(rawDelivery)
              )
            );
            if (/pay on delivery/i.test(rawDelivery)) {
              setLocalDeliveryMode('Pay on Delivery (Local)');
            } else if (/pickup/i.test(rawDelivery)) {
              setLocalDeliveryMode('Pickup Available');
            } else {
              setLocalDeliveryMode('');
            }
            const loadedExtras = Array.isArray(adData.extra_locations)
              ? adData.extra_locations
              : Array.isArray(adData.attributes?.extra_locations)
              ? adData.attributes.extra_locations
              : [];
            setExtraLocations(
              loadedExtras
                .filter((loc: any) => loc && loc.label && loc.region_id)
                .slice(0, 3)
                .map((loc: any) => ({
                  region_id: String(loc.region_id),
                  sub_region_id: loc.sub_region_id ? String(loc.sub_region_id) : '',
                  label: String(loc.label),
                }))
            );
            setDescription(adData.description || '');
            setPrice(String(adData.price || ''));
            setIsNegotiable(adData.is_negotiable ? 'true' : 'false');
            setJiTrustEnabled(Boolean(adData.ji_trust_enabled));

            if (adData.image) {
              try {
                const parsed = JSON.parse(adData.image);
                const arr = Array.isArray(parsed) ? parsed : [adData.image];
                setExistingImages(
                  arr.map((img: string) =>
                    img.startsWith('http') || img.startsWith('data:')
                      ? img
                      : `https://ji-africa-backend.onrender.com${img}`
                  )
                );
              } catch {
                setExistingImages([adData.image]);
              }
            }
          }
        }
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setInitializing(false);
      }
    }

    initData();
  }, [editId, router]);

  // --- 4-LEVEL CATEGORY PICKER HANDLERS (Main + Optional Secondary Category) ---
  const applyCategorySelection = (cat: any, pathNodes: CategoryNode[]) => {
    const l2 = pathNodes[0]?.name || '';
    const l3 = pathNodes[1]?.name || '';
    const l4 = pathNodes[2]?.name || '';
    const combinedSubSub = [l3, l4].filter(Boolean).join(' • ');
    const displayParts = [l2, l3, l4].filter(Boolean);

    if (categoryPickerTarget === 'secondary') {
      const sameAsPrimary =
        String(cat.id) === String(categoryId) &&
        String(l2).toLowerCase() === String(subcategory).toLowerCase();
      if (!sameAsPrimary) {
        setSecondaryCategoryId(String(cat.id));
        setSecondarySubcategory(l2);
        setSecondarySubSubcategory(combinedSubSub);
        setDisplaySecondaryCategory(
          displayParts.length > 0 ? `${cat.name} • ${displayParts.join(' • ')}` : cat.name
        );
      }
      setShowCategoryModal(false);
      setPickerMainCat(null);
      setPickerPath([]);
      return;
    }

    setCategoryId(String(cat.id));
    setSubcategory(l2);
    setSubSubcategory(combinedSubSub);
    setDisplayCategory(displayParts.length > 0 ? displayParts.join(' • ') : cat.name);

    const nextSpec = getCategorySpecConfig(cat.name);
    if (!nextSpec.conditions.includes(condition)) {
      setCondition(nextSpec.conditions[0] || 'Brand New');
    }

    setShowCategoryModal(false);
    setPickerMainCat(null);
    setPickerPath([]);
  };

  const handleSelectMainCategory = (cat: any) => {
    const tree: CategoryNode[] = cat.tree || [];
    if (tree.length === 0) {
      applyCategorySelection(cat, []);
    } else {
      setPickerMainCat(cat);
      setPickerPath([]);
    }
  };

  const handleSelectTreeNode = (node: CategoryNode) => {
    const nextPath = [...pickerPath, node];
    if (node.children && node.children.length > 0 && nextPath.length < 3) {
      setPickerPath(nextPath);
    } else {
      applyCategorySelection(pickerMainCat, nextPath);
    }
  };

  // --- LOCATION PICKER HANDLERS ---
  const handleLoadLgas = async (region: any) => {
    setActiveRegionForLga(region);
    setLocationSearch('');
    setLoadingLgas(true);
    try {
      const res = await fetch(`${API_URL}/locations/regions/${region.id}/sub-regions`);
      const data = res.ok ? await res.json() : [];
      data.sort((a: any, b: any) => a.name.localeCompare(b.name));
      setSubRegions(data);
    } catch {
      setSubRegions([]);
    } finally {
      setLoadingLgas(false);
    }
  };

  const applyPickedLocation = (loc: ExtraLocationItem) => {
    if (locationPickerTarget === 'extra') {
      const targetKey = `${loc.region_id}:${loc.sub_region_id}`;
      const primaryKey = `${regionId}:${subRegionId}`;
      if (targetKey !== primaryKey) {
        setExtraLocations((prev) => {
          if (prev.length >= 3) return prev;
          if (prev.some((item) => `${item.region_id}:${item.sub_region_id}` === targetKey)) {
            return prev;
          }
          return [...prev, loc];
        });
      }
    } else {
      setRegionId(loc.region_id);
      setSubRegionId(loc.sub_region_id);
      setDisplayLocation(loc.label);
      const nextPrimaryKey = `${loc.region_id}:${loc.sub_region_id}`;
      setExtraLocations((prev) =>
        prev.filter((item) => `${item.region_id}:${item.sub_region_id}` !== nextPrimaryKey)
      );
    }
    setShowLocationModal(false);
    setActiveRegionForLga(null);
  };

  const handleSelectState = (region: any) => {
    applyPickedLocation({
      region_id: String(region.id),
      sub_region_id: '',
      label: region.name.replace(/\s*State$/i, ''),
    });
  };

  const handleSelectLga = (sub: any, region: any) => {
    applyPickedLocation({
      region_id: String(region.id),
      sub_region_id: String(sub.id),
      label: `${sub.name}, ${region.name.replace(/\s*State$/i, '')}`,
    });
  };

  const handleRemoveExtraLocation = (index: number) => {
    setExtraLocations((prev) => prev.filter((_, idx) => idx !== index));
  };

  // --- IMAGE COMPRESSION, PREVIEW & REORDER HANDLERS ---
  const compressImageFile = async (file: File): Promise<File> => {
    if (
      typeof window === 'undefined' ||
      !file.type.startsWith('image/') ||
      file.type === 'image/gif' ||
      file.size < 450 * 1024
    ) {
      return file;
    }
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(file);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(url);
              if (blob && blob.size > 0 && blob.size < file.size) {
                const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
                resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
              } else {
                resolve(file);
              }
            },
            'image/jpeg',
            0.84
          );
        } catch {
          URL.revokeObjectURL(url);
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files);
    e.target.value = '';
    const maxAllowed = Math.max(0, 5 - existingImages.length);
    const sliced = incoming.slice(0, maxAllowed);
    const optimized = await Promise.all(sliced.map(compressImageFile));
    setSelectedFiles((prev) => [...prev, ...optimized].slice(0, maxAllowed));
  };

  const setPrimaryExistingImage = (index: number) => {
    setExistingImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.unshift(item);
      return copy;
    });
  };

  const removeExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const [selectedFilePreviews, setSelectedFilePreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = selectedFiles.map((f) => URL.createObjectURL(f));
    setSelectedFilePreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selectedFiles]);

  const setPrimaryImage = (index: number) => {
    setSelectedFiles((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.unshift(item);
      return copy;
    });
  };

  const removePreviewImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  // --- SUBMIT AD ---
  const submittingRef = useRef(false);
  const draftIdempotencyKeyRef = useRef<string>('');
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [autoRedirectPaused, setAutoRedirectPaused] = useState(false);

  const createDraftKey = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `ad_${crypto.randomUUID()}`;
    }
    return `ad_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  };

  useEffect(() => {
    draftIdempotencyKeyRef.current = createDraftKey();
  }, [editId]);

  useEffect(() => {
    if (!publishedShareAd || autoRedirectPaused || redirectCountdown === null) return;
    if (redirectCountdown <= 0) {
      const targetUrl = publishedShareAd.id
        ? getAdPath(publishedShareAd)
        : '/dashboard/seller';
      router.push(targetUrl);
      const fallbackTimer = setTimeout(() => {
        if (typeof window !== 'undefined' && window.location.pathname === '/sell') {
          window.location.href = targetUrl;
        }
      }, 650);
      return () => clearTimeout(fallbackTimer);
    }
    const timer = setTimeout(() => {
      setRedirectCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [publishedShareAd, autoRedirectPaused, redirectCountdown, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    setError('');

    if (!categoryId || !regionId) {
      setError('Category and Location are required!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const numericPriceVal = Number(price);
    const minPriceCheck = getMinimumAdPrice({
      categoryName: selectedCategoryObj?.name || displayCategory,
      subcategory,
      subSubcategory,
      title,
    });
    if (!Number.isFinite(numericPriceVal) || numericPriceVal < minPriceCheck.minPrice) {
      setError(
        `Minimum realistic price for ${minPriceCheck.reasonLabel} is ₦${minPriceCheck.minPrice.toLocaleString('en-NG')}. Please enter the actual selling price (for wholesale/bulk items, list the pack or minimum-order price).`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!isEdit && selectedFiles.length === 0) {
      setError('Please add at least 1 photo of your item.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!isEdit && !isAdminUser && turnstileConfigured && !turnstileToken) {
      setError('Please complete the quick security check below before publishing your advert.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    const token = localStorage.getItem('ji_token');

    const formData = new FormData();
    formData.append('title', title.trim());
    if (isAdminUser) {
      formData.append('custom_slug', customSlug.trim());
    }
    formData.append('category_id', categoryId);
    formData.append('subcategory', subcategory || '');
    formData.append('sub_subcategory', subSubcategory || '');
    formData.append('secondary_category_id', secondaryCategoryId || '');
    formData.append('secondary_subcategory', secondarySubcategory || '');
    formData.append('secondary_sub_subcategory', secondarySubSubcategory || '');
    formData.append('type', itemType || '');
    formData.append('brand', brand || '');
    formData.append('model', model || '');
    const resolvedDeliveryOption = nationwideDelivery
      ? ['Nationwide Delivery', localDeliveryMode].filter(Boolean).join(' • ')
      : localDeliveryMode === 'Pickup Available'
      ? 'Pickup Only'
      : localDeliveryMode;

    formData.append('condition', condition);
    formData.append('price', price);
    formData.append('delivery_option', resolvedDeliveryOption);
    formData.append('nationwide_delivery', nationwideDelivery ? 'true' : 'false');
    formData.append(
      'extra_locations',
      JSON.stringify(
        extraLocations.slice(0, 3).map((loc) => ({
          region_id: parseInt(loc.region_id, 10),
          sub_region_id: loc.sub_region_id ? parseInt(loc.sub_region_id, 10) : null,
          label: loc.label,
        }))
      )
    );
    formData.append('description', description.trim());
    formData.append('youtube_link', externalLink);
    formData.append('status', status);
    formData.append('stock_quantity', stockQuantity.trim());
    formData.append('is_negotiable', isNegotiable);
    formData.append('ji_trust_enabled', jiTrustEnabled ? 'true' : 'false');

    formData.append('country_id', '1');
    formData.append('region_id', String(parseInt(regionId, 10)));
    if (subRegionId) {
      formData.append('sub_region_id', String(parseInt(subRegionId, 10)));
    }

    if (isEdit) {
      formData.append('retained_images', JSON.stringify(existingImages));
    }
    selectedFiles.forEach((file) => formData.append('images', file));

    if (!draftIdempotencyKeyRef.current) {
      draftIdempotencyKeyRef.current = createDraftKey();
    }
    const idempotencyKey = draftIdempotencyKeyRef.current;
    formData.append('idempotency_key', idempotencyKey);
    if (!isEdit && turnstileToken) {
      formData.append('turnstile_token', turnstileToken);
    }

    const url = isEdit ? `${API_URL}/ads/${editId}` : `${API_URL}/ads`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Idempotency-Key': idempotencyKey,
        },
        body: formData,
      });

      if (res.ok) {
        draftIdempotencyKeyRef.current = createDraftKey();
        const created = await res.json().catch(() => ({}));
        if (isEdit) {
          router.push('/dashboard/seller');
          router.refresh();
        } else {
          const newId = created.adId || created.id || '';
          const newSlug = created.slug || '';
          let previewImg = '';
          try {
            if (selectedFiles[0]) {
              previewImg = URL.createObjectURL(selectedFiles[0]);
            }
          } catch {}
          let userPhone = '';
          try {
            const u = JSON.parse(localStorage.getItem('ji_user') || '{}');
            userPhone = u?.phone || '';
          } catch {}

          const snapshot = {
            id: newId,
            slug: newSlug,
            title: title.trim(),
            price,
            condition,
            shop_address: displayLocation,
            is_negotiable: isNegotiable === 'true',
            ji_trust_enabled: jiTrustEnabled,
            seller_phone: userPhone,
            image: previewImg,
            flagged: Boolean(created.flagged || created.status === 'Flagged'),
            moderation_reason: created.moderation_reason || '',
          };

          // Clear form fields immediately so double-submission is impossible
          setTitle('');
          setPrice('');
          setDescription('');
          setSelectedFiles([]);
          setBrand('');
          setModel('');
          setItemType('');
          setStockQuantity('');
          setExternalLink('');
          setSmartCaption('');
          setSmartParsedNote('');
          setSecondaryCategoryId('');
          setSecondarySubcategory('');
          setSecondarySubSubcategory('');
          setDisplaySecondaryCategory('');

          setPublishedShareAd(snapshot);
          setTurnstileToken('');
          setTurnstileResetKey((k) => k + 1);
          setAutoRedirectPaused(Boolean(snapshot.flagged));
          setRedirectCountdown(snapshot.flagged ? null : 5);
          if (token) {
            fetch(`${API_URL}/ads/posting-quota`, {
              headers: { Authorization: `Bearer ${token}` },
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((qData) => {
                if (qData && typeof qData.unlimited === 'boolean') setPostingQuota(qData);
              })
              .catch(() => {});
          }
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      } else {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || 'Failed to save ad. Please try again.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      setError('Server error. Please check your connection and try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  if (initializing) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
      </div>
    );
  }

  // Full-Page Confirmation Screen on New Ad Publish (Prevents mobile confusion & duplicate submits)
  if (publishedShareAd) {
    const adUrl = publishedShareAd.id
      ? getAdUrl(publishedShareAd)
      : 'https://www.ji.africa';
    const waShareText = `Check out my advert on *ji.africa*:\n*${publishedShareAd.title}* — ₦${Number(
      publishedShareAd.price || 0
    ).toLocaleString('en-NG')}\nLocation: ${
      publishedShareAd.shop_address || 'Nigeria'
    }\n${adUrl}`;

    const isHeldForReview = Boolean(publishedShareAd.flagged);

    return (
      <div className="max-w-lg mx-auto py-8 px-4">
        <div
          className={`bg-white rounded-2xl border shadow-lg overflow-hidden ${
            isHeldForReview ? 'border-amber-300' : 'border-emerald-200'
          }`}
        >
          <div
            className={`${
              isHeldForReview ? 'bg-amber-600' : 'bg-emerald-600'
            } text-white p-6 text-center space-y-2`}
          >
            <div className="w-14 h-14 rounded-full bg-white/20 mx-auto flex items-center justify-center">
              {isHeldForReview ? (
                <AlertCircle className="w-8 h-8 text-white" />
              ) : (
                <Check className="w-8 h-8 text-white" />
              )}
            </div>
            <h1 className="text-xl font-black">
              {isHeldForReview ? 'Submitted for Admin Approval' : 'Advert Published & Live!'}
            </h1>
            <p className={`text-xs ${isHeldForReview ? 'text-amber-50' : 'text-emerald-100'}`}>
              {isHeldForReview
                ? 'Your listing contains sensitive keywords and has been held privately for admin review. It will appear on ji.africa once approved.'
                : 'Your photos have been watermarked and your listing is now visible to buyers on ji.africa.'}
            </p>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 bg-gray-50 border border-gray-200 rounded-xl">
              {publishedShareAd.image && (
                <img
                  src={publishedShareAd.image}
                  alt={publishedShareAd.title}
                  className="w-16 h-16 rounded-lg object-cover border border-gray-200 shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-gray-900 truncate">
                  {publishedShareAd.title}
                </p>
                <p className="text-base font-black text-brand-orange mt-0.5">
                  ₦{Number(publishedShareAd.price || 0).toLocaleString('en-NG')}
                </p>
                <p className="text-[11px] text-gray-500 truncate mt-0.5">
                  {publishedShareAd.shop_address || 'Nigeria'} • {publishedShareAd.condition}
                </p>
              </div>
            </div>

            {!autoRedirectPaused && redirectCountdown !== null && redirectCountdown > 0 && (
              <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-gray-700">
                  Opening your live advert in{' '}
                  <strong className="text-brand-orange">{redirectCountdown}s</strong>...
                </span>
                <button
                  type="button"
                  onClick={() => setAutoRedirectPaused(true)}
                  className="font-black text-brand-orange hover:underline"
                >
                  Stay here
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const target = publishedShareAd.id
                    ? getAdPath(publishedShareAd)
                    : '/dashboard/seller';
                  router.push(target);
                }}
                className="w-full py-3.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-sm font-black shadow-md transition"
              >
                View Your Live Advert
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(waShareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAutoRedirectPaused(true)}
                className="w-full py-3 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition"
              >
                Share Advert on WhatsApp
              </a>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPublishedShareAd(null);
                    setRedirectCountdown(null);
                  }}
                  className="py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold transition"
                >
                  Post Another Ad
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/seller')}
                  className="py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition"
                >
                  Seller Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filteredRegions = regions.filter((r) =>
    r.name.toLowerCase().includes(locationSearch.toLowerCase())
  );

  const filteredSubRegions = subRegions.filter((sr) =>
    sr.name.toLowerCase().includes(locationSearch.toLowerCase())
  );

  const currentPickerNodes: CategoryNode[] = !pickerMainCat
    ? []
    : pickerPath.length === 0
    ? pickerMainCat.tree || []
    : pickerPath[pickerPath.length - 1]?.children || [];

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      {/* Full-Screen Publishing Progress Overlay for Mobile & Desktop */}
      {loading && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-3 shadow-2xl border border-gray-200">
            <Loader2 className="w-10 h-10 animate-spin text-brand-orange mx-auto" />
            <h3 className="text-base font-black text-gray-900">
              {isEdit ? 'Updating Your Advert...' : 'Publishing Your Advert...'}
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Uploading &amp; watermarking your photos. Please wait a moment and do not tap back.
            </p>
          </div>
        </div>
      )}

      <h1 className="text-center font-black text-2xl text-gray-900">
        {isEdit ? 'Edit Listing' : 'Post ad'}
      </h1>

      {!isEdit && postingQuota && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
            postingQuota.unlimited
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : postingQuota.remainingToday === 0
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-gray-50 border-gray-200 text-gray-700'
          }`}
        >
          {postingQuota.unlimited ? (
            <span className="font-bold">
              Staff Account ({postingQuota.role?.replace('_', ' ')}): Unlimited daily advert posting enabled.
            </span>
          ) : postingQuota.remainingToday === 0 ? (
            <span className="font-bold">
              Daily limit reached ({postingQuota.usedToday}/{postingQuota.dailyLimit} adverts posted in the last 24 hours).
              {postingQuota.nextResetAt
                ? ` Next slot opens at ${new Date(postingQuota.nextResetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
                : ' Please try again tomorrow.'}
            </span>
          ) : (
            <span className="font-semibold">
              Daily Posting Allowance:{' '}
              <strong className="font-black text-brand-orange">
                {postingQuota.remainingToday} of {postingQuota.dailyLimit}
              </strong>{' '}
              adverts remaining today (24-hour window).
            </span>
          )}
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {missingPhone && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">
            You haven&apos;t added a WhatsApp/Phone number yet — buyers won&apos;t be able to call or message you on WhatsApp until you add one.
          </span>
          <button
            type="button"
            onClick={() => router.push('/profile')}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-black shrink-0"
          >
            Add Phone in Profile
          </button>
        </div>
      )}

      {!isEdit && (
        <div className="mb-5 bg-orange-50/80 border border-orange-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-brand-orange">
              ⚡ Paste WhatsApp Caption to Auto-Fill (Free &amp; Instant)
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={smartCaption}
              onChange={(e) => setSmartCaption(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData('text') || '';
                if (pasted.trim().length >= 8) {
                  setTimeout(() => handleSmartCaptionAutoFill(pasted), 0);
                }
              }}
              placeholder="e.g. UK used iPhone 14 Pro Max 256GB clean 950k Wuse 2 negotiable"
              className="flex-1 px-3.5 py-2.5 bg-white border border-orange-200 rounded-xl text-xs font-medium outline-none focus:border-brand-orange"
            />
            <button
              type="button"
              onClick={() => handleSmartCaptionAutoFill()}
              className="px-4 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black shrink-0 transition"
            >
              Auto-Fill Form
            </button>
          </div>
          {smartParsedNote && (
            <p className="text-[11px] font-bold text-emerald-700">{smartParsedNote}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Title, Category, Location & Status */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6 shadow-sm">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. iPhone 15 Pro Max 256GB Natural Titanium"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:border-brand-orange outline-none transition"
            />
          </div>

          {isAdminUser && (
            <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-black text-brand-orange uppercase">
                  Admin Custom SEO URL Slug (Optional)
                </label>
                <span className="text-[10px] font-bold text-gray-500">
                  Leave blank to auto-generate from title
                </span>
              </div>
              <input
                type="text"
                value={customSlug}
                onChange={(e) => setCustomSlug(slugifyAdTitle(e.target.value))}
                placeholder="e.g. 2025-honda-hr-v-abuja"
                className="w-full px-3.5 py-2 bg-white border border-orange-200 rounded-lg text-xs font-mono text-gray-800 focus:border-brand-orange outline-none transition"
              />
              <p className="text-[11px] text-gray-600 truncate">
                Live URL preview:{' '}
                <span className="font-mono font-bold text-gray-900">
                  https://www.ji.africa/ad/
                  {customSlug || slugifyAdTitle(title) || 'your-item-name'}
                </span>
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Custom 4-Level Category Trigger (Main + Optional Secondary Category) */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Main Category *
              </label>
              <div
                onClick={() => {
                  setCategoryPickerTarget('primary');
                  setPickerMainCat(null);
                  setPickerPath([]);
                  setShowCategoryModal(true);
                }}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white cursor-pointer flex justify-between items-center hover:border-brand-orange transition"
              >
                <span
                  className={
                    categoryId ? 'text-gray-900 font-semibold truncate' : 'text-gray-400'
                  }
                >
                  {displayCategory}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
              </div>

              {/* Optional 2nd Category / Subcategory */}
              {secondaryCategoryId ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-orange-50/70 border border-orange-200 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryPickerTarget('secondary');
                      setPickerMainCat(null);
                      setPickerPath([]);
                      setShowCategoryModal(true);
                    }}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-extrabold uppercase text-brand-orange block leading-none mb-0.5">
                      2nd Category (Optional)
                    </span>
                    <span className="font-bold text-gray-800 truncate block">
                      {displaySecondaryCategory || 'Selected'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSecondaryCategoryId('');
                      setSecondarySubcategory('');
                      setSecondarySubSubcategory('');
                      setDisplaySecondaryCategory('');
                    }}
                    aria-label="Remove secondary category"
                    className="p-1 rounded-md text-gray-400 hover:text-red-600 hover:bg-white transition cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryPickerTarget('secondary');
                    setPickerMainCat(null);
                    setPickerPath([]);
                    setShowCategoryModal(true);
                  }}
                  className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  + Add 2nd Category / Subcategory (Optional)
                </button>
              )}
            </div>

            {/* Primary Item Location Trigger (37 States & 774 LGAs) */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-[11px] font-bold text-gray-500 uppercase">
                  Primary Item Location *
                </label>
                {sellerShopDefaultLoc &&
                  (regionId !== sellerShopDefaultLoc.region_id ||
                    subRegionId !== sellerShopDefaultLoc.sub_region_id) && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegionId(sellerShopDefaultLoc.region_id);
                        setSubRegionId(sellerShopDefaultLoc.sub_region_id);
                        setDisplayLocation(sellerShopDefaultLoc.label);
                      }}
                      className="text-[10.5px] font-bold text-brand-orange hover:underline cursor-pointer"
                    >
                      Use Shop Location
                    </button>
                  )}
              </div>
              <div
                onClick={() => {
                  setLocationPickerTarget('primary');
                  setActiveRegionForLga(null);
                  setLocationSearch('');
                  setShowLocationModal(true);
                }}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white cursor-pointer flex justify-between items-center hover:border-brand-orange transition"
              >
                <span
                  className={
                    regionId ? 'text-gray-900 font-semibold truncate' : 'text-gray-400'
                  }
                >
                  {displayLocation}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
              </div>
            </div>
          </div>

          {/* Optional Extra Locations / Other Shop Branches (Up to 3) */}
          <div className="rounded-xl border border-gray-200/90 bg-gray-50/70 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-gray-700 uppercase flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  Other Locations / Shop Branches (Optional)
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Add up to 3 extra locations if this item is also available at your other branches so buyers there can find it.
                </p>
              </div>
              <span className="text-[10.5px] font-black text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-full shrink-0">
                {extraLocations.length} / 3
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {extraLocations.map((loc, idx) => (
                <span
                  key={`${loc.region_id}-${loc.sub_region_id}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-orange-200 text-xs font-bold text-gray-800 shadow-2xs"
                >
                  <MapPin className="w-3 h-3 text-brand-orange shrink-0" />
                  <span>{loc.label}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExtraLocation(idx)}
                    aria-label={`Remove ${loc.label}`}
                    className="ml-0.5 text-gray-400 hover:text-red-600 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}

              {extraLocations.length < 3 && (
                <button
                  type="button"
                  onClick={() => {
                    setLocationPickerTarget('extra');
                    setActiveRegionForLga(null);
                    setLocationSearch('');
                    setShowLocationModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-brand-orange/70 bg-orange-50/70 hover:bg-orange-100 text-brand-orange text-xs font-bold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Branch / Location
                </button>
              )}
            </div>
          </div>

          {/* Convenient Nationwide Delivery Checkbox & Local Fulfillment Options */}
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={nationwideDelivery}
                onChange={(e) => setNationwideDelivery(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-brand-orange cursor-pointer shrink-0"
              />
              <div className="min-w-0">
                <span className="text-xs sm:text-sm font-black text-gray-900 inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                  Nationwide Delivery Available
                </span>
                <p className="text-[11px] text-gray-600 mt-0.5">
                  Tick this if you can ship or waybill this item to buyers in other states across Nigeria.
                </p>
              </div>
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-100">
              <span className="text-[10.5px] font-bold text-gray-500 uppercase">
                Local Option (Optional):
              </span>
              {(['Pickup Available', 'Pay on Delivery (Local)'] as const).map((opt) => {
                const active = localDeliveryMode === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setLocalDeliveryMode(active ? '' : opt)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-brand-orange'
                    }`}
                  >
                    {active ? `✓ ${opt}` : opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`grid grid-cols-1 ${isEdit ? 'sm:grid-cols-2' : ''} gap-4`}>
            {isEdit && (
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                  Ad Status (Visibility)
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition"
                >
                  <option value="Available">Available (Visible to public)</option>
                  <option value="Out of Stock">Out of Stock / Unavailable (Hidden)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                No. of Items in Stock (Optional)
              </label>
              <input
                type="number"
                min={0}
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="Leave blank if unlimited / always available"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:border-brand-orange outline-none transition"
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Optional: If set, ad auto-hides when all units are paid for until you restock.
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Photos & External Link */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-1">Add at least 1 photo</h3>
          <p className="text-[11px] text-brand-orange mb-4">
            First picture is the title picture. Max 5 photos.
          </p>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {existingImages.map((imgUrl, idx) => (
              <div
                key={`existing-${idx}`}
                className={`w-24 h-24 border-2 ${
                  idx === 0 ? 'border-brand-orange' : 'border-gray-200'
                } rounded-xl overflow-hidden relative shrink-0 transition`}
              >
                <img src={imgUrl} alt="Existing" className="w-full h-full object-cover" />
                {idx === 0 ? (
                  <span className="absolute top-1 left-1 bg-brand-orange text-white text-[8px] font-black px-1.5 py-0.5 rounded shadow">
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPrimaryExistingImage(idx)}
                    className="absolute bottom-1 left-1 bg-gray-900/80 hover:bg-brand-orange text-white text-[9px] px-1.5 py-0.5 rounded font-bold shadow cursor-pointer"
                  >
                    Set Cover
                  </button>
                )}
                {existingImages.length + selectedFiles.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => removeExistingImage(idx)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600/90 hover:bg-red-700 text-white flex items-center justify-center shadow cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}

            {existingImages.length + selectedFiles.length < 5 && (
              <label className="w-24 h-24 bg-orange-50 border border-orange-200 text-brand-orange rounded-xl flex items-center justify-center cursor-pointer hover:bg-orange-100 transition shrink-0">
                <Plus className="w-8 h-8" />
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
            )}

            {selectedFiles.map((file, index) => {
              const previewUrl = selectedFilePreviews[index] || '';
              const isCover = index === 0 && existingImages.length === 0;
              return (
                <div
                  key={`${file.name}-${file.size}-${index}`}
                  className={`w-24 h-24 border-2 ${
                    isCover ? 'border-brand-orange' : 'border-gray-200'
                  } rounded-xl overflow-hidden relative shrink-0 transition`}
                >
                  {previewUrl && (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                  )}
                  {isCover ? (
                    <span className="absolute top-1 left-1 bg-brand-orange text-white text-[8px] font-black px-1.5 py-0.5 rounded shadow">
                      Cover
                    </span>
                  ) : (
                    index !== 0 && (
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(index)}
                        className="absolute bottom-1 left-1 bg-gray-900/80 hover:bg-brand-orange text-white text-[9px] px-1.5 py-0.5 rounded font-bold shadow cursor-pointer"
                      >
                        Set Cover
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    aria-label="Delete photo"
                    onClick={() => removePreviewImage(index)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600/90 hover:bg-red-700 text-white flex items-center justify-center shadow cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100">
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              External Video/Product Link (Optional)
            </label>
            <input
              type="text"
              value={externalLink}
              onChange={(e) => setExternalLink(e.target.value)}
              placeholder="Link to Instagram, YouTube, etc..."
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange transition"
            />
          </div>
        </div>

        {/* Card 3: Industry-Specific Specifications (Type, Brand, Model, Condition) + Price */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="font-bold text-gray-900 text-sm">
              Item Specifications{' '}
              {selectedCategoryObj && (
                <span className="text-xs font-semibold text-brand-orange">
                  ({selectedCategoryObj.name})
                </span>
              )}
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Help buyers find your listing faster with exact Type, Brand, Model &amp; Condition.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Industry Type */}
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Type
              </label>
              <input
                list="ji-type-options"
                value={itemType}
                onChange={(e) => setItemType(e.target.value)}
                placeholder="Select or type item type..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition"
              />
              <datalist id="ji-type-options">
                {specConfig.types.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            {/* Industry Brand */}
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Brand
              </label>
              <input
                list="ji-brand-options"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Select or type brand (e.g. Apple, Toyota, HP)..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition"
              />
              <datalist id="ji-brand-options">
                {specConfig.brands.map((b) => (
                  <option key={b.name} value={b.name} />
                ))}
              </datalist>
            </div>

            {/* Industry Model */}
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Model
              </label>
              <input
                list="ji-model-options"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Select or type model (e.g. iPhone 15, Camry)..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition"
              />
              <datalist id="ji-model-options">
                {availableModelsForBrand.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>

            {/* Condition */}
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Condition *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange transition"
              >
                {specConfig.conditions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Description *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe item features, storage/engine specs, accessories included..."
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange transition"
            ></textarea>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-2">
              Price (₦) *
            </label>
            {(() => {
              const minInfo = getMinimumAdPrice({
                categoryName: selectedCategoryObj?.name || displayCategory,
                subcategory,
                subSubcategory,
                title,
              });
              return (
                <>
                  <input
                    type="number"
                    required
                    min={minInfo.minPrice}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={`Min ₦${minInfo.minPrice.toLocaleString('en-NG')} (e.g. 150000)`}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg text-lg font-black outline-none focus:border-brand-orange mb-1.5 text-brand-orange bg-white"
                  />
                  <p className="text-[11px] text-gray-500 mb-3">
                    Minimum realistic price for <strong className="text-gray-700">{minInfo.reasonLabel}</strong>: ₦{minInfo.minPrice.toLocaleString('en-NG')}. For bulk/wholesale items, enter the pack or minimum-order price.
                  </p>
                </>
              );
            })()}
            <p className="text-xs font-bold text-gray-700 mb-2">Are you open to negotiation?</p>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer text-gray-700">
                <input
                  type="radio"
                  name="post-negotiable"
                  value="true"
                  checked={isNegotiable === 'true'}
                  onChange={(e) => setIsNegotiable(e.target.value)}
                  className="w-4 h-4 accent-brand-orange"
                />{' '}
                Yes
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer text-gray-700">
                <input
                  type="radio"
                  name="post-negotiable"
                  value="false"
                  checked={isNegotiable === 'false'}
                  onChange={(e) => setIsNegotiable(e.target.value)}
                  className="w-4 h-4 accent-brand-orange"
                />{' '}
                No
              </label>
            </div>
          </div>
        </div>

        {/* Card 3B: JI Trust Escrow Protection Opt-In */}
        <div className="bg-white rounded-xl border border-emerald-200 p-6 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-block text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 mb-1">
                Recommended • Escrow Protection
              </span>
              <h3 className="font-bold text-gray-900 text-base">Enable JI Trust Escrow Protection</h3>
              <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                Buyers pay into <strong>ji.africa</strong> escrow before you ship or deliver. Funds are released to your bank account once the buyer confirms receipt—or automatically after <strong>72 hours</strong> without dispute (3% JI Trust service fee applies only on completed escrow sales).{' '}
                <button
                  type="button"
                  onClick={() => setShowJiTrustTerms(true)}
                  className="font-black text-emerald-700 underline hover:text-emerald-900"
                >
                  Read JI Trust Terms &amp; Conditions
                </button>
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
              <input
                type="checkbox"
                checked={jiTrustEnabled}
                onChange={(e) => setJiTrustEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
          {jiTrustEnabled && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-[11px] text-emerald-900 font-medium">
              ✓ Your listing will display the <strong>JI Trust Protected</strong> badge. Make sure your payout bank details are saved in your Profile.
            </div>
          )}
        </div>

        {/* Clean Free Posting Notice (App Store & Play Store Compliant — Zero Paid Boosts) */}
        <div className="bg-orange-50/70 rounded-xl border border-orange-200/80 px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-xs text-gray-900">
              100% Free Listing — No Posting or Boost Fees
            </p>
            <p className="text-[11px] text-gray-600 mt-0.5">
              Once published, you can request a free Homepage Featured Collaboration anytime from your Seller Dashboard.
            </p>
          </div>
          <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-brand-orange text-white shrink-0">
            Free
          </span>
        </div>

        {!isEdit && !isAdminUser && (
          <TurnstileWidget
            action="create_ad"
            onToken={setTurnstileToken}
            resetKey={turnstileResetKey}
          />
        )}

        <button
          type="submit"
          disabled={loading || (!isEdit && Boolean(postingQuota && !postingQuota.unlimited && postingQuota.remainingToday === 0))}
          className="w-full py-4 bg-brand-orange hover:bg-orange-700 text-white font-black rounded-xl text-base shadow-lg shadow-orange-500/20 transition flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : !isEdit && postingQuota && !postingQuota.unlimited && postingQuota.remainingToday === 0 ? (
            'Daily Limit Reached (5/5 Today)'
          ) : isEdit ? (
            'Save Changes'
          ) : (
            'Publish Listing'
          )}
        </button>
      </form>

      {/* --- CUSTOM 4-LEVEL CATEGORY PICKER MODAL --- */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]">
            <div className="bg-gray-50 px-4 py-4 border-b border-gray-200 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-gray-900 truncate pr-2">
                {pickerPath.length > 0
                  ? pickerPath[pickerPath.length - 1].name
                  : pickerMainCat
                  ? pickerMainCat.name
                  : categoryPickerTarget === 'secondary'
                  ? 'Select 2nd Category (Optional)'
                  : `Select Main Category (${categories.length} Categories)`}
              </h3>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-2 space-y-1">
              {!pickerMainCat ? (
                categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectMainCategory(c)}
                    className="w-full flex items-center justify-between p-4 bg-white hover:bg-orange-50 border border-transparent hover:border-orange-100 rounded-xl transition text-left"
                  >
                    <span className="flex items-center gap-3 font-bold text-sm text-gray-800">
                      <CategoryIcon
                        iconName={c.icon}
                        categoryName={c.name}
                        className="w-5 h-5 text-brand-orange shrink-0"
                      />
                      <span>{c.name}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </button>
                ))
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (pickerPath.length > 0) {
                        setPickerPath((prev) => prev.slice(0, -1));
                      } else {
                        setPickerMainCat(null);
                      }
                    }}
                    className="w-full flex items-center gap-2 p-3 text-xs font-bold text-brand-orange bg-orange-50 rounded-lg mb-2 transition hover:bg-orange-100"
                  >
                    <ArrowLeft className="w-4 h-4" />{' '}
                    {pickerPath.length > 1
                      ? `Back to ${pickerPath[pickerPath.length - 2].name}`
                      : pickerPath.length === 1
                      ? `Back to ${pickerMainCat.name}`
                      : 'Back to Categories'}
                  </button>

                  <button
                    type="button"
                    onClick={() => applyCategorySelection(pickerMainCat, pickerPath)}
                    className="w-full text-left p-4 bg-white hover:bg-gray-50 border-b border-gray-100 text-sm font-bold text-brand-orange transition"
                  >
                    All{' '}
                    {pickerPath.length > 0
                      ? pickerPath[pickerPath.length - 1].name
                      : pickerMainCat.name}
                  </button>

                  {currentPickerNodes.map((node, idx) => {
                    const hasDeeper = node.children && node.children.length > 0;
                    return (
                      <button
                        key={`${node.name}-${idx}`}
                        type="button"
                        onClick={() => handleSelectTreeNode(node)}
                        className="w-full flex items-center justify-between text-left p-4 bg-white hover:bg-gray-50 border-b border-gray-100 text-sm font-semibold text-gray-700 transition"
                      >
                        <span>{node.name}</span>
                        {hasDeeper && <ChevronRight className="w-4 h-4 text-gray-300" />}
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- MASSIVE GRID LOCATION MODAL (37 STATES & 774 LGAs) --- */}
      {showLocationModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full p-0 shadow-2xl relative flex flex-col max-h-[85vh] text-gray-900">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between gap-3 sticky top-0 bg-white rounded-t-2xl z-10">
              <div className="font-bold text-gray-900 flex items-center gap-2 px-2">
                <MapPin className="w-5 h-5 text-brand-orange shrink-0" />
                <span>
                  {activeRegionForLga
                    ? `${activeRegionForLga.name} LGAs`
                    : locationPickerTarget === 'extra'
                    ? `Add Branch / Extra Location (${extraLocations.length}/3)`
                    : 'Select Primary Ad Location (37 States • 774 LGAs)'}
                </span>
              </div>
              <div className="relative w-64 sm:w-72">
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder={
                    activeRegionForLga ? 'Filter LGAs...' : 'Find state (e.g. Kaduna, Lagos)...'
                  }
                  className="w-full pl-9 pr-3 py-2 bg-gray-100 rounded-lg text-sm outline-none"
                />
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              </div>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                className="text-gray-400 hover:text-gray-600 p-2"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto bg-gray-50 rounded-b-2xl">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {!activeRegionForLga ? (
                  filteredRegions.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center bg-white border border-gray-200 hover:border-brand-orange rounded-xl overflow-hidden transition group"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectState(r)}
                        className="flex-1 text-left px-4 py-3 text-sm font-semibold text-gray-700 group-hover:text-brand-orange truncate"
                      >
                        {r.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadLgas(r)}
                        className="px-3 py-3 text-gray-400 hover:text-brand-orange hover:bg-gray-50 border-l border-gray-100 transition"
                        title="View LGAs"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="col-span-full flex items-center justify-between mb-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRegionForLga(null);
                          setLocationSearch('');
                        }}
                        className="text-xs font-bold text-brand-orange flex items-center gap-1 hover:underline"
                      >
                        <ArrowLeft className="w-4 h-4" /> Back to all states
                      </button>
                      <span className="text-xs font-bold text-gray-500 uppercase">
                        {activeRegionForLga.name} ({filteredSubRegions.length} LGAs)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectState(activeRegionForLga)}
                      className="col-span-full text-left px-4 py-3 text-sm font-bold text-gray-900 bg-orange-50 border border-orange-200 rounded-xl mb-2 flex items-center justify-between"
                    >
                      <span>All {activeRegionForLga.name}</span>
                      <Check className="w-4 h-4 text-brand-orange" />
                    </button>

                    {loadingLgas ? (
                      <div className="col-span-full py-8 text-center text-gray-400 font-medium">
                        Loading LGAs for {activeRegionForLga.name}...
                      </div>
                    ) : (
                      filteredSubRegions.map((sr) => (
                        <button
                          key={sr.id}
                          type="button"
                          onClick={() => handleSelectLga(sr, activeRegionForLga)}
                          className="text-left px-4 py-3 text-sm font-semibold text-gray-700 bg-white border border-gray-200 hover:border-brand-orange hover:text-brand-orange rounded-xl transition flex justify-between items-center"
                        >
                          <span className="truncate">{sr.name}</span>
                          <MapPin className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                        </button>
                      ))
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    
      {showJiTrustTerms && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl border border-emerald-200 text-gray-900">
            <div className="p-4 bg-emerald-900 text-white flex items-center justify-between">
              <h3 className="font-black text-sm">JI Trust Escrow Terms &amp; Conditions</h3>
              <button
                type="button"
                onClick={() => setShowJiTrustTerms(false)}
                className="text-emerald-200 hover:text-white text-xs font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-gray-700 leading-relaxed max-h-[70vh] overflow-y-auto">
              <p><strong>1. Escrow Protection:</strong> When JI Trust is enabled on an advert, buyer payments are held securely by <strong>ji.africa</strong> until delivery and inspection are completed.</p>
              <p><strong>2. Dispatch &amp; 72-Hour Inspection Window:</strong> Sellers must dispatch items promptly and mark the order dispatched in Seller Dashboard. Buyers have 72 hours after dispatch to confirm receipt or raise a documented dispute.</p>
              <p><strong>3. 3% JI Trust Service Fee:</strong> A 3% escrow facilitation fee is deducted automatically upon successful settlement. There are zero listing fees.</p>
              <p><strong>4. Bank Payouts:</strong> Released payouts are transferred directly to the verified Nigerian bank account configured in your Profile.</p>
              <p><strong>5. Dispute Mediation:</strong> If a buyer raises a valid dispute within 72 hours (item not delivered or materially misrepresented), payout is frozen while ji.africa mediates.</p>
            </div>
            <div className="p-4 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setJiTrustEnabled(true);
                  setShowJiTrustTerms(false);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black"
              >
                Agree &amp; Enable JI Trust
              </button>
              <button
                type="button"
                onClick={() => setShowJiTrustTerms(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PostAdPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
</div>
      }
    >
      <SellFormContent />
    </Suspense>
  );
}
