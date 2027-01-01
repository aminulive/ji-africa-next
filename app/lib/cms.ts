export interface CmsShortcutCard {
  id: string;
  enabled: boolean;
  title: string;
  subtitle: string;
  url: string;
  icon: "plus" | "megaphone" | "sparkles" | "shield" | "star" | "tag";
  action: "link" | "trust_modal" | "safety_modal";
}

export interface CmsStepItem {
  title: string;
  body: string;
}

export interface CmsFooterCustomPage {
  slug: string;
  title: string;
  footer_column: "about" | "support" | "tools" | "hot_links" | "none";
}

export interface SiteCmsConfig {
  announcement: {
    enabled: boolean;
    text: string;
    ctaLabel: string;
    ctaUrl: string;
    theme: "orange" | "emerald" | "dark";
    startsAt?: string;
    expiresAt: string;
  };
  hero: {
    enabled: boolean;
    trustBadge: string;
    secondaryBadge: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaUrl: string;
    secondaryCtaLabel: string;
    theme: "sunset" | "emerald" | "midnight" | "royal";
    backgroundImageUrl: string;
  };
  shortcuts: CmsShortcutCard[];
  modals: {
    trustTitle: string;
    trustSubtitle: string;
    trustSteps: CmsStepItem[];
    safetyTitle: string;
    safetyTips: CmsStepItem[];
  };
  homepageSections: {
    showNearbyDeals: boolean;
    showFeaturedAds: boolean;
    showPopularCategories: boolean;
    showRecommended: boolean;
    showRecentlyViewed: boolean;
    showLatestGuides: boolean;
    showBuyerRequestCta: boolean;
    featuredAdsHeading: string;
    featuredAdsSubtitle: string;
    popularCategoriesHeading: string;
    popularCategoriesSubtitle: string;
    buyerRequestBadge: string;
    buyerRequestHeading: string;
    buyerRequestBody: string;
    buyerRequestCtaLabel: string;
  };
  footer: {
    tagline: string;
    newsletterTitle: string;
    newsletterSubtitle: string;
    copyrightText: string;
    bottomTagline: string;
    showSkyline: boolean;
    showFlags: boolean;
    socialLinks: {
      instagram: string;
      facebook: string;
      twitter: string;
      tiktok: string;
      youtube: string;
      whatsapp: string;
    };
  };
  contact: {
    headquarters: string;
    supportEmail: string;
    supportPhone: string;
    whatsappUrl: string;
    operatingHours: string;
    topics: string[];
  };
  global: {
    metaTitle: string;
    metaDescription: string;
    ogImageUrl: string;
    maintenanceBannerEnabled: boolean;
    maintenanceBannerText: string;
  };
  customFooterPages: CmsFooterCustomPage[];
  updatedAt: string | null;
  version: string;
}

export interface CmsPageRecord {
  id?: number;
  slug: string;
  title: string;
  badge?: string | null;
  subtitle?: string | null;
  content: string;
  seo_title?: string | null;
  seo_description?: string | null;
  status: "published" | "draft";
  is_system: boolean;
  footer_column: "none" | "about" | "support" | "tools" | "hot_links";
  updated_at?: string | null;
}

