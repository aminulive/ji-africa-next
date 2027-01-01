"use client";

import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  Loader2,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import BrandLogo from '../BrandLogo';
import { useSiteBranding } from '../SiteBrandingProvider';
import MediaLibraryModal, { MediaAssetItem } from './MediaLibraryModal';
import {
  DEFAULT_BRANDING,
  SiteBranding,
  normalizeBranding,
  withAssetVersion,
} from '../../lib/branding';

type AssetSlot = 'logo_light' | 'logo_dark' | 'logo_scrolled' | 'favicon';

interface BrandingSettingsPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  onNotify?: (message: string) => void;
}

const ACCEPTED_INPUT =
  '.svg,.png,.jpg,.jpeg,.webp,.gif,.avif,.ico,image/svg+xml,image/png,image/jpeg,image/webp,image/gif,image/avif,image/x-icon,image/vnd.microsoft.icon';

const ALLOWED_EXTS = new Set(['svg', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'ico']);

const SLOT_META: {
  slot: AssetSlot;
  title: string;
  desc: string;
  maxMb: number;
  previewBg: 'light' | 'dark' | 'orange' | 'checker';
  field: 'logoLightUrl' | 'logoDarkUrl' | 'logoScrolledUrl' | 'faviconUrl';
}[] = [
  {
    slot: 'logo_light',
    title: 'Light Mode Logo',
    desc: 'Shown in Navbar and Login when light theme is active. Also used as fallback if no dark logo is uploaded.',
    maxMb: 5,
    previewBg: 'light',
    field: 'logoLightUrl',
  },
  {
    slot: 'logo_dark',
    title: 'Dark Mode Logo',
    desc: 'Shown in Dark Navbar, Footer, and as the default logo on the orange scrolled Navbar.',
    maxMb: 5,
    previewBg: 'dark',
    field: 'logoDarkUrl',
  },
  {
    slot: 'logo_scrolled',
    title: 'Scrolled Orange Navbar Logo',
    desc: 'Optional custom logo shown when the sticky Navbar turns brand orange on scroll. Falls back to your Dark Mode Logo if empty.',
    maxMb: 5,
    previewBg: 'orange',
    field: 'logoScrolledUrl',
  },
  {
    slot: 'favicon',
    title: 'Site Favicon',
    desc: 'Shown in browser tabs, bookmarks, and home-screen shortcuts. Best as a crisp square icon.',
    maxMb: 2,
    previewBg: 'checker',
    field: 'faviconUrl',
  },
];

function checkerStyle(isDark: boolean): React.CSSProperties {
  const c1 = isDark ? '#262626' : '#f3f4f6';
  const c2 = isDark ? '#171717' : '#e5e7eb';
  return {
    backgroundImage: `linear-gradient(45deg, ${c1} 25%, transparent 25%), linear-gradient(-45deg, ${c1} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${c2} 75%), linear-gradient(-45deg, transparent 75%, ${c2} 75%)`,
    backgroundSize: '14px 14px',
    backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0px',
    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
  };
}

