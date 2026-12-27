"use client";

import { useCallback, useEffect, useState } from "react";
import { X, Search, Upload, Loader2, Check, Image as ImageIcon } from "lucide-react";

export interface MediaAssetItem {
  id: number;
  url: string;
  public_id?: string | null;
  resource_type?: string | null;
  mime_type?: string | null;
  folder: string;
  label?: string | null;
  created_at: string;
}

interface MediaLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAssetItem) => void;
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  initialFolder?: "all" | "branding" | "cms" | "categories" | "blog";
  title?: string;
}

const FOLDER_TABS = [
  { key: "all", label: "All" },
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

export default function MediaLibraryModal({
  isOpen,
  onClose,
  onSelect,
  apiUrl,
  getAuthHeaders,
  initialFolder = "all",
  title = "Choose from Media Library",
}: MediaLibraryModalProps) {
  const [folder, setFolder] = useState<string>(initialFolder);
  const [search, setSearch] = useState("");
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ folder, limit: "100" });
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`${apiUrl}/admin/media?${qs.toString()}`, {
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { assets?: MediaAssetItem[] };
        setAssets(Array.isArray(data.assets) ? data.assets : []);
      } else {
        setError("Could not load media library.");
      }
    } catch {
      setError("Network error loading media library.");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, getAuthHeaders, folder, search]);

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      void fetchAssets();
    }, 80);
    return () => clearTimeout(t);
  }, [isOpen, fetchAssets]);

  const handleQuickUpload = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder === "all" ? "general" : folder);
      fd.append("label", file.name);
      const res = await fetch(`${apiUrl}/admin/media/upload`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        asset?: MediaAssetItem;
        error?: string;
      };
      if (res.ok && data.asset) {
        onSelect(data.asset);
        onClose();
      } else {
        setError(data.error || "Upload failed.");
      }
    } catch {
      setError("Network error uploading file.");
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-gray-900/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-gray-900 text-base flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-brand-orange" />
              {title}
            </h3>
            <p className="text-[11px] text-gray-500">
              Click any previously uploaded image to reuse it instantly, or upload a new one.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Upload Bar */}
        <div className="p-3.5 border-b border-gray-100 bg-gray-50/70 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1">
            {FOLDER_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setFolder(t.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  folder === t.key
                    ? "bg-brand-orange text-white shadow-2xs"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-brand-orange"
                }`}
              >
                {t.label}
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
                placeholder="Search images..."
                className="pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange w-44"
              />
            </div>

            <label className="px-3 py-1.5 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Upload New
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleQuickUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {error && (
            <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-bold">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
            </div>
          ) : assets.length === 0 ? (
            <div className="py-16 text-center text-xs text-gray-500">
              No saved images in this folder yet. Upload one using the button above.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group text-left bg-white rounded-xl border border-gray-200 hover:border-brand-orange hover:shadow-md overflow-hidden flex flex-col transition cursor-pointer"
                >
                  <div
                    className="relative aspect-[4/3] w-full flex items-center justify-center p-2 overflow-hidden"
                    style={CHECKER_BG}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.url}
                      alt={asset.label || "Media asset"}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition"
                    />
                    <span className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 bg-brand-orange text-white text-[10px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-0.5 shadow-sm transition">
                      <Check className="w-3 h-3" /> Use
                    </span>
                  </div>
                  <div className="p-2 border-t border-gray-100">
                    <p className="text-[11px] font-bold text-gray-800 truncate">
                      {asset.label || "Uploaded image"}
                    </p>
                    <p className="text-[10px] text-gray-400 uppercase font-semibold mt-0.5">
                      {asset.folder} • {new Date(asset.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