export const DEFAULT_SITE_CMS: SiteCmsConfig = {
  announcement: {
    enabled: false,
    text: "Pay safely with JI Trust Escrow — 72-hour inspection guarantee on verified sellers.",
    ctaLabel: "Learn More",
    ctaUrl: "/about",
    theme: "dark",
    startsAt: "",
    expiresAt: "",
  },
  hero: {
    enabled: true,
    trustBadge: "JI Trust Escrow Protected",
    secondaryBadge: "72h Inspection Guarantee",
    headline: "The Market Awaits; Post Your Product Here.",
    subheadline:
      "Pay safely with JI Trust — funds stay in escrow until you receive and inspect your item.",
    primaryCtaLabel: "Post",
    primaryCtaUrl: "/sell",
    secondaryCtaLabel: "Safety Tips",
    theme: "sunset",
    backgroundImageUrl: "",
  },
  shortcuts: [
    {
      id: "sell",
      enabled: true,
      title: "Post Item Now",
      subtitle: "Reach buyers fast",
      url: "/sell",
      icon: "plus",
      action: "link",
    },
    {
      id: "flyer",
      enabled: true,
      title: "Create Flyer",
      subtitle: "And Post on WhatsApp",
      url: "/flyer",
      icon: "sparkles",
      action: "link",
    },
    {
      id: "request",
      enabled: true,
      title: "Request Item",
      subtitle: "Get seller quotes",
      url: "/request",
      icon: "megaphone",
      action: "link",
    },
    {
      id: "trust",
      enabled: true,
      title: "JI Trust Escrow",
      subtitle: "How protection works",
      url: "/about",
      icon: "shield",
      action: "trust_modal",
    },
  ],
  modals: {
    trustTitle: "What is JI Trust Escrow?",
    trustSubtitle: "100% Payment Protection for Nigerian Buyers & Sellers",
    trustSteps: [
      {
        title: "1. Funds Held Safely:",
        body: "When you click Buy Safely with JI Trust, ji.africa holds your payment in escrow—the seller does not receive cash before shipping.",
      },
      {
        title: "2. 72-Hour Inspection Window:",
        body: "Once the seller marks your order dispatched, you have 72 hours to inspect the item and confirm receipt—or freeze payout by raising a dispute.",
      },
      {
        title: "3. Guaranteed Seller Settlement:",
        body: "Once confirmed, ji.africa releases funds directly to the seller's bank account (minus a 3% JI Trust service fee).",
      },
    ],
    safetyTitle: "Safety Tips for Buyers",
    safetyTips: [
      {
        title: "Use JI Trust Escrow:",
        body: "Look for the green JI Trust badge so your money is held safely until delivery.",
      },
      {
        title: "Meet in a public place:",
        body: "Never meet in private or secluded areas. Busy shopping plazas or police station surrounds are recommended.",
      },
      {
        title: "Inspect before paying:",
        body: "Check items thoroughly to ensure condition matches descriptions before releasing funds.",
      },
    ],
  },
  homepageSections: {
    showNearbyDeals: true,
    showFeaturedAds: true,
    showPopularCategories: true,
    showRecommended: true,
    showRecentlyViewed: true,
    showLatestGuides: true,
    showBuyerRequestCta: true,
    featuredAdsHeading: "Featured Ads",
    featuredAdsSubtitle: "Ji.Africa Featured Ads",
    popularCategoriesHeading: "Browse Popular Categories",
    popularCategoriesSubtitle: "Ranked by live marketplace demand • Scroll to explore",
    buyerRequestBadge: "Verified Merchant Sourcing",
    buyerRequestHeading: "Didn't find what you're looking for?",
    buyerRequestBody:
      "Submit a specific Buyer Request for All of Nigeria, your State, or your exact LGA — verified merchants with stock will reach out to you directly.",
    buyerRequestCtaLabel: "Submit a Buyer Request",
  },
  footer: {
    tagline:
      "Nigeria's simplest, fastest classifieds & escrow marketplace. Buy and sell verified items directly via WhatsApp or JI Trust protection.",
    newsletterTitle: "Get Weekly Hot Deals & Price Drops",
    newsletterSubtitle:
      "Join verified Nigerian buyers & sellers receiving Friday deal alerts.",
    copyrightText: "© 2027 JI AFRICA LIMITED. Built for Nigeria & Africa. 🇳🇬",
    bottomTagline: "Lightweight • Ultra-Fast • WhatsApp Direct • JI Trust Escrow",
    showSkyline: true,
    showFlags: true,
    socialLinks: {
      instagram: "",
      facebook: "",
      twitter: "",
      tiktok: "",
      youtube: "",
      whatsapp: "",
    },
  },
  contact: {
    headquarters: "JI AFRICA LIMITED • Abuja (FCT), Nigeria",
    supportEmail: "support@ji.africa",
    supportPhone: "",
    whatsappUrl: "",
    operatingHours: "Mon – Sat: 8:00 AM – 6:00 PM WAT",
    topics: [
      "General Support",
      "Seller KYC Verification",
      "Featured Collaborations",
      "JI Trust Escrow Support",
      "Safety & Fraud Report",
    ],
  },
  global: {
    metaTitle: "ji.africa - Nigeria's Fast Classifieds Marketplace",
    metaDescription: "Buy & Sell Clean Used Items Anywhere in Nigeria",
    ogImageUrl: "",
    maintenanceBannerEnabled: false,
    maintenanceBannerText:
      "Scheduled platform maintenance is in progress. Browsing remains available.",
  },
  customFooterPages: [],
  updatedAt: null,
  version: "0",
};

export function normalizeCmsHref(raw: string | null | undefined, fallback = ""): string {
  const clean = String(raw || "").trim();
  if (!clean) return fallback;
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(clean)) return clean;
  if (/^www\./i.test(clean)) return `https://${clean}`;
  const stripped = clean.replace(/^\.\/+/, "").replace(/^\/+/, "");
  return stripped ? `/${stripped}` : fallback || "/";
}

