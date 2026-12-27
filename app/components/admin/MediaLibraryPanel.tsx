"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Image as ImageIcon,
  Search,
  Upload,
  Copy,
  Check,
  Trash2,
  Loader2,
  Sun,
  Moon,
  Globe,
  RefreshCw,
} from "lucide-react";
import { MediaAssetItem } from "./MediaLibraryModal";
import { useSiteBranding } from "../SiteBrandingProvider";
import { normalizeBranding } from "../../lib/branding";

interface MediaLibraryPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  notify: (msg: string) => void;
  canManageBranding: boolean;
  canDelete: boolean;
}

const FOLDERS = [
  { key: "all", label: "All Media" },
  { key: "branding", label: "Logos & Branding" },
  { key: "cms", label: "CMS Banners" },
  { key: "categories", label: "Categories" },
  { key: "blog", label: "Blog & Pages" },
] as const;

const CHECKER_BG: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
  backgroundSize: "12px 12px",
  backgroundPosition: "0 0, 0 6px, 6px -6px, -6px 0px",
  backgroundColor: "#f3f4f6",
};

export default function MediaLibraryPanel({
  apiUrl,
  getAuthHeaders,
  notify,
  canManageBranding,
  canDelete,
}: MediaLibraryPanelProps) {
  const { setBranding } = useSiteBranding();
  const [folder, setFolder] = useState<string>("all");
  const [uploadFolder, setUploadFolder] = useState<string>("branding");
  const [search, setSearch] = useState("");
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [applyingKey, setApplyingKey] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ folder, limit: "150" });
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`${apiUrl}/admin/media?${qs.toString()}`, {
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          assets?: MediaAssetItem[];
          counts?: Record<string, number>;
        };
        setAssets(Array.isArray(data.assets) ? data.assets : []);
        setCounts(data.counts || {});
      }
    } catch {}
    setLoading(false);
  }, [apiUrl, getAuthHeaders, folder, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadAssets();
    }, 100);
    return () => clearTimeout(t);
  }, [loadAssets]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", uploadFolder);
      fd.append("label", file.name);
      const res = await fetch(`${apiUrl}/admin/media/upload`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (res.ok) {
        notify(data.message || "Uploaded to Media Library!");
        void loadAssets();
      } else {
        notify(data.error || "Upload failed.");
      }
    } catch {
      notify("Network error uploading file.");
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (asset: MediaAssetItem) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      notify("Image URL copied!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      notify("Could not copy URL.");
    }
  };

  const handleApplyAsBranding = async (
    asset: MediaAssetItem,
    slot: "logo_light" | "logo_dark" | "favicon"
  ) => {
    const key = `${asset.id}-${slot}`;
    setApplyingKey(key);
    try {
      const res = await fetch(`${apiUrl}/admin/branding/asset/${slot}/select`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          url: asset.url,
          publicId: asset.public_id || null,
          resourceType: asset.resource_type || "image",
          mimeType: asset.mime_type || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
        branding?: unknown;
      };
      if (res.ok) {
        if (data.branding) setBranding(normalizeBranding(data.branding));
        notify(data.message || "Branding logo updated!");
      } else {
        notify(data.error || "Could not apply logo.");
      }
    } catch {
      notify("Network error applying logo.");
    } finally {
      setApplyingKey(null);
    }
  };

  const handleDeleteAsset = async (asset: MediaAssetItem) => {
    if (!canDelete) return;
    if (
      !confirm(
        `Permanently delete "${asset.label || "this image"}" from Media Library and Cloudinary? Make sure it is not currently active on a live page.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`${apiUrl}/admin/media/${asset.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (res.ok) {
        notify(data.message || "Media asset permanently deleted.");
        void loadAssets();
      } else {
        notify(data.error || "Failed to delete asset.");
      }
    } catch {}
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-gray-900 text-base flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-brand-orange" />
            CMS Media Library
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Every uploaded logo, favicon, hero banner, category photo, and blog image is safely archived here for 1-click reuse.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            className="px-2.5 py-2 border border-gray-200 rounded-xl text-xs font-semibold bg-white"
            aria-label="Target upload folder"
          >
            <option value="branding">Upload to: Logos &amp; Branding</option>
            <option value="cms">Upload to: CMS Banners</option>
            <option value="categories">Upload to: Categories</option>
            <option value="blog">Upload to: Blog &amp; Pages</option>
          </select>

          <label className="px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm">
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Upload Image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
              }}
            />
          </label>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 border-b border-gray-100 bg-gray-50/70 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {FOLDERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFolder(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                folder === f.key
                  ? "bg-gray-900 text-white"
                  : "bg-white border border-gray-200 text-gray-700 hover:border-brand-orange"
              }`}
            >
              {f.label}
              {counts[f.key] !== undefined && (
                <span className="ml-1.5 opacity-75">({counts[f.key]})</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename or label..."
              className="pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange w-52"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadAssets()}
            className="p-1.5 bg-white border border-gray-200 hover:border-brand-orange text-gray-600 rounded-lg cursor-pointer"
            title="Refresh library"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Asset Grid */}
      <div className="p-5">
        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
          </div>
        ) : assets.length === 0 ? (
          <div className="py-16 text-center text-xs text-gray-500">
            No images found in this folder yet. Upload images here or from Branding, Site CMS, or Categories and they will automatically appear here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col shadow-2xs hover:border-brand-orange/70 transition"
              >
                <div
                  className="relative aspect-[4/3] w-full flex items-center justify-center p-3 overflow-hidden"
                  style={CHECKER_BG}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.label || "Media asset"}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                  <span className="absolute top-1.5 left-1.5 bg-gray-900/80 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                    {asset.folder}
                  </span>
                </div>

                <div className="p-3 flex flex-col flex-1 gap-2">
                  <div>
                    <p className="text-xs font-bold text-gray-900 truncate" title={asset.label || asset.url}>
                      {asset.label || "Uploaded Image"}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {new Date(asset.created_at).toLocaleString()}
                    </p>
                  </div>

                  {canManageBranding && (
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-gray-100">
                      <button
                        type="button"
                        disabled={applyingKey === `${asset.id}-logo_light`}
                        onClick={() => void handleApplyAsBranding(asset, "logo_light")}
                        className="px-2 py-1 bg-orange-50 hover:bg-orange-100 text-brand-orange rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Apply as Light Mode Logo"
                      >
                        <Sun className="w-2.5 h-2.5" /> Light Logo
                      </button>
                      <button
                        type="button"
                        disabled={applyingKey === `${asset.id}-logo_dark`}
                        onClick={() => void handleApplyAsBranding(asset, "logo_dark")}
                        className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Apply as Dark Mode Logo"
                      >
                        <Moon className="w-2.5 h-2.5" /> Dark Logo
                      </button>
                      <button
                        type="button"
                        disabled={applyingKey === `${asset.id}-favicon`}
                        onClick={() => void handleApplyAsBranding(asset, "favicon")}
                        className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Apply as Site Favicon"
                      >
                        <Globe className="w-2.5 h-2.5" /> Favicon
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1.5 mt-auto pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(asset)}
                      className="flex-1 px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedId === asset.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy URL
                        </>
                      )}
                    </button>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteAsset(asset)}
                        className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg cursor-pointer"
                        title="Delete permanently"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
