"use client";

import { useState, useEffect, useCallback, useRef } from "react";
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
  Zap,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  Cpu,
} from "lucide-react";

type QueuedTopic = {
  id: number;
  title: string;
  slug: string;
  notes?: string;
  priority: number;
  status: "queued" | "in_progress" | "draft_ready" | "failed" | string;
  error_message?: string;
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

type InstantAiInfo = {
  instantServerReady: boolean;
  hasGeminiApiKey: boolean;
  geminiApiKeyMasked: string;
  keySource: string;
  textModel: string;
  imageModel: string;
  generateCoverImage: boolean;
};

type BlogAgentQueuePanelProps = {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  posts: any[];
  onOpenDraftPost: (post: any) => void;
  onDraftCreated?: () => void;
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
  onDraftCreated,
  canManagePairing,
  notify,
}: BlogAgentQueuePanelProps) {
  const [items, setItems] = useState<QueuedTopic[]>([]);
  const [stats, setStats] = useState({ queued: 0, inProgress: 0, draftReady: 0, total: 0 });
  const [pairing, setPairing] = useState<AgentPairingInfo>({
    paired: false,
    hasEnvSecret: false,
    label: null,
    pairedAt: null,
    fingerprintPreview: null,
  });
  const [instantAi, setInstantAi] = useState<InstantAiInfo>({
    instantServerReady: false,
    hasGeminiApiKey: false,
    geminiApiKeyMasked: "",
    keySource: "none",
    textModel: "gemini-helium",
    imageModel: "gemini-3.1-flash-lite-image",
    generateCoverImage: true,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [runningId, setRunningId] = useState<number | null>(null);
  const [activePromptBanner, setActivePromptBanner] = useState<{
    topicId: number;
    title: string;
    copyPrompt: string;
  } | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [notes, setNotes] = useState("");

  const [showSettingsBox, setShowSettingsBox] = useState(false);
  const [pairingHashInput, setPairingHashInput] = useState("");
  const [pairingLabelInput, setPairingLabelInput] = useState("Antigravity Mac Blog Agent");
  const [savingPairing, setSavingPairing] = useState(false);

  const [geminiKeyInput, setGeminiKeyInput] = useState("");
  const [textModelInput, setTextModelInput] = useState("gemini-helium");
  const [imageModelInput, setImageModelInput] = useState("gemini-3.1-flash-lite-image");
  const [generateCoverInput, setGenerateCoverInput] = useState(true);
  const [savingAiSettings, setSavingAiSettings] = useState(false);

  const prevInProgressRef = useRef(0);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/admin/blog/topic-queue`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;
      const data = await res.json();
      const nextItems: QueuedTopic[] = Array.isArray(data?.items) ? data.items : [];
      setItems(nextItems);
      if (data?.stats) setStats(data.stats);
      if (data?.agentPairing) setPairing(data.agentPairing);
      if (data?.instantAi) {
        setInstantAi(data.instantAi);
        setTextModelInput(data.instantAi.textModel || "gemini-helium");
        setImageModelInput(data.instantAi.imageModel || "gemini-3.1-flash-lite-image");
        setGenerateCoverInput(data.instantAi.generateCoverImage !== false);
      }

      const nowInProgress = nextItems.filter((i) => i.status === "in_progress").length;
      if (prevInProgressRef.current > 0 && nowInProgress === 0 && onDraftCreated) {
        onDraftCreated();
      }
      prevInProgressRef.current = nowInProgress;
    } catch {
      // silent refresh failure
    } finally {
      setLoading(false);
    }
  }, [apiUrl, getAuthHeaders, onDraftCreated]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // Auto-poll every 4s while any server-side instant draft is running
  useEffect(() => {
    const hasInProgress = items.some((i) => i.status === "in_progress");
    if (!hasInProgress) return;
    const timer = setInterval(() => {
      fetchQueue();
    }, 4000);
    return () => clearInterval(timer);
  }, [items, fetchQueue]);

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

  const handleRunNow = async (item: QueuedTopic) => {
    setRunningId(item.id);
    try {
      const res = await fetch(`${apiUrl}/admin/blog/topic-queue/${item.id}/run-now`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || "Failed to start instant run.");
        return;
      }
      if (data?.mode === "server_instant") {
        setActivePromptBanner(null);
        notify(data?.message || `Researching & drafting "${item.title}" right now...`);
      } else {
        setActivePromptBanner({
          topicId: item.id,
          title: item.title,
          copyPrompt:
            data?.copyPrompt ||
            `Run the ji.africa Blog Agent right now on my Priority #1 queued topic #${item.id}: "${item.title}" (slug: ${item.slug})`,
        });
        notify(`Pinned "${item.title}" as ⚡ Priority #1!`);
      }
      fetchQueue();
    } catch {
      notify("Network error while triggering Run Now.");
    } finally {
      setRunningId(null);
    }
  };

  const handleCopyPrompt = (topicId: number, promptText: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(promptText).catch(() => {});
    }
    setCopiedPromptId(topicId);
    notify("Instant Antigravity prompt copied! Paste in Antigravity chat or click Run Now on the automation card.");
    setTimeout(() => setCopiedPromptId(null), 3000);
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
        if (activePromptBanner?.topicId === item.id) setActivePromptBanner(null);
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

  const handleSaveAiSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAiSettings(true);
    try {
      const res = await fetch(`${apiUrl}/admin/blog/agent-ai-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          ...(geminiKeyInput.trim() ? { geminiApiKey: geminiKeyInput.trim() } : {}),
          textModel: textModelInput.trim() || "gemini-helium",
          imageModel: imageModelInput.trim() || "gemini-3.1-flash-lite-image",
          generateCoverImage: generateCoverInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || "Failed to save AI settings.");
        return;
      }
      setGeminiKeyInput("");
      notify(data?.message || "Instant Cloud AI settings saved.");
      fetchQueue();
    } catch {
      notify("Network error saving AI settings.");
    } finally {
      setSavingAiSettings(false);
    }
  };

  const handleClearAiKey = async () => {
    setSavingAiSettings(true);
    try {
      const res = await fetch(`${apiUrl}/admin/blog/agent-ai-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ clearGeminiApiKey: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(data?.message || "Cloud AI key cleared.");
        fetchQueue();
      }
    } finally {
      setSavingAiSettings(false);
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
            {stats.inProgress > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <Loader2 className="w-3 h-3 animate-spin" /> {stats.inProgress} Running
              </span>
            )}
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
            {instantAi.instantServerReady && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                <Zap className="w-3 h-3" /> Cloud Run Now ON
              </span>
            )}
          </div>
          <p className="text-xs text-gray-600 dark:text-zinc-400">
            Drop any Title &amp; Slug below and click <strong>⚡ Run Now</strong> to process it immediately (or let the scheduled Tuesday &amp; Friday 9:00 AM WAT agent pick it up first). Every article is saved strictly as a <strong>Draft</strong>.
          </p>
        </div>

        {canManagePairing && (
          <button
            type="button"
            onClick={() => setShowSettingsBox((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold text-gray-700 dark:text-zinc-200 hover:border-brand-orange inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5 text-brand-orange" />
            Agent Settings &amp; Instant AI
            {showSettingsBox ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Super Admin Settings Drawer: Instant Cloud AI + Local SHA-256 Pairing */}
      {canManagePairing && showSettingsBox && (
        <div className="p-4 bg-gray-50 dark:bg-zinc-950/60 border-b border-gray-200 dark:border-zinc-800 space-y-5">
          {/* Section A: Optional Instant Cloud AI (1-click Run Now from any phone/browser!) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-black text-gray-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-brand-orange" />
                  1-Click Cloud &ldquo;Run Now&rdquo; AI (Optional — Works From Phone/Browser Without Mac)
                </p>
                <p className="text-[11px] text-gray-500 dark:text-zinc-400 mt-0.5">
                  {instantAi.instantServerReady
                    ? `Active (${instantAi.keySource === "env" ? "Render ENV" : "Admin Key"}: ${instantAi.geminiApiKeyMasked}) • Model: ${instantAi.textModel}. Clicking ⚡ Run Now drafts right on server in ~25s!`
                    : "Optional: Paste a free Google AI Studio Gemini API key so clicking ⚡ Run Now drafts right on your server even when your Mac is off. Without a key, ⚡ Run Now pins Priority #1 for instant Antigravity pickup."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1"
                >
                  Get Free Key <ExternalLink className="w-3 h-3" />
                </a>
                {instantAi.hasGeminiApiKey && instantAi.keySource === "dashboard" && (
                  <button
                    type="button"
                    onClick={handleClearAiKey}
                    disabled={savingAiSettings}
                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                  >
                    Clear Key
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveAiSettings} className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <input
                type="password"
                value={geminiKeyInput}
                onChange={(e) => setGeminiKeyInput(e.target.value)}
                placeholder={
                  instantAi.hasGeminiApiKey
                    ? "Enter new Gemini API key to replace..."
                    : "Paste Google AI Studio Gemini API key (AIza...)"
                }
                className="md:col-span-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono outline-none focus:border-brand-orange"
              />
              <select
                value={textModelInput}
                onChange={(e) => setTextModelInput(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs outline-none focus:border-brand-orange"
              >
                <option value="gemini-helium">gemini-helium (Free-tier Fast)</option>
                <option value="gemini-4-neon">gemini-4-neon (Pro Frontier)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Ultra-Fast)</option>
              </select>
              <button
                type="submit"
                disabled={savingAiSettings}
                className="px-3.5 py-2 rounded-lg bg-brand-orange hover:bg-orange-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {savingAiSettings ? "Saving..." : "Save Cloud AI"}
              </button>
              <label className="md:col-span-4 inline-flex items-center gap-2 text-[11px] text-gray-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={generateCoverInput}
                  onChange={(e) => setGenerateCoverInput(e.target.checked)}
                  className="accent-brand-orange rounded"
                />
                Auto-generate 16:9 cover banner &amp; upload to Cloudinary ({imageModelInput})
              </label>
            </form>
          </div>

          <hr className="border-gray-200 dark:border-zinc-800" />

          {/* Section B: Local Antigravity Agent SHA-256 Pairing */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-gray-900 dark:text-zinc-100">
                  Antigravity Local Blog Agent Key (One-Way SHA-256 Pairing)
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
            No custom topics queued right now. Add any Title + Slug above whenever you want the agent to research and draft a specific topic immediately — otherwise it automatically picks trending low-competition Nigeria marketplace topics every Tuesday &amp; Friday at 9:00 AM WAT.
          </div>
        ) : (
          items.map((item) => {
            const matchedPost = item.draft_post_id
              ? posts.find((p) => Number(p.id) === Number(item.draft_post_id))
              : null;
            const isPriorityOne = item.status === "queued" && Number(item.priority || 10) >= 100;
            const showInlinePrompt = activePromptBanner?.topicId === item.id && item.status === "queued";

            return (
              <div key={item.id} className="p-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          item.status === "draft_ready"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : item.status === "in_progress"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                            : item.status === "failed"
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-orange-100 text-brand-orange dark:bg-orange-950/60"
                        }`}
                      >
                        {item.status === "draft_ready" ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Draft Ready
                          </>
                        ) : item.status === "in_progress" ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" /> Researching &amp; Drafting...
                          </>
                        ) : item.status === "failed" ? (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Failed
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" /> Queued
                          </>
                        )}
                      </span>
                      {isPriorityOne && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-gray-900 text-amber-300">
                          <Zap className="w-3 h-3" /> Priority #1
                        </span>
                      )}
                      <span className="font-bold text-sm text-gray-900 dark:text-zinc-100 truncate">
                        {item.title}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500 dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Link2 className="w-3 h-3 text-gray-400" /> /blog/{item.draft_slug || item.slug}
                      </span>
                      <span>Added {new Date(item.created_at).toLocaleDateString("en-GB")}</span>
                      {item.notes && (
                        <span className="italic text-gray-600 dark:text-zinc-300">
                          &ldquo;{item.notes}&rdquo;
                        </span>
                      )}
                    </div>
                    {item.status === "failed" && item.error_message && (
                      <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">
                        {item.error_message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(item.status === "queued" || item.status === "failed") && (
                      <button
                        type="button"
                        onClick={() => handleRunNow(item)}
                        disabled={runningId === item.id}
                        className="px-3 py-1.5 bg-gray-900 hover:bg-brand-orange text-white rounded-lg text-xs font-black inline-flex items-center gap-1 shadow-sm transition cursor-pointer disabled:opacity-60"
                        title={
                          instantAi.instantServerReady
                            ? "Research & generate Draft immediately on server"
                            : "Pin as Priority #1 & trigger instant Antigravity run"
                        }
                      >
                        {runningId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Zap className="w-3.5 h-3.5 text-amber-300" />
                        )}
                        {item.status === "failed" ? "Retry Now" : "Run Now"}
                      </button>
                    )}
                    {matchedPost && (
                      <button
                        type="button"
                        onClick={() => onOpenDraftPost(matchedPost)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Open Draft
                      </button>
                    )}
                    {item.status === "draft_ready" && (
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
                      disabled={item.status === "in_progress"}
                      className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      title="Remove from queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inline Instant Run Action Bar (when running in Zero-Key Antigravity Priority Mode) */}
                {showInlinePrompt && activePromptBanner && (
                  <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-black text-gray-900 dark:text-zinc-100">
                        ⚡ Pinned as Priority #1 — Ready to Draft Right Now!
                      </p>
                      <p className="text-[11px] text-gray-600 dark:text-zinc-300">
                        Click <strong>Run Now</strong> on your Antigravity Automation card (it picks Priority #1 automatically), paste the prompt below in Antigravity chat, or add a free Gemini API key in <strong>Agent Settings</strong> for 1-click browser drafting.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(item.id, activePromptBanner.copyPrompt)}
                        className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-brand-orange text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedPromptId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy Antigravity Prompt
                          </>
                        )}
                      </button>
                      {canManagePairing && (
                        <button
                          type="button"
                          onClick={() => setShowSettingsBox(true)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-amber-300 dark:border-amber-700 text-gray-800 dark:text-zinc-200 hover:border-brand-orange text-[11px] font-bold cursor-pointer"
                        >
                          Enable 1-Click Cloud Run
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