export function normalizeSiteCms(raw: unknown): SiteCmsConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_SITE_CMS;
  const src = raw as Partial<SiteCmsConfig>;
  const ann = { ...DEFAULT_SITE_CMS.announcement, ...(src.announcement || {}) };
  const hero = { ...DEFAULT_SITE_CMS.hero, ...(src.hero || {}) };
  const rawShortcuts =
    Array.isArray(src.shortcuts) && src.shortcuts.length > 0
      ? src.shortcuts
      : DEFAULT_SITE_CMS.shortcuts;

  const normalizedShortcuts = rawShortcuts.map((card) => {
    const isLegacyFlyerCard =
      card.id === "flyer" &&
      (/^whatsapp flyer$/i.test(String(card.title || "").trim()) ||
        /^free status (card|studio)$/i.test(String(card.subtitle || "").trim()));
    return {
      ...card,
      title: isLegacyFlyerCard && /^whatsapp flyer$/i.test(String(card.title || "").trim())
        ? "Create Flyer"
        : card.title,
      subtitle: isLegacyFlyerCard && /^free status (card|studio)$/i.test(String(card.subtitle || "").trim())
        ? "And Post on WhatsApp"
        : card.subtitle,
      url: normalizeCmsHref(card.url, "/"),
    };
  });
  const isLegacyShortcutOrder =
    normalizedShortcuts.length === 4 &&
    normalizedShortcuts[0].id === "sell" &&
    normalizedShortcuts[1].id === "request" &&
    normalizedShortcuts[2].id === "flyer" &&
    normalizedShortcuts[3].id === "trust";
  const orderedShortcuts = isLegacyShortcutOrder
    ? [
        normalizedShortcuts[0],
        normalizedShortcuts[2],
        normalizedShortcuts[1],
        normalizedShortcuts[3],
      ]
    : normalizedShortcuts;

  const mergedSections = {
    ...DEFAULT_SITE_CMS.homepageSections,
    ...(src.homepageSections || {}),
  };
  if (
    !mergedSections.featuredAdsSubtitle ||
    /handpicked top listings/i.test(mergedSections.featuredAdsSubtitle) ||
    /^ji\.africa featured ads,\s*click to view all$/i.test(mergedSections.featuredAdsSubtitle.trim())
  ) {
    mergedSections.featuredAdsSubtitle = DEFAULT_SITE_CMS.homepageSections.featuredAdsSubtitle;
  }

  const rawTopics =
    Array.isArray(src.contact?.topics) && src.contact.topics.length > 0
      ? src.contact.topics
      : DEFAULT_SITE_CMS.contact.topics;
  const cleanedTopics = rawTopics.map((t) =>
    /vip\s*boost|billing/i.test(t) ? "Featured Collaborations" : t
  );

  return {
    announcement: {
      ...ann,
      ctaUrl: normalizeCmsHref(ann.ctaUrl, ""),
    },
    hero: {
      ...hero,
      primaryCtaUrl: normalizeCmsHref(hero.primaryCtaUrl, "/sell"),
    },
    shortcuts: orderedShortcuts,
    modals: {
      ...DEFAULT_SITE_CMS.modals,
      ...(src.modals || {}),
      trustSteps:
        Array.isArray(src.modals?.trustSteps) && src.modals.trustSteps.length > 0
          ? src.modals.trustSteps
          : DEFAULT_SITE_CMS.modals.trustSteps,
      safetyTips:
        Array.isArray(src.modals?.safetyTips) && src.modals.safetyTips.length > 0
          ? src.modals.safetyTips
          : DEFAULT_SITE_CMS.modals.safetyTips,
    },
    homepageSections: mergedSections,
    footer: {
      ...DEFAULT_SITE_CMS.footer,
      ...(src.footer || {}),
      socialLinks: {
        ...DEFAULT_SITE_CMS.footer.socialLinks,
        ...(src.footer?.socialLinks || {}),
      },
    },
    contact: {
      ...DEFAULT_SITE_CMS.contact,
      ...(src.contact || {}),
      topics: cleanedTopics,
    },
    global: { ...DEFAULT_SITE_CMS.global, ...(src.global || {}) },
    customFooterPages: Array.isArray(src.customFooterPages) ? src.customFooterPages : [],
    updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : null,
    version: typeof src.version === "string" ? src.version : "0",
  };
}

export function parseAnnouncementDateBound(
  raw: string | undefined | null,
  bound: "start" | "end"
): number | null {
  const clean = String(raw || "").trim();
  if (!clean) return null;
  const dateOnly = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    const dt =
      bound === "end"
        ? new Date(year, month, day, 23, 59, 59, 999)
        : new Date(year, month, day, 0, 0, 0, 0);
    const ts = dt.getTime();
    return Number.isFinite(ts) ? ts : null;
  }
  const ts = Date.parse(clean);
  return Number.isFinite(ts) ? ts : null;
}

export function getAnnouncementScheduleState(
  ann: SiteCmsConfig["announcement"] | null | undefined,
  nowMs: number | null
): {
  status: "disabled" | "missing_text" | "scheduled" | "expired" | "active";
  isVisible: boolean;
} {
  if (!ann || !ann.enabled) {
    return { status: "disabled", isVisible: false };
  }
  if (!String(ann.text || "").trim()) {
    return { status: "missing_text", isVisible: false };
  }
  if (nowMs !== null) {
    const startTs = parseAnnouncementDateBound(ann.startsAt, "start");
    if (startTs !== null && startTs > nowMs) {
      return { status: "scheduled", isVisible: false };
    }
    const endTs = parseAnnouncementDateBound(ann.expiresAt, "end");
    if (endTs !== null && endTs < nowMs) {
      return { status: "expired", isVisible: false };
    }
  }
  return { status: "active", isVisible: true };
}

export function sanitizeCmsHtmlClient(raw: string): string {
  let html = String(raw || "");
  html = html.replace(
    /<\s*(script|iframe|object|embed|form|style|meta|link|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ""
  );
  html = html.replace(
    /<\s*(script|iframe|object|embed|form|style|meta|link|base)\b[^>]*\/?>/gi,
    ""
  );
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(
    /\b(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi,
    '$1="#"'
  );
  return html;
}