export default function BrandingSettingsPanel({
  apiUrl,
  getAuthHeaders,
  onNotify,
}: BrandingSettingsPanelProps) {
  const { setBranding: setGlobalBranding } = useSiteBranding();
  const [loading, setLoading] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busySlot, setBusySlot] = useState<AssetSlot | null>(null);
  const [dragSlot, setDragSlot] = useState<AssetSlot | null>(null);
  const [pickerSlot, setPickerSlot] = useState<AssetSlot | null>(null);

  const [branding, setBranding] = useState<SiteBranding>(DEFAULT_BRANDING);
  const [siteNameInput, setSiteNameInput] = useState(DEFAULT_BRANDING.siteName);
  const [heightInput, setHeightInput] = useState(DEFAULT_BRANDING.logoMaxHeight);
  const [footerHeightInput, setFooterHeightInput] = useState(DEFAULT_BRANDING.footerLogoMaxHeight);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [lastRevalidated, setLastRevalidated] = useState<boolean | null>(null);

  const fileInputRefs = useRef<Record<AssetSlot, HTMLInputElement | null>>({
    logo_light: null,
    logo_dark: null,
    logo_scrolled: null,
    favicon: null,
  });

  const applyServerBranding = (raw: unknown, revalidated?: boolean) => {
    const next = normalizeBranding(raw);
    setBranding(next);
    setSiteNameInput(next.siteName);
    setHeightInput(next.logoMaxHeight);
    setFooterHeightInput(next.footerLogoMaxHeight);
    setGlobalBranding(next);
    if (typeof revalidated === 'boolean') setLastRevalidated(revalidated);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${apiUrl}/admin/branding`, {
          headers: { ...getAuthHeaders() },
          cache: 'no-store',
        });
        const data = await res.json();
        if (!active) return;
        if (res.ok) {
          applyServerBranding(data.branding || data);
        } else {
          setError(data.error || 'Could not load branding settings.');
        }
      } catch {
        if (active) setError('Network error loading branding settings.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiUrl]);

  const validateFileClient = (file: File, maxMb: number): string | null => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTS.has(ext)) {
      return 'Unsupported format. Use .svg, .png, .jpg, .jpeg, .webp, .gif, .avif, or .ico.';
    }
    if (file.size > maxMb * 1024 * 1024) {
      return `File is too large. Maximum size for this slot is ${maxMb} MB.`;
    }
    return null;
  };

  const handleUploadFile = async (slot: AssetSlot, file: File, maxMb: number) => {
    const validationErr = validateFileClient(file, maxMb);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setBusySlot(slot);
    setError('');
    setStatusMsg('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${apiUrl}/admin/branding/asset/${slot}`, {
        method: 'POST',
        headers: { ...getAuthHeaders() },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Upload failed.');
        return;
      }

      applyServerBranding(data.branding, data.revalidated);
      const msg = data.message || 'Branding asset uploaded.';
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch {
      setError('Network error during upload. Please try again.');
    } finally {
      setBusySlot(null);
      const inp = fileInputRefs.current[slot];
      if (inp) inp.value = '';
    }
  };

  const handleSelectFromLibrary = async (slot: AssetSlot, asset: MediaAssetItem) => {
    setBusySlot(slot);
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch(`${apiUrl}/admin/branding/asset/${slot}/select`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          url: asset.url,
          publicId: asset.public_id || null,
          resourceType: asset.resource_type || 'image',
          mimeType: asset.mime_type || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not apply selected image.');
        return;
      }
      applyServerBranding(data.branding, data.revalidated);
      const msg = data.message || 'Branding asset switched from Media Library!';
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch {
      setError('Network error applying library asset.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleDeleteAsset = async (slot: AssetSlot) => {
    setBusySlot(slot);
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch(`${apiUrl}/admin/branding/asset/${slot}`, {
        method: 'DELETE',
        headers: { ...getAuthHeaders() },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not remove asset.');
        return;
      }
      applyServerBranding(data.branding, data.revalidated);
      const msg = data.message || 'Asset removed.';
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch {
      setError('Network error removing asset.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeta(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch(`${apiUrl}/admin/branding`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          siteName: siteNameInput.trim() || 'ji.africa',
          logoMaxHeight: heightInput,
          footerLogoMaxHeight: footerHeightInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save branding settings.');
        return;
      }
      applyServerBranding(data.branding, data.revalidated);
      const msg = data.message || 'Branding settings saved.';
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch {
      setError('Network error saving branding settings.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleResetAll = async () => {
    setResetting(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch(`${apiUrl}/admin/branding/reset`, {
        method: 'POST',
        headers: { ...getAuthHeaders() },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not reset branding.');
        return;
      }
      applyServerBranding(data.branding, data.revalidated);
      setConfirmReset(false);
      const msg = data.message || 'Branding reset to defaults.';
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch {
      setError('Network error resetting branding.');
    } finally {
      setResetting(false);
    }
  };

  const previewOverride: Partial<SiteBranding> = {
    ...branding,
    siteName: siteNameInput.trim() || 'ji.africa',
    logoMaxHeight: heightInput,
    footerLogoMaxHeight: footerHeightInput,
  };

  const faviconPreviewSrc = withAssetVersion(branding.faviconUrl, branding.version);

  if (loading) {
    return (
      <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-10 flex items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-brand-orange" />
        <span>Loading branding settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-gray-900 dark:text-neutral-100 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-brand-orange" />
            Site Branding &amp; Logos
          </h2>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
            Upload Light &amp; Dark mode logos (used in Navbar, dark Footer, and Login) plus your browser Favicon. Supports SVG, PNG, JPG, WebP, GIF, AVIF, and ICO.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-600 dark:text-neutral-300 bg-gray-100 dark:bg-neutral-800 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 rounded-lg transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition disabled:opacity-60"
              >
                {resetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-2 text-xs font-semibold text-gray-500 hover:text-gray-800 dark:hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-between gap-2 flex-wrap">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMsg}
          </span>
          {lastRevalidated !== null && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                lastRevalidated
                  ? 'bg-emerald-200/70 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200'
                  : 'bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
              }`}
            >
              {lastRevalidated ? 'Live cache refreshed' : 'Saved (check REVALIDATE_SECRET for instant sync)'}
            </span>
          )}
        </div>
      )}

      {/* Live Preview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            Light Navbar Preview
          </div>
          <div className="min-h-[66px] rounded-lg border border-gray-100 bg-gray-50/70 px-4 flex items-center">
            <BrandLogo placement="navbar" surface="light" overrideBranding={previewOverride} />
          </div>
        </div>

        <div className="rounded-xl border border-orange-700/40 bg-brand-orange p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/90">
            <Sun className="w-3.5 h-3.5 text-amber-300" />
            Orange Scrolled Navbar
          </div>
          <div className="min-h-[66px] rounded-lg border border-white/20 bg-black/10 px-4 flex items-center">
            <BrandLogo placement="navbar" surface="scrolled" overrideBranding={previewOverride} />
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
            <Moon className="w-3.5 h-3.5 text-orange-400" />
            Footer Preview ({footerHeightInput}px)
          </div>
          <div className="min-h-[66px] rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-2 flex items-center">
            <BrandLogo placement="footer" surface="dark" overrideBranding={previewOverride} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-neutral-400">
            <Globe className="w-3.5 h-3.5 text-brand-orange" />
            Browser Tab Favicon
          </div>
          <div className="min-h-[66px] rounded-lg bg-gray-100 dark:bg-neutral-800 px-3 flex items-center">
            <div className="inline-flex items-center gap-2 bg-white dark:bg-neutral-950 border border-gray-200 dark:border-neutral-700 rounded-t-lg px-3 py-2 shadow-xs max-w-full">
              {faviconPreviewSrc ? (
                <img
                  src={faviconPreviewSrc}
                  alt="Favicon preview"
                  className="w-4 h-4 object-contain shrink-0"
                />
              ) : (
                <div className="w-4 h-4 rounded-sm bg-brand-orange text-white text-[9px] font-black flex items-center justify-center shrink-0">
                  ji
                </div>
              )}
              <span className="text-xs font-semibold text-gray-800 dark:text-neutral-200 truncate">
                {siteNameInput.trim() || 'ji.africa'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {SLOT_META.map(({ slot, title, desc, maxMb, previewBg, field }) => {
          const currentUrl = withAssetVersion(branding[field], branding.version);
          const isBusy = busySlot === slot;
          const isDragging = dragSlot === slot;

          return (
            <div
              key={slot}
              onDragOver={(e) => {
                e.preventDefault();
                setDragSlot(slot);
              }}
              onDragLeave={() => setDragSlot((prev) => (prev === slot ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                setDragSlot(null);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) handleUploadFile(slot, dropped, maxMb);
              }}
              className={`bg-white dark:bg-neutral-900 border rounded-2xl p-4 flex flex-col gap-3 transition ${
                isDragging
                  ? 'border-brand-orange ring-2 ring-brand-orange/30'
                  : 'border-gray-200 dark:border-neutral-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-gray-900 dark:text-neutral-100">
                    {title}
                  </h3>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-800 text-gray-500 dark:text-neutral-400">
                    Max {maxMb} MB
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-neutral-400 mt-1 leading-relaxed">
                  {desc}
                </p>
              </div>

              <div
                style={
                  previewBg === 'orange'
                    ? { backgroundColor: '#C2410C' }
                    : checkerStyle(previewBg === 'dark')
                }
                className="h-28 rounded-xl border border-gray-200 dark:border-neutral-700 flex items-center justify-center p-3 overflow-hidden relative"
              >
                {currentUrl ? (
                  <img
                    src={currentUrl}
                    alt={title}
                    className={
                      slot === 'favicon'
                        ? 'w-14 h-14 object-contain'
                        : 'max-h-16 max-w-full object-contain'
                    }
                  />
                ) : (
                  <span className="text-[11px] font-bold text-gray-500 dark:text-neutral-400 bg-white/85 dark:bg-neutral-900/85 px-2.5 py-1 rounded-full">
                    {slot === 'favicon'
                      ? 'Using default icon'
                      : slot === 'logo_scrolled'
                      ? 'Using Dark Mode logo'
                      : 'Using text wordmark'}
                  </span>
                )}
              </div>

              <input
                ref={(el) => {
                  fileInputRefs.current[slot] = el;
                }}
                type="file"
                accept={ACCEPTED_INPUT}
                className="hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) handleUploadFile(slot, chosen, maxMb);
                }}
              />

              <div className="flex items-center gap-1.5 mt-auto">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => fileInputRefs.current[slot]?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-2.5 bg-brand-orange hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition disabled:opacity-60 cursor-pointer"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Working...
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      {currentUrl ? 'Upload New' : 'Upload File'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setPickerSlot(slot)}
                  title="Choose from previously uploaded logos & images"
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-gray-50 hover:bg-orange-50 hover:border-brand-orange text-gray-700 hover:text-brand-orange text-xs font-bold transition disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Library</span>
                </button>

                {currentUrl && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDeleteAsset(slot)}
                    aria-label={`Remove ${title}`}
                    title="Clear active logo (stays saved in Media Library)"
                    className="p-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 text-gray-500 hover:text-red-600 hover:border-red-300 dark:hover:text-red-400 transition disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Site Name & Logo Height Controls */}
      <form
        onSubmit={handleSaveMeta}
        className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1fr_auto] gap-4 items-end"
      >
        <div>
          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-neutral-400 mb-1.5">
            Site Name (Fallback Wordmark &amp; Alt Text)
          </label>
          <input
            type="text"
            maxLength={60}
            value={siteNameInput}
            onChange={(e) => setSiteNameInput(e.target.value)}
            placeholder="ji.africa"
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 dark:border-neutral-700 rounded-xl bg-gray-50 dark:bg-neutral-800 text-gray-900 dark:text-neutral-100 focus:bg-white dark:focus:bg-neutral-950 focus:border-brand-orange outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-neutral-400">
              Navbar Logo Height
            </label>
            <span className="text-xs font-black text-brand-orange">{heightInput}px</span>
          </div>
          <input
            type="range"
            min={24}
            max={64}
            step={1}
            value={heightInput}
            onChange={(e) => setHeightInput(Number(e.target.value))}
            className="w-full accent-brand-orange cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-neutral-400">
              Footer Logo Height
            </label>
            <span className="text-xs font-black text-brand-orange">{footerHeightInput}px</span>
          </div>
          <input
            type="range"
            min={24}
            max={88}
            step={1}
            value={footerHeightInput}
            onChange={(e) => setFooterHeightInput(Number(e.target.value))}
            className="w-full accent-brand-orange cursor-pointer"
          />
        </div>

        <button
          type="submit"
          disabled={savingMeta}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gray-900 dark:bg-brand-orange hover:bg-gray-800 dark:hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition disabled:opacity-60 cursor-pointer h-[42px]"
        >
          {savingMeta ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </form>

      <MediaLibraryModal
        isOpen={Boolean(pickerSlot)}
        onClose={() => setPickerSlot(null)}
        initialFolder="branding"
        title={
          pickerSlot === 'logo_light'
            ? 'Choose Light Mode Logo from Media Library'
            : pickerSlot === 'logo_dark'
            ? 'Choose Dark Mode Logo from Media Library'
            : pickerSlot === 'logo_scrolled'
            ? 'Choose Scrolled Orange Navbar Logo from Media Library'
            : 'Choose Site Favicon from Media Library'
        }
        apiUrl={apiUrl}
        getAuthHeaders={getAuthHeaders}
        onSelect={(asset) => {
          if (pickerSlot) void handleSelectFromLibrary(pickerSlot, asset);
        }}
      />
    </div>
  );
}