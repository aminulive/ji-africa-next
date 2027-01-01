"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutTemplate,
  FileText,
  Globe,
  Sliders,
  Save,
  Plus,
  Trash2,
  Loader2,
  ExternalLink,
  History,
  RotateCcw,
  Upload,
  AlertTriangle,
  Image as ImageIcon,
} from "lucide-react";
import RichBlogEditor from "../RichBlogEditor";
import { useSiteCms } from "../SiteCmsProvider";
import MediaLibraryModal from "./MediaLibraryModal";
import {
  CmsPageRecord,
  CmsShortcutCard,
  DEFAULT_SITE_CMS,
  SiteCmsConfig,
  getAnnouncementScheduleState,
  normalizeSiteCms,
} from "../../lib/cms";

interface RevisionRow {
  id: number;
  target_key: string;
  editor_name?: string | null;
  note?: string | null;
  created_at: string;
}

interface SiteCmsPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  notify: (msg: string) => void;
  canDelete: boolean;
  canMaintenance: boolean;
}

const SYSTEM_SLUGS = new Set(["about", "terms", "privacy", "contact"]);

export default function SiteCmsPanel({
  apiUrl,
  getAuthHeaders,
  notify,
  canDelete,
  canMaintenance,
}: SiteCmsPanelProps) {
  const { setCms } = useSiteCms();
  const [subTab, setSubTab] = useState<"home" | "pages" | "footer" | "global">("home");
  const [loading, setLoading] = useState(true);
  const [savingSite, setSavingSite] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<"hero_bg" | "og_image" | null>(null);

  const [siteForm, setSiteForm] = useState<SiteCmsConfig>(DEFAULT_SITE_CMS);
  const [pages, setPages] = useState<CmsPageRecord[]>([]);
  const [revisions, setRevisions] = useState<RevisionRow[]>([]);
  const [restoringRevId, setRestoringRevId] = useState<number | null>(null);

  // Page editor state
  const [selectedSlug, setSelectedSlug] = useState<string>("about");
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [pageForm, setPageForm] = useState<CmsPageRecord>({
    slug: "about",
    title: "",
    badge: "",
    subtitle: "",
    content: "",
    seo_title: "",
    seo_description: "",
    status: "published",
    is_system: true,
    footer_column: "about",
  });
  const [pageRevisions, setPageRevisions] = useState<RevisionRow[]>([]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/cms/admin/overview`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          siteConfig?: SiteCmsConfig;
          pages?: CmsPageRecord[];
          recentRevisions?: RevisionRow[];
        };
        if (data.siteConfig) {
          const norm = normalizeSiteCms(data.siteConfig);
          setSiteForm(norm);
        }
        const loadedPages = Array.isArray(data.pages) ? data.pages : [];
        setPages(loadedPages);
        setRevisions(
          Array.isArray(data.recentRevisions)
            ? data.recentRevisions.filter((r) => r.target_key === "site_config")
            : []
        );
        if (loadedPages.length > 0) {
          const match =
            loadedPages.find((p) => p.slug === selectedSlug) || loadedPages[0];
          if (match) {
            setSelectedSlug(match.slug);
            setPageForm(match);
          }
        }
      }
    } catch {}
    setLoading(false);
  }, [apiUrl, getAuthHeaders, selectedSlug]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setNowMs(Date.now());
      void loadOverview();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTargetRevisions = useCallback(
    async (targetKey: string) => {
      try {
        const res = await fetch(
          `${apiUrl}/cms/admin/revisions/${encodeURIComponent(targetKey)}`,
          { headers: getAuthHeaders() }
        );
        if (res.ok) {
          const rows = (await res.json()) as RevisionRow[];
          if (targetKey === "site_config") setRevisions(rows);
          else setPageRevisions(rows);
        }
      } catch {}
    },
    [apiUrl, getAuthHeaders]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (subTab === "pages" && !isCreatingPage && selectedSlug) {
        void fetchTargetRevisions(`page:${selectedSlug}`);
      } else if (subTab === "global") {
        void fetchTargetRevisions("site_config");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [subTab, isCreatingPage, selectedSlug, fetchTargetRevisions]);

  const handleSaveSiteConfig = async () => {
    setSavingSite(true);
    try {
      const res = await fetch(`${apiUrl}/cms/admin/site`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(siteForm),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
        siteConfig?: SiteCmsConfig;
      };
      if (res.ok) {
        if (data.siteConfig) {
          const norm = normalizeSiteCms(data.siteConfig);
          setSiteForm(norm);
          setCms(norm);
        }
        notify(data.message || "Site CMS saved & published!");
        void fetchTargetRevisions("site_config");
      } else {
        notify(data.error || "Could not save CMS settings.");
      }
    } catch {
      notify("Network error saving CMS settings.");
    } finally {
      setSavingSite(false);
    }
  };

  const handleImageUpload = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${apiUrl}/cms/admin/upload-image`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (res.ok && data.url) {
        onDone(data.url);
        notify("Image uploaded — click Save & Publish to apply.");
      } else {
        notify(data.error || "Image upload failed.");
      }
    } catch {
      notify("Network error uploading image.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSelectPage = (p: CmsPageRecord) => {
    setIsCreatingPage(false);
    setSelectedSlug(p.slug);
    setPageForm({ ...p });
  };

  const handleStartNewPage = () => {
    setIsCreatingPage(true);
    setPageRevisions([]);
    setPageForm({
      slug: "",
      title: "",
      badge: "Information Guide",
      subtitle: "",
      content: "<h2>Page Heading</h2><p>Write your page content here...</p>",
      seo_title: "",
      seo_description: "",
      status: "published",
      is_system: false,
      footer_column: "about",
    });
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageForm.title.trim()) {
      notify("Page title is required.");
      return;
    }
    setSavingPage(true);
    try {
      const url = isCreatingPage
        ? `${apiUrl}/cms/admin/pages`
        : `${apiUrl}/cms/admin/pages/${encodeURIComponent(pageForm.slug)}`;
      const method = isCreatingPage ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(pageForm),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
        page?: CmsPageRecord;
      };
      if (res.ok && data.page) {
        notify(data.message || "Page saved & published!");
        setIsCreatingPage(false);
        setSelectedSlug(data.page.slug);
        setPageForm(data.page);
        await loadOverview();
        void fetchTargetRevisions(`page:${data.page.slug}`);
      } else {
        notify(data.error || "Could not save page.");
      }
    } catch {
      notify("Network error saving page.");
    } finally {
      setSavingPage(false);
    }
  };

  const handleDeletePage = async (slug: string) => {
    if (!canDelete || SYSTEM_SLUGS.has(slug)) return;
    if (!confirm(`Permanently delete custom page "/p/${slug}"?`)) return;
    try {
      const res = await fetch(
        `${apiUrl}/cms/admin/pages/${encodeURIComponent(slug)}`,
        { method: "DELETE", headers: getAuthHeaders() }
      );
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (res.ok) {
        notify(data.message || "Custom page deleted.");
        setSelectedSlug("about");
        await loadOverview();
      } else {
        notify(data.error || "Failed to delete page.");
      }
    } catch {}
  };

  const handleRestoreRevision = async (revId: number) => {
    if (!confirm("Restore this previous revision? Current live content will be replaced.")) return;
    setRestoringRevId(revId);
    try {
      const res = await fetch(
        `${apiUrl}/cms/admin/revisions/${revId}/restore`,
        { method: "POST", headers: getAuthHeaders() }
      );
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
        siteConfig?: SiteCmsConfig;
        page?: CmsPageRecord;
      };
      if (res.ok) {
        notify(data.message || "Revision restored!");
        if (data.siteConfig) {
          const norm = normalizeSiteCms(data.siteConfig);
          setSiteForm(norm);
          setCms(norm);
        }
        if (data.page) {
          setPageForm(data.page);
          await loadOverview();
        }
      } else {
        notify(data.error || "Failed to restore revision.");
      }
    } catch {}
    setRestoringRevId(null);
  };

  const updateShortcut = (idx: number, patch: Partial<CmsShortcutCard>) => {
    setSiteForm((prev) => ({
      ...prev,
      shortcuts: prev.shortcuts.map((card, i) => (i === idx ? { ...card, ...patch } : card)),
    }));
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
      </div>
    );
  }

  const publicUrlForPage = (p: CmsPageRecord) =>
    SYSTEM_SLUGS.has(p.slug) ? `/${p.slug}` : `/p/${p.slug}`;

  const annSchedule = getAnnouncementScheduleState(siteForm.announcement, nowMs);

  return (
    <div className="space-y-5">
      {/* CMS Workspace Sub-Navigation */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-gray-900 text-base flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-brand-orange" />
            Full Site CMS Studio
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Edit homepage banners, sections, legal/about pages, custom `/p/[slug]` pages, footer links, and SEO live — zero code edits required.
          </p>
        </div>

        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1.5 pb-1 sm:pb-0 -mx-1 px-1">
          {(
            [
              { key: "home", label: "Hero & Homepage", icon: <LayoutTemplate className="w-3.5 h-3.5" /> },
              { key: "pages", label: `Site Pages (${pages.length})`, icon: <FileText className="w-3.5 h-3.5" /> },
              { key: "footer", label: "Footer, Contact & Modals", icon: <Sliders className="w-3.5 h-3.5" /> },
              { key: "global", label: "SEO & Maintenance", icon: <Globe className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key)}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap ${
                subTab === t.key
                  ? "bg-brand-orange text-white shadow-sm"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ======================================================= */}
      {/* SUB-TAB 1: HERO & HOMEPAGE BUILDER */}
      {/* ======================================================= */}
      {subTab === "home" && (
        <div className="space-y-5">
          {/* Announcement / Promo Bar */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-black text-gray-900 text-sm">Top Announcement / Promo Bar</h3>
                  {!siteForm.announcement.enabled && (
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200 text-[10px] font-black uppercase">
                      Disabled
                    </span>
                  )}
                  {annSchedule.status === "active" && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
                      Live
                    </span>
                  )}
                  {annSchedule.status === "expired" && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase">
                      Hidden · Expired
                    </span>
                  )}
                  {annSchedule.status === "scheduled" && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-black uppercase">
                      Scheduled
                    </span>
                  )}
                  {annSchedule.status === "missing_text" && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-black uppercase">
                      Message Needed
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Optional slim banner pinned above the navbar for promos, escrow alerts, or holiday campaigns.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteForm.announcement.enabled}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcement: { ...siteForm.announcement, enabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-brand-orange"
                />
                Enabled
              </label>
            </div>

            {annSchedule.status === "expired" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>Not displaying right now:</strong> Auto-Expire Date (
                    <span className="font-mono font-bold">{siteForm.announcement.expiresAt}</span>) has already passed. Clear or extend the date, then click Save.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSiteForm((prev) => ({
                      ...prev,
                      announcement: { ...prev.announcement, expiresAt: "" },
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
                >
                  Clear Expiry Date
                </button>
              </div>
            )}

            {annSchedule.status === "scheduled" && (
              <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs text-blue-900">
                <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Scheduled to appear starting{" "}
                  <strong className="font-mono">{siteForm.announcement.startsAt}</strong>. Clear Auto-Start Date to display it immediately.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Announcement Message
                </label>
                <input
                  type="text"
                  value={siteForm.announcement.text}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcement: { ...siteForm.announcement, text: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={siteForm.announcement.ctaLabel}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcement: { ...siteForm.announcement, ctaLabel: e.target.value },
                    })
                  }
                  placeholder="Learn More"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  CTA Link URL
                </label>
                <input
                  type="text"
                  value={siteForm.announcement.ctaUrl}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcement: { ...siteForm.announcement, ctaUrl: e.target.value },
                    })
                  }
                  placeholder="/about"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Color Theme
                </label>
                <select
                  value={siteForm.announcement.theme}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcement: {
                        ...siteForm.announcement,
                        theme: e.target.value as "orange" | "emerald" | "dark",
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                >
                  <option value="dark">Dark Charcoal</option>
                  <option value="orange">Brand Orange</option>
                  <option value="emerald">JI Trust Emerald</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Auto-Start Date (Optional)
                </label>
                <input
                  type="date"
                  value={siteForm.announcement.startsAt || ""}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      announcement: { ...siteForm.announcement, startsAt: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Auto-Expire Date (Optional — stays live until end of day)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={siteForm.announcement.expiresAt}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        announcement: { ...siteForm.announcement, expiresAt: e.target.value },
                      })
                    }
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                  {siteForm.announcement.expiresAt && (
                    <button
                      type="button"
                      onClick={() =>
                        setSiteForm({
                          ...siteForm,
                          announcement: { ...siteForm.announcement, expiresAt: "" },
                        })
                      }
                      className="px-2.5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                disabled={savingSite}
                onClick={() => void handleSaveSiteConfig()}
                className="px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {savingSite ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save &amp; Publish Promo Bar
              </button>
            </div>
          </div>

          {/* Hero Banner Editor */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-gray-900 text-sm">Homepage Hero Banner</h3>
                <p className="text-xs text-gray-500">
                  Control the headline, subtext, trust pills, CTA buttons, color theme, or custom banner image.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteForm.hero.enabled}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, enabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-brand-orange"
                />
                Show Hero
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Trust Badge Pill
                </label>
                <input
                  type="text"
                  value={siteForm.hero.trustBadge}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, hero: { ...siteForm.hero, trustBadge: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Secondary Badge Pill
                </label>
                <input
                  type="text"
                  value={siteForm.hero.secondaryBadge}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, secondaryBadge: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={siteForm.hero.headline}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, hero: { ...siteForm.hero, headline: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-bold outline-none focus:border-brand-orange"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Hero Subheadline
                </label>
                <textarea
                  rows={2}
                  value={siteForm.hero.subheadline}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, subheadline: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Primary Button Label
                </label>
                <input
                  type="text"
                  value={siteForm.hero.primaryCtaLabel}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, primaryCtaLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Primary Button URL
                </label>
                <input
                  type="text"
                  value={siteForm.hero.primaryCtaUrl}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, primaryCtaUrl: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Secondary Button (Opens Safety Tips)
                </label>
                <input
                  type="text"
                  value={siteForm.hero.secondaryCtaLabel}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: { ...siteForm.hero, secondaryCtaLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Gradient Theme
                </label>
                <select
                  value={siteForm.hero.theme}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      hero: {
                        ...siteForm.hero,
                        theme: e.target.value as "sunset" | "emerald" | "midnight" | "royal",
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                >
                  <option value="sunset">JI Sunset Orange (Default)</option>
                  <option value="emerald">JI Trust Emerald</option>
                  <option value="midnight">Midnight Slate</option>
                  <option value="royal">Royal Blue</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Optional Custom Background Photo URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={siteForm.hero.backgroundImageUrl}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        hero: { ...siteForm.hero, backgroundImageUrl: e.target.value },
                      })
                    }
                    placeholder="Leave blank to use gradient theme"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setMediaPickerTarget("hero_bg")}
                    className="px-3 py-2 bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Library
                  </button>
                  <label className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    {uploadingImg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleImageUpload(f, (url) =>
                            setSiteForm((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, backgroundImageUrl: url },
                            }))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Quick-Action Shortcut Cards */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
            <h3 className="font-black text-gray-900 text-sm">Quick-Action Shortcut Cards (Below Hero)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {siteForm.shortcuts.map((card, idx) => (
                <div key={card.id} className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-gray-600">
                      Card #{idx + 1}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={card.enabled}
                        onChange={(e) => updateShortcut(idx, { enabled: e.target.checked })}
                        className="accent-brand-orange"
                      />
                      Visible
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={card.title}
                      onChange={(e) => updateShortcut(idx, { title: e.target.value })}
                      placeholder="Title"
                      className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={card.subtitle}
                      onChange={(e) => updateShortcut(idx, { subtitle: e.target.value })}
                      placeholder="Subtitle"
                      className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={card.url}
                      onChange={(e) => updateShortcut(idx, { url: e.target.value })}
                      placeholder="/sell"
                      className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                    />
                    <select
                      value={card.action}
                      onChange={(e) =>
                        updateShortcut(idx, {
                          action: e.target.value as CmsShortcutCard["action"],
                        })
                      }
                      className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                    >
                      <option value="link">Open URL Link</option>
                      <option value="trust_modal">Open JI Trust Modal</option>
                      <option value="safety_modal">Open Safety Modal</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Homepage Section Visibility & Buyer Request CTA */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-black text-gray-900 text-sm">Homepage Sections &amp; Buyer Request CTA</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(
                [
                  ["showFeaturedAds", "Featured Ads Carousel"],
                  ["showNearbyDeals", "Deals Near You Strip"],
                  ["showRecommended", "Recommended for You"],
                  ["showRecentlyViewed", "Recently Viewed Strip"],
                  ["showLatestGuides", "Latest Buying Guides"],
                  ["showBuyerRequestCta", "Buyer Request CTA Box"],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(siteForm.homepageSections[field])}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        homepageSections: {
                          ...siteForm.homepageSections,
                          [field]: e.target.checked,
                        },
                      })
                    }
                    className="accent-brand-orange"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Featured Ads Heading
                </label>
                <input
                  type="text"
                  value={siteForm.homepageSections.featuredAdsHeading}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      homepageSections: {
                        ...siteForm.homepageSections,
                        featuredAdsHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Featured Ads Subtext
                </label>
                <input
                  type="text"
                  value={siteForm.homepageSections.featuredAdsSubtitle}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      homepageSections: {
                        ...siteForm.homepageSections,
                        featuredAdsSubtitle: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Buyer Request CTA Heading
                </label>
                <input
                  type="text"
                  value={siteForm.homepageSections.buyerRequestHeading}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      homepageSections: {
                        ...siteForm.homepageSections,
                        buyerRequestHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Buyer Request CTA Button Label
                </label>
                <input
                  type="text"
                  value={siteForm.homepageSections.buyerRequestCtaLabel}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      homepageSections: {
                        ...siteForm.homepageSections,
                        buyerRequestCtaLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Buyer Request CTA Body Copy
                </label>
                <textarea
                  rows={2}
                  value={siteForm.homepageSections.buyerRequestBody}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      homepageSections: {
                        ...siteForm.homepageSections,
                        buyerRequestBody: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* Buyer Safety Tips & JI Trust Explainer Modals */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div>
              <h3 className="font-black text-gray-900 text-sm">
                Buyer Safety Tips &amp; JI Trust Modal Copy
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Safety tips appear in the Homepage Hero &ldquo;Safety Tips&rdquo; modal and on every individual Ad Detail page.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Buyer Safety Tips (Hero Modal + Every Ad Page) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-black text-amber-700 uppercase">
                    Buyer Safety Tips ({siteForm.modals.safetyTips.length}/8)
                  </label>
                  <button
                    type="button"
                    disabled={siteForm.modals.safetyTips.length >= 8}
                    onClick={() =>
                      setSiteForm({
                        ...siteForm,
                        modals: {
                          ...siteForm.modals,
                          safetyTips: [
                            ...siteForm.modals.safetyTips,
                            { title: "", body: "" },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Tip
                  </button>
                </div>

                <input
                  type="text"
                  value={siteForm.modals.safetyTitle}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      modals: { ...siteForm.modals, safetyTitle: e.target.value },
                    })
                  }
                  placeholder="Section heading (e.g. Safety Tips for Buyers)"
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-bold"
                />

                {siteForm.modals.safetyTips.map((tip, idx) => (
                  <div key={idx} className="p-2.5 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={tip.title}
                        placeholder={`Tip #${idx + 1} heading (optional)`}
                        onChange={(e) => {
                          const next = siteForm.modals.safetyTips.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          );
                          setSiteForm({ ...siteForm, modals: { ...siteForm.modals, safetyTips: next } });
                        }}
                        className="flex-1 px-2.5 py-1 bg-white border border-gray-200 rounded text-xs font-bold"
                      />
                      <button
                        type="button"
                        disabled={siteForm.modals.safetyTips.length <= 1}
                        onClick={() => {
                          const next = siteForm.modals.safetyTips.filter((_, i) => i !== idx);
                          setSiteForm({ ...siteForm, modals: { ...siteForm.modals, safetyTips: next } });
                        }}
                        title="Remove safety tip"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={tip.body}
                      placeholder="Write a clear safety instruction for buyers..."
                      onChange={(e) => {
                        const next = siteForm.modals.safetyTips.map((item, i) =>
                          i === idx ? { ...item, body: e.target.value } : item
                        );
                        setSiteForm({ ...siteForm, modals: { ...siteForm.modals, safetyTips: next } });
                      }}
                      className="w-full px-2.5 py-1 bg-white border border-gray-200 rounded text-xs"
                    />
                  </div>
                ))}
              </div>

              {/* JI Trust Explainer Modal Steps */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-black text-emerald-700 uppercase">
                    JI Trust Modal Steps ({siteForm.modals.trustSteps.length}/6)
                  </label>
                  <button
                    type="button"
                    disabled={siteForm.modals.trustSteps.length >= 6}
                    onClick={() =>
                      setSiteForm({
                        ...siteForm,
                        modals: {
                          ...siteForm.modals,
                          trustSteps: [
                            ...siteForm.modals.trustSteps,
                            { title: "", body: "" },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Step
                  </button>
                </div>

                <input
                  type="text"
                  value={siteForm.modals.trustTitle}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, modals: { ...siteForm.modals, trustTitle: e.target.value } })
                  }
                  placeholder="JI Trust modal heading"
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-bold"
                />

                {siteForm.modals.trustSteps.map((st, idx) => (
                  <div key={idx} className="p-2.5 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={st.title}
                        placeholder={`Step #${idx + 1} heading`}
                        onChange={(e) => {
                          const next = siteForm.modals.trustSteps.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          );
                          setSiteForm({ ...siteForm, modals: { ...siteForm.modals, trustSteps: next } });
                        }}
                        className="flex-1 px-2.5 py-1 bg-white border border-gray-200 rounded text-xs font-bold"
                      />
                      <button
                        type="button"
                        disabled={siteForm.modals.trustSteps.length <= 1}
                        onClick={() => {
                          const next = siteForm.modals.trustSteps.filter((_, i) => i !== idx);
                          setSiteForm({ ...siteForm, modals: { ...siteForm.modals, trustSteps: next } });
                        }}
                        title="Remove step"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={st.body}
                      placeholder="Explain this step..."
                      onChange={(e) => {
                        const next = siteForm.modals.trustSteps.map((item, i) =>
                          i === idx ? { ...item, body: e.target.value } : item
                        );
                        setSiteForm({ ...siteForm, modals: { ...siteForm.modals, trustSteps: next } });
                      }}
                      className="w-full px-2.5 py-1 bg-white border border-gray-200 rounded text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingSite}
              onClick={() => void handleSaveSiteConfig()}
              className="px-6 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {savingSite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save &amp; Publish Homepage CMS
            </button>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* SUB-TAB 2: BUILT-IN & CUSTOM PAGES EDITOR */}
      {/* ======================================================= */}
      {subTab === "pages" && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Pages List */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3.5 space-y-2.5 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase text-gray-600">Pages</h3>
              <button
                type="button"
                onClick={handleStartNewPage}
                className="px-2.5 py-1 bg-brand-orange hover:bg-orange-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> New Page
              </button>
            </div>

            <div className="space-y-1">
              {pages.map((p) => {
                const active = !isCreatingPage && selectedSlug === p.slug;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => handleSelectPage(p)}
                    className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                      active
                        ? "bg-orange-50 border-brand-orange text-brand-orange"
                        : "bg-white border-gray-100 hover:bg-gray-50 text-gray-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black truncate">{p.title}</span>
                      <span
                        className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full shrink-0 ${
                          p.is_system
                            ? "bg-gray-900 text-white"
                            : p.status === "published"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.is_system ? "Core" : p.status}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 font-mono truncate mt-0.5">
                      {publicUrlForPage(p)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Page Editor Form */}
          <div className="lg:col-span-3 space-y-4">
            <form
              onSubmit={handleSavePage}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div>
                  <h3 className="font-black text-gray-900 text-sm">
                    {isCreatingPage ? "Create Custom CMS Page" : `Editing: ${publicUrlForPage(pageForm)}`}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Changes publish immediately across ji.africa and auto-save a rollback snapshot.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!isCreatingPage && (
                    <Link
                      href={publicUrlForPage(pageForm)}
                      target="_blank"
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View Live
                    </Link>
                  )}
                  {!isCreatingPage && !pageForm.is_system && canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDeletePage(pageForm.slug)}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Page Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={pageForm.title}
                    onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                    placeholder="e.g. Frequently Asked Questions"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold outline-none focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    URL Slug {isCreatingPage ? "(becomes /p/slug)" : "(locked)"}
                  </label>
                  <input
                    type="text"
                    disabled={!isCreatingPage}
                    value={pageForm.slug}
                    onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })}
                    placeholder="e.g. faq or seller-guidelines"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Badge / Last Updated Line
                  </label>
                  <input
                    type="text"
                    value={pageForm.badge || ""}
                    onChange={(e) => setPageForm({ ...pageForm, badge: e.target.value })}
                    placeholder="e.g. Last Updated: December 2026"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Subtitle / Lead Summary
                  </label>
                  <input
                    type="text"
                    value={pageForm.subtitle || ""}
                    onChange={(e) => setPageForm({ ...pageForm, subtitle: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                </div>

                {!pageForm.is_system && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                        Publish Status
                      </label>
                      <select
                        value={pageForm.status}
                        onChange={(e) =>
                          setPageForm({
                            ...pageForm,
                            status: e.target.value as "published" | "draft",
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                      >
                        <option value="published">Published (Live &amp; Indexed)</option>
                        <option value="draft">Draft (Hidden)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                        Show Link in Footer Column
                      </label>
                      <select
                        value={pageForm.footer_column}
                        onChange={(e) =>
                          setPageForm({
                            ...pageForm,
                            footer_column: e.target.value as CmsPageRecord["footer_column"],
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                      >
                        <option value="none">Do not auto-link in footer</option>
                        <option value="about">About us column</option>
                        <option value="support">Support column</option>
                        <option value="tools">Our tools column</option>
                        <option value="hot_links">Hot links column</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    SEO Meta Title
                  </label>
                  <input
                    type="text"
                    value={pageForm.seo_title || ""}
                    onChange={(e) => setPageForm({ ...pageForm, seo_title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    SEO Meta Description
                  </label>
                  <input
                    type="text"
                    value={pageForm.seo_description || ""}
                    onChange={(e) =>
                      setPageForm({ ...pageForm, seo_description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                  Page Content (Rich Visual &amp; HTML Editor)
                </label>
                <RichBlogEditor
                  value={pageForm.content}
                  onChange={(html) => setPageForm((prev) => ({ ...prev, content: html }))}
                  apiUrl={apiUrl}
                  getAuthHeaders={getAuthHeaders}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPage}
                  className="px-6 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {savingPage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isCreatingPage ? "Create & Publish Page" : "Save & Publish Page"}
                </button>
              </div>
            </form>

            {/* Page Revision Rollback History */}
            {!isCreatingPage && pageRevisions.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-2.5">
                <h4 className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-brand-orange" />
                  Revision History (Last {pageRevisions.length} Snapshots)
                </h4>
                <div className="divide-y divide-gray-100">
                  {pageRevisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-gray-800">
                          {rev.editor_name || "Admin"}
                        </span>{" "}
                        <span className="text-gray-500">— {rev.note || "Saved edit"}</span>
                        <span className="block text-[10px] text-gray-400">
                          {new Date(rev.created_at).toLocaleString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={restoringRevId === rev.id}
                        onClick={() => void handleRestoreRevision(rev.id)}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-orange-50 hover:text-brand-orange text-gray-700 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* SUB-TAB 3: FOOTER, CONTACT & MODALS */}
      {/* ======================================================= */}
      {subTab === "footer" && (
        <div className="space-y-5">
          {/* Footer Copy & Social Links */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-black text-gray-900 text-sm">Footer Identity, Newsletter &amp; Socials</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Footer Brand Tagline
                </label>
                <textarea
                  rows={2}
                  value={siteForm.footer.tagline}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, footer: { ...siteForm.footer, tagline: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Newsletter Box Heading
                </label>
                <input
                  type="text"
                  value={siteForm.footer.newsletterTitle}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, newsletterTitle: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Newsletter Box Subtext
                </label>
                <input
                  type="text"
                  value={siteForm.footer.newsletterSubtitle}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, newsletterSubtitle: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Copyright Text
                </label>
                <input
                  type="text"
                  value={siteForm.footer.copyrightText}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, copyrightText: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Bottom Right Tagline
                </label>
                <input
                  type="text"
                  value={siteForm.footer.bottomTagline}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      footer: { ...siteForm.footer, bottomTagline: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteForm.footer.showSkyline}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        footer: { ...siteForm.footer, showSkyline: e.target.checked },
                      })
                    }
                    className="accent-brand-orange"
                  />
                  Show Pan-African Skyline Silhouette
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteForm.footer.showFlags}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        footer: { ...siteForm.footer, showFlags: e.target.checked },
                      })
                    }
                    className="accent-brand-orange"
                  />
                  Show African Markets Flag Strip
                </label>
              </div>

              {(["instagram", "facebook", "twitter", "tiktok", "youtube", "whatsapp"] as const).map(
                (net) => (
                  <div key={net}>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      {net} URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={siteForm.footer.socialLinks[net] || ""}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          footer: {
                            ...siteForm.footer,
                            socialLinks: {
                              ...siteForm.footer.socialLinks,
                              [net]: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder={`https://${net}.com/jiafrica`}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    />
                  </div>
                )
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
            <h3 className="font-black text-gray-900 text-sm">Contact Page Details &amp; Topics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Headquarters Address
                </label>
                <input
                  type="text"
                  value={siteForm.contact.headquarters}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, headquarters: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={siteForm.contact.supportEmail}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, supportEmail: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Support Phone (Optional)
                </label>
                <input
                  type="text"
                  value={siteForm.contact.supportPhone}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, supportPhone: e.target.value },
                    })
                  }
                  placeholder="+234 800 000 0000"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Operating Hours
                </label>
                <input
                  type="text"
                  value={siteForm.contact.operatingHours}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, operatingHours: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  WhatsApp Support URL (Optional)
                </label>
                <input
                  type="url"
                  value={siteForm.contact.whatsappUrl}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, whatsappUrl: e.target.value },
                    })
                  }
                  placeholder="https://wa.me/234..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Support Form Topics (comma separated)
                </label>
                <input
                  type="text"
                  value={siteForm.contact.topics.join(", ")}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: {
                        ...siteForm.contact,
                        topics: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* Quick pointer to Safety Tips & Modals now located in Home & Hero */}
          <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black text-amber-900">
                Looking for Buyer Safety Tips or JI Trust Modal copy?
              </p>
              <p className="text-[11px] text-amber-800/80 mt-0.5">
                They are now right inside the Home &amp; Hero tab and sync to both the Hero modal and all Ad Detail pages.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("home")}
              className="px-3.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold cursor-pointer transition"
            >
              Open Safety Tips Editor →
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingSite}
              onClick={() => void handleSaveSiteConfig()}
              className="px-6 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {savingSite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save &amp; Publish Footer &amp; Contact
            </button>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* SUB-TAB 4: GLOBAL SEO, MAINTENANCE & SITE ROLLBACK */}
      {/* ======================================================= */}
      {subTab === "global" && (
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-black text-gray-900 text-sm">Global SEO Metadata</h3>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Default Site Title
                </label>
                <input
                  type="text"
                  value={siteForm.global.metaTitle}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, global: { ...siteForm.global, metaTitle: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Default Meta Description
                </label>
                <textarea
                  rows={2}
                  value={siteForm.global.metaDescription}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      global: { ...siteForm.global, metaDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Default Social Share Image (Open Graph URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={siteForm.global.ogImageUrl}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        global: { ...siteForm.global, ogImageUrl: e.target.value },
                      })
                    }
                    placeholder="https://res.cloudinary.com/..."
                    className="w-full sm:flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMediaPickerTarget("og_image")}
                      className="flex-1 sm:flex-none justify-center min-h-[38px] px-3 py-2 bg-orange-50 hover:bg-orange-100 text-brand-orange border border-orange-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <ImageIcon className="w-3.5 h-3.5" /> Library
                    </button>
                    <label className="flex-1 sm:flex-none justify-center min-h-[38px] px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            void handleImageUpload(f, (url) =>
                              setSiteForm((prev) => ({
                                ...prev,
                                global: { ...prev.global, ogImageUrl: url },
                              }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-amber-950 text-sm flex flex-wrap items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Sitewide Maintenance Notice Banner (Tier 1 Only)
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      siteForm.global.maintenanceBannerEnabled
                        ? "bg-amber-500 text-gray-950"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {siteForm.global.maintenanceBannerEnabled ? "Active" : "Off"}
                  </span>
                </h3>
                <p className="text-xs text-amber-900/80">
                  Displays a prominent amber operational banner across every page of ji.africa.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canMaintenance}
                  checked={siteForm.global.maintenanceBannerEnabled}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      global: { ...siteForm.global, maintenanceBannerEnabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-amber-600"
                />
                {canMaintenance ? "Active" : "Tier 1 Only"}
              </label>
            </div>
            <input
              type="text"
              disabled={!canMaintenance}
              value={siteForm.global.maintenanceBannerText}
              onChange={(e) =>
                setSiteForm({
                  ...siteForm,
                  global: { ...siteForm.global, maintenanceBannerText: e.target.value },
                })
              }
              className="w-full px-3 py-2 bg-white border border-amber-200 rounded-lg text-xs disabled:opacity-60"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingSite}
              onClick={() => void handleSaveSiteConfig()}
              className="px-6 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {savingSite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save &amp; Publish Global Settings
            </button>
          </div>

          {revisions.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-2.5">
              <h4 className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-brand-orange" />
                Site Config Revision History (Last {revisions.length} Snapshots)
              </h4>
              <div className="divide-y divide-gray-100">
                {revisions.map((rev) => (
                  <div key={rev.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-gray-800">{rev.editor_name || "Admin"}</span>{" "}
                      <span className="text-gray-500">— {rev.note || "Updated settings"}</span>
                      <span className="block text-[10px] text-gray-400">
                        {new Date(rev.created_at).toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={restoringRevId === rev.id}
                      onClick={() => void handleRestoreRevision(rev.id)}
                      className="px-2.5 py-1 bg-gray-100 hover:bg-orange-50 hover:text-brand-orange text-gray-700 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <MediaLibraryModal
        isOpen={Boolean(mediaPickerTarget)}
        onClose={() => setMediaPickerTarget(null)}
        initialFolder="cms"
        title={
          mediaPickerTarget === "hero_bg"
            ? "Choose Hero Background Photo"
            : "Choose Global Social Share (OG) Image"
        }
        apiUrl={apiUrl}
        getAuthHeaders={getAuthHeaders}
        onSelect={(asset) => {
          if (mediaPickerTarget === "hero_bg") {
            setSiteForm((prev) => ({
              ...prev,
              hero: { ...prev.hero, backgroundImageUrl: asset.url },
            }));
          } else if (mediaPickerTarget === "og_image") {
            setSiteForm((prev) => ({
              ...prev,
              global: { ...prev.global, ogImageUrl: asset.url },
            }));
          }
          notify("Image selected from Media Library — click Save & Publish to apply.");
        }}
      />
    </div>
  );
}
