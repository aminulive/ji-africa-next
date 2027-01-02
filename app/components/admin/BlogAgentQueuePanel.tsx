"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Edit3,
  ChevronDown,
  ChevronUp,
  Link2,
} from "lucide-react";

type QueuedTopic = {
  id: number;
  title: string;
  slug: string;
  notes?: string;
  priority: number;
  status: "queued" | "in_progress" | "draft_ready" | "failed" | string;
  draft_post_id?: number | null;
  draft_title?: string | null;
  draft_slug?: string | null;
  draft_status?: string | null;
  draft_cover_image?: string | null;
  created_at: string;
  completed_at?: string | null;
};

type AgentPairingInfo = {
  paired: boolean;
  hasEnvSecret: boolean;
  label: string | null;
  pairedAt: string | null;
  fingerprintPreview: string | null;
};

type BlogAgentQueuePanelProps = {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  posts: any[];
  onOpenDraftPost: (post: any) => void;
  canManagePairing: boolean;
  notify: (msg: string) => void;
};

function toSlug(raw: string): string {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);
}

export default function BlogAgentQueuePanel({
  apiUrl,
  getAuthHeaders,
  posts,
  onOpenDraftPost,
  canManagePairing,
  notify,
}: BlogAgentQueuePanelProps) {
  const [items, setItems] = useState<QueuedTopic[]>([]);
  const [stats, setStats] = useState({ queued: 0, draftReady: 0, total: 0 });
  const [pairing, setPairing] = useState<AgentPairingInfo>({
    paired: false,
    hasEnvSecret: false,
    label: null,
    pairedAt: null,
    fingerprintPreview: null,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [notes, setNotes] = useState("");

  const [showPairingBox, setShowPairingBox] = useState(false);
  const [pairingHashInput, setPairingHashInput] = useState("");
  const [pairingLabelInput, setPairingLabelInput] = useState("Antigravity Mac Blog Agent");
  const [savingPairing, setSavingPairing] = useState(false);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/admin/blog/topic-queue`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;
      const data = await res.json();
      setItems(Array.isArray(data?.items) ? data.items : []);
      if (data?.stats) setStats(data.stats);
      if (data?.agentPairing) setPairing(data.agentPairing);
    } catch {
      // silent refresh failure
    } finally {
      setLoading(false);
    }
  }, [apiUrl, getAuthHeaders]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManuallyEdited) {
      setSlug(toSlug(val));
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugManuallyEdited(true);
    setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-"));
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSlug = toSlug(slug || cleanTitle);
    if (!cleanTitle || cleanTitle.length < 4) {
      notify("Please enter a topic title (at least 4 characters).");
      return;
    }
    if (!cleanSlug) {
      notify("Please enter a valid URL slug.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/admin/blog/topic-queue`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          title: cleanTitle,
          slug: cleanSlug,
          notes: notes.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || "Failed to queue topic.");
        return;
      }
      setTitle("");
      setSlug("");
      setSlugManuallyEdited(false);
      setNotes("");
      notify(`Queued "${cleanTitle}" for the SEO Blog Agent!`);
      fetchQueue();
    } catch {
      notify("Network error while queueing topic.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequeue = async (item: QueuedTopic) => {
    try {
      const res = await fetch(`${apiUrl}/admin/blog/topic-queue/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ status: "queued" }),
      });
      if (res.ok) {
        notify(`Re-queued "${item.title}" for a fresh draft.`);
        fetchQueue();
      }
    } catch {
      notify("Failed to re-queue topic.");
    }
  };

  const handleDelete = async (item: QueuedTopic) => {
    try {
      const res = await fetch(`${apiUrl}/admin/blog/topic-queue/${item.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify(`Removed "${item.title}" from queue.`);
        fetchQueue();
      }
    } catch {
      notify("Failed to remove topic.");
    }
  };

  const handleSavePairing = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHash = pairingHashInput.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(cleanHash)) {
      notify("Enter a valid 64-character SHA-256 fingerprint.");
      return;
    }
    setSavingPairing(true);
    try {
      const res = await fetch(`${apiUrl}/admin/blog/agent-pairing`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          sha256: cleanHash,
          label: pairingLabelInput.trim() || "Antigravity Blog Agent",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || "Failed to save agent pairing.");
        return;
      }
      setPairingHashInput("");
      notify("Blog Agent SHA-256 key paired cleanly!");
      fetchQueue();
    } catch {
      notify("Network error while saving pairing.");
    } finally {
      setSavingPairing(false);
    }
  };

  const handleRevokePairing = async () => {
    try {
      const res = await fetch(`${apiUrl}/admin/blog/agent-pairing`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        notify("Paired Blog Agent key revoked.");
        fetchQueue();
      }
    } catch {
      notify("Failed to revoke key.");
    }
  };

  const isConnected = pairing.paired || pairing.hasEnvSecret;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-orange-200/80 dark:border-orange-900/40 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 bg-gradient-to-r from-orange-50/80 via-amber-50/40 to-white dark:from-orange-950/30 dark:via-zinc-900 dark:to-zinc-900 border-b border-orange-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-black text-gray-900 dark:text-zinc-100">
              <Sparkles className="w-4 h-4 text-brand-orange" />
              AI Blog Agent — Request Custom Title &amp; Slug
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-orange-100 text-brand-orange dark:bg-orange-950/60">
              {stats.queued} Queued
            </span>
            {stats.draftReady > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {stats.draftReady} Draft Ready
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                isConnected
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              }`}
            >
              <KeyRound className="w-3 h-3" />
              {pairing.paired
                ? "Agent Paired ✓"
                : pairing.hasEnvSecret
                ? "Env Secret Ready"
                : "Pairing Needed"}
            </span>
          </div>
          <p className="text-xs text-gray-600 dark:text-zinc-400">
            Drop any Title &amp; Slug below — your SEO Blog Agent researches Nigeria trends, Google Autocomplete, People Also Ask &amp; top competitors, writes a human guide with a 16:9 cover banner, and delivers it strictly as a <strong>Draft</strong> here first.
          </p>
        </div>

        {canManagePairing && (
          <button
            type="button"
            onClick={() => setShowPairingBox((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold text-gray-700 dark:text-zinc-200 hover:border-brand-orange inline-flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-brand-orange" />
            Agent Key Pairing
            {showPairingBox ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Super Admin SHA-256 Key Pairing Drawer */}
      {canManagePairing && showPairingBox && (
        <div className="p-4 bg-gray-50 dark:bg-zinc-950/60 border-b border-gray-200 dark:border-zinc-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <p className="font-bold text-gray-900 dark:text-zinc-100">
                Dedicated Local Blog Agent Key (One-Way SHA-256 Pairing)
              </p>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400">
                {pairing.paired
                  ? `Paired (${pairing.label || "Antigravity Blog Agent"}) • Fingerprint: ${pairing.fingerprintPreview}`
                  : "No dedicated SHA-256 fingerprint paired yet (falls back to Render CRON_SECRET)."}
              </p>
            </div>
            {pairing.paired && (
              <button
                type="button"
                onClick={handleRevokePairing}
                className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
              >
                Revoke Paired Key
              </button>
            )}
          </div>

          <form onSubmit={handleSavePairing} className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={pairingHashInput}
              onChange={(e) => setPairingHashInput(e.target.value)}
              placeholder="Paste 64-char SHA-256 fingerprint..."
              className="md:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono outline-none focus:border-brand-orange"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={pairingLabelInput}
                onChange={(e) => setPairingLabelInput(e.target.value)}
                placeholder="Device label"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs outline-none focus:border-brand-orange"
              />
              <button
                type="submit"
                disabled={savingPairing}
                className="px-3.5 py-2 rounded-lg bg-gray-900 hover:bg-brand-orange text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {savingPairing ? "Saving..." : "Pair Key"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add Title & Slug Form */}
      <form onSubmit={handleAddTopic} className="p-5 space-y-3 border-b border-gray-100 dark:border-zinc-800">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 dark:text-zinc-400 uppercase mb-1">
              Requested Article Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Portable Power Station Price in Nigeria (2027)"
              className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-xl text-sm outline-none focus:border-brand-orange"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 dark:text-zinc-400 uppercase mb-1">
              Target URL Slug *
            </label>
            <div className="flex items-center border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-xl overflow-hidden focus-within:border-brand-orange">
              <span className="px-2.5 py-2.5 bg-gray-50 dark:bg-zinc-800 text-[11px] font-bold text-gray-500 dark:text-zinc-400 border-r border-gray-200 dark:border-zinc-700 shrink-0">
                /blog/
              </span>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="portable-power-station-price-in-nigeria"
                className="w-full px-3 py-2.5 bg-transparent text-sm outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes/angle for the agent (e.g. Compare EcoFlow vs Oraimo, include Lagos & Abuja prices)"
            className="flex-1 px-3.5 py-2.5 border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-xl text-xs outline-none focus:border-brand-orange"
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add to Agent Queue
          </button>
        </div>
      </form>

      {/* Queued & Completed Items */}
      <div className="divide-y divide-gray-100 dark:divide-zinc-800">
        {loading ? (
          <div className="p-5 flex items-center gap-2 text-xs text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading Blog Agent queue...
          </div>
        ) : items.length === 0 ? (
          <div className="p-5 text-xs text-gray-500 dark:text-zinc-400">
            No custom topics queued right now. Add any Title + Slug above whenever you want the agent to research and draft a specific topic — otherwise it automatically picks trending low-competition Nigeria marketplace topics every Tuesday &amp; Friday at 9:00 AM WAT.
          </div>
        ) : (
          items.map((item) => {
            const matchedPost = item.draft_post_id
              ? posts.find((p) => Number(p.id) === Number(item.draft_post_id))
              : null;
            return (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        item.status === "draft_ready"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : item.status === "queued"
                          ? "bg-orange-100 text-brand-orange dark:bg-orange-950/60"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.status === "draft_ready" ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Draft Ready
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> {item.status}
                        </>
                      )}
                    </span>
                    <span className="font-bold text-sm text-gray-900 dark:text-zinc-100 truncate">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Link2 className="w-3 h-3 text-gray-400" /> /blog/{item.draft_slug || item.slug}
                    </span>
                    <span>Added {new Date(item.created_at).toLocaleDateString("en-GB")}</span>
                    {item.notes && <span className="italic text-gray-600 dark:text-zinc-300">&ldquo;{item.notes}&rdquo;</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {matchedPost && (
                    <button
                      type="button"
                      onClick={() => onOpenDraftPost(matchedPost)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Open Draft
                    </button>
                  )}
                  {item.status !== "queued" && (
                    <button
                      type="button"
                      onClick={() => handleRequeue(item)}
                      className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      title="Re-queue for a fresh research draft"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Re-queue
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    title="Remove from queue"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
