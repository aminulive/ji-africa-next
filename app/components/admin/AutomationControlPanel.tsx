"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  Play,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";

interface AutomationConfig {
  telegramEnabled: boolean;
  telegramBotToken: string;
  telegramBotTokenMasked?: string;
  hasTelegramBotToken?: boolean;
  telegramBotTokenSource?: "dashboard" | "env" | "none";
  telegramChatId: string;
  telegramReady?: boolean;
  adminAlertEmail: string;
  adminAlertsTelegramOnly: boolean;
  instantAlertsEnabled: boolean;

  emailQuotaShieldEnabled: boolean;
  emailDailyLimit: number;
  emailCriticalReservePct: number;
  brevoEnabled: boolean;
  brevoApiKey?: string;
  brevoApiKeyMasked?: string;
  hasBrevoApiKey?: boolean;
  brevoSenderEmail: string;
  brevoRoutingMode: "fallback" | "marketing";
  brevoReady?: boolean;

  alertOnEscrowDispute: boolean;
  alertOnEscrowPayoutReady: boolean;
  alertOnFlaggedAd: boolean;
  alertOnAdOrChatReport: boolean;
  alertOnKycSubmission: boolean;
  alertOnFeaturedCollab: boolean;
  alertOnContactMessage: boolean;

  dailyBriefingEnabled: boolean;
  dailyBriefingHourWat: number;
  reportAutoQuarantineEnabled: boolean;
  reportAutoQuarantineThreshold: number;
  repeatOffenderHoldEnabled: boolean;
  repeatOffenderThreshold: number;
  duplicateAdBlockEnabled: boolean;
  duplicateAdWindowHours: number;
  ghostAdAutoArchiveEnabled: boolean;
  ghostAdRemindDays: number;
  ghostAdArchiveDays: number;
  featuredAutoExpireEnabled: boolean;
  featuredSmartBackfillEnabled: boolean;
  featuredMinCount: number;
  escrowNudgesEnabled: boolean;
  scheduledBlogPublishEnabled: boolean;

  unreadChatRescueEnabled: boolean;
  unreadChatRescueMinutes: number;
  buyerRequestAutoMatchEnabled: boolean;
  onboardingDripEnabled: boolean;
  weeklySellerDigestEnabled: boolean;
  weeklySellerDigestDay: number;
  weeklyDealsDigestEnabled: boolean;
  weeklyDealsDigestMode: "draft" | "auto_send";
  weeklyDealsDigestDay: number;
  abandonedEscrowRescueEnabled?: boolean;
  unansweredBuyerRequestRescueEnabled?: boolean;
}

interface AutomationRunLog {
  id: number;
  job_name: string;
  status: string;
  summary: string;
  triggered_by: string;
  duration_ms: number;
  created_at: string;
}

interface EmailUsageStats {
  usage_date: string;
  total_sent: number;
  critical_sent: number;
  standard_sent: number;
  marketing_sent: number;
  resend_sent: number;
  brevo_sent: number;
  throttled_count: number;
}

interface PendingDraft {
  id: number;
  subject: string;
  segment: string;
  intro_text?: string | null;
  selected_ad_ids?: number[] | null;
  created_at: string;
}

const WEEKDAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const MANUAL_JOBS = [
  { id: "housekeeping", label: "Full Housekeeping", desc: "Runs all enabled Phase 1 & 2 jobs" },
  { id: "daily_briefing", label: "Daily Briefing", desc: "Send ops briefing now (TG + Email)" },
  { id: "chat_rescue", label: "Chat Rescue", desc: "Email unread 15m+ chats" },
  { id: "escrow_nudges", label: "Escrow Nudges", desc: "Check 24h/48h/60h escrow SLAs" },
  { id: "ghost_ads", label: "Ghost Ads Sweep", desc: "Day 75 remind & Day 90 auto-pause" },
  { id: "featured_expiry", label: "Featured Expiry", desc: "Clean expired homepage spotlights" },
  { id: "scheduled_blog", label: "Scheduled Blogs", desc: "Publish any due blog articles" },
  { id: "onboarding_drip", label: "Onboarding Drip", desc: "Day 2 & Day 7 user nudges" },
  { id: "seller_digest", label: "Seller Digest", desc: "Weekly shop stats email" },
  { id: "weekly_deals", label: "Hot Deals Digest", desc: "Generate weekly deals draft/send" },
  { id: "abandoned_escrow", label: "Escrow Rescue", desc: "Nudge 30m+ unfinished checkouts" },
  { id: "unanswered_requests", label: "Request Rescue", desc: "Escalate 24h+ 0-quote buyer leads" },
] as const;

export default function AutomationControlPanel({
  apiUrl,
  getAuthHeaders,
  onToast,
}: {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  onToast?: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cfg, setCfg] = useState<AutomationConfig | null>(null);
  const [dirty, setDirty] = useState(false);
  const [newBotToken, setNewBotToken] = useState("");
  const [newBrevoKey, setNewBrevoKey] = useState("");
  const [resolvedAdminEmails, setResolvedAdminEmails] = useState<string[]>([]);
  const [cronSecretConfigured, setCronSecretConfigured] = useState(false);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [emailUsage, setEmailUsage] = useState<EmailUsageStats | null>(null);
  const [logs, setLogs] = useState<AutomationRunLog[]>([]);
  const [pendingDrafts, setPendingDrafts] = useState<PendingDraft[]>([]);

  const [showBotGuide, setShowBotGuide] = useState(true);
  const [detectingChat, setDetectingChat] = useState(false);
  const [detectedBotInfo, setDetectedBotInfo] = useState("");
  const [testingChannel, setTestingChannel] = useState<string | null>(null);
  const [runningJob, setRunningJob] = useState<string | null>(null);
  const [draftActionId, setDraftActionId] = useState<number | null>(null);
  const [inlineNotice, setInlineNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const flash = useCallback(
    (kind: "ok" | "err", text: string) => {
      setInlineNotice({ kind, text });
      if (onToast) onToast(text);
    },
    [onToast]
  );

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/admin/automation`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.config) {
        setCfg(data.config);
        setResolvedAdminEmails(Array.isArray(data.resolvedAdminEmails) ? data.resolvedAdminEmails : []);
        setCronSecretConfigured(Boolean(data.cronSecretConfigured));
        setResendConfigured(Boolean(data.resendConfigured));
        if (data.emailUsage) setEmailUsage(data.emailUsage);
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        setPendingDrafts(Array.isArray(data.pendingDrafts) ? data.pendingDrafts : []);
        if (data.config.telegramReady) {
          setShowBotGuide(false);
        }
        setDirty(false);
      } else {
        flash("err", data.error || "Could not load automation settings.");
      }
    } catch {
      flash("err", "Network error loading Automation Control Center.");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, getAuthHeaders, flash]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOverview();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchOverview]);

  const patchCfg = <K extends keyof AutomationConfig>(key: K, value: AutomationConfig[K]) => {
    setCfg((prev) => (prev ? { ...prev, [key]: value } : prev));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!cfg || saving) return;
    setSaving(true);
    setInlineNotice(null);
    try {
      const payload: Record<string, unknown> = { ...cfg };
      if (newBotToken.trim()) {
        payload.telegramBotToken = newBotToken.trim();
      } else {
        delete payload.telegramBotToken;
      }
      if (newBrevoKey.trim()) {
        payload.brevoApiKey = newBrevoKey.trim();
      } else {
        delete payload.brevoApiKey;
      }

      const res = await fetch(`${apiUrl}/admin/automation/config`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.config) {
        setCfg(data.config);
        setNewBotToken("");
        setNewBrevoKey("");
        setDirty(false);
        if (data.config.telegramReady) setShowBotGuide(false);
        flash("ok", "Automation settings saved!");
      } else {
        flash("err", data.error || "Failed to save automation settings.");
      }
    } catch {
      flash("err", "Network error saving automation settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleDetectChatId = async () => {
    setDetectingChat(true);
    setDetectedBotInfo("");
    setInlineNotice(null);
    try {
      const res = await fetch(`${apiUrl}/admin/automation/telegram/detect`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          telegramBotToken: newBotToken.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash("err", data.error || "Could not detect Telegram Chat ID.");
        return;
      }
      if (data.latestChatId) {
        patchCfg("telegramChatId", String(data.latestChatId));
        patchCfg("telegramEnabled", true);
        setDetectedBotInfo(
          `Connected to @${data.botUsername || data.botName || "bot"} — detected Chat ID ${data.latestChatId}! Click "Save Changes" then "Test Telegram".`
        );
        flash("ok", `Detected Telegram Chat ID: ${data.latestChatId}`);
      } else {
        setDetectedBotInfo(
          `Bot @${data.botUsername || "your_bot"} verified! Now open Telegram, send /start to @${
            data.botUsername || "your_bot"
          }, then click Auto-Detect again.`
        );
      }
    } catch {
      flash("err", "Network error checking Telegram Bot API.");
    } finally {
      setDetectingChat(false);
    }
  };

  const handleTestAlert = async (channel: "telegram" | "email" | "both" | "brevo") => {
    if (!cfg || testingChannel) return;
    setTestingChannel(channel);
    setInlineNotice(null);
    try {
      const res = await fetch(`${apiUrl}/admin/automation/test-alert`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          channel,
          telegramBotToken: newBotToken.trim() || undefined,
          telegramChatId: cfg.telegramChatId || undefined,
          adminAlertEmail: cfg.adminAlertEmail || undefined,
          brevoApiKey: newBrevoKey.trim() || undefined,
          brevoSenderEmail: cfg.brevoSenderEmail || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        flash("ok", data.message || "Test alert delivered!");
      } else {
        flash("err", data.message || data.error || "Test alert failed.");
      }
    } catch {
      flash("err", "Network error sending test alert.");
    } finally {
      setTestingChannel(null);
    }
  };

  const handleRunJob = async (jobId: string) => {
    if (runningJob) return;
    setRunningJob(jobId);
    setInlineNotice(null);
    try {
      const res = await fetch(`${apiUrl}/admin/automation/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ job: jobId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        flash("ok", data.message || `Job "${jobId}" completed.`);
        void fetchOverview();
      } else {
        flash("err", data.error || `Failed to run "${jobId}".`);
      }
    } catch {
      flash("err", "Network error triggering automation job.");
    } finally {
      setRunningJob(null);
    }
  };

  const handleDraftAction = async (draftId: number, action: "approve" | "discard") => {
    if (draftActionId) return;
    setDraftActionId(draftId);
    try {
      const url =
        action === "approve"
          ? `${apiUrl}/admin/automation/drafts/${draftId}/approve`
          : `${apiUrl}/admin/automation/drafts/${draftId}`;
      const res = await fetch(url, {
        method: action === "approve" ? "POST" : "DELETE",
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        flash("ok", data.message || (action === "approve" ? "Newsletter sent!" : "Draft discarded."));
        void fetchOverview();
      } else {
        flash("err", data.error || "Draft action failed.");
      }
    } catch {
      flash("err", "Network error updating draft.");
    } finally {
      setDraftActionId(null);
    }
  };

  if (loading || !cfg) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
      </div>
    );
  }

  const activeSwitches = [
    cfg.instantAlertsEnabled,
    cfg.dailyBriefingEnabled,
    cfg.reportAutoQuarantineEnabled,
    cfg.repeatOffenderHoldEnabled,
    cfg.duplicateAdBlockEnabled,
    cfg.ghostAdAutoArchiveEnabled,
    cfg.featuredAutoExpireEnabled,
    cfg.featuredSmartBackfillEnabled,
    cfg.escrowNudgesEnabled,
    cfg.scheduledBlogPublishEnabled,
    cfg.unreadChatRescueEnabled,
    cfg.buyerRequestAutoMatchEnabled,
    cfg.onboardingDripEnabled,
    cfg.weeklySellerDigestEnabled,
    cfg.weeklyDealsDigestEnabled,
    cfg.abandonedEscrowRescueEnabled !== false,
    cfg.unansweredBuyerRequestRescueEnabled !== false,
  ].filter(Boolean).length;

  return (
    <div className="space-y-5">
      {/* Top Banner + Save Bar */}
      <div className="bg-gray-950 text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-black">Platform Automation Control Center</h2>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30">
              Tier 1 Only
            </span>
          </div>
          <p className="text-xs text-gray-300">
            Phase 1 Ops &amp; Safety Auto-Pilot + Phase 2 Growth Engine + Real-Time Telegram Bot Alerts.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchOverview()}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
              dirty
                ? "bg-brand-orange hover:bg-orange-600 text-white shadow-lg ring-2 ring-orange-400/50"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {dirty ? "Save Changes*" : "Save Settings"}
          </button>
        </div>
      </div>

      {/* Live Status Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-3.5">
          <p className="text-[10px] font-black uppercase text-gray-400">Active Automations</p>
          <p className="text-xl font-black text-gray-900 mt-0.5">{activeSwitches} / 17 ON</p>
          <p className="text-[11px] text-emerald-600 font-semibold">Running automatically</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3.5">
          <p className="text-[10px] font-black uppercase text-gray-400">Telegram Bot</p>
          <p
            className={`text-xl font-black mt-0.5 ${
              cfg.telegramReady ? "text-emerald-600" : "text-amber-600"
            }`}
          >
            {cfg.telegramReady ? "Connected" : "Setup Needed"}
          </p>
          <p className="text-[11px] text-gray-500">
            {cfg.telegramReady ? `Chat ID: ${cfg.telegramChatId}` : "100% free phone alerts"}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3.5">
          <p className="text-[10px] font-black uppercase text-gray-400">Today&apos;s Email Quota</p>
          <p
            className={`text-xl font-black mt-0.5 ${
              !resendConfigured
                ? "text-red-600"
                : (emailUsage?.resend_sent || 0) >= cfg.emailDailyLimit * 0.85
                ? "text-amber-600"
                : "text-emerald-600"
            }`}
          >
            {emailUsage?.resend_sent || 0} / {cfg.emailDailyLimit}
          </p>
          <p className="text-[11px] text-gray-500 truncate">
            {cfg.brevoReady
              ? `Brevo Backup ON (${emailUsage?.brevo_sent || 0}/300)`
              : `Shield: ${cfg.emailQuotaShieldEnabled ? `${cfg.emailCriticalReservePct}% reserved` : "OFF"}`}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3.5">
          <p className="text-[10px] font-black uppercase text-gray-400">Newsletter Drafts</p>
          <p className="text-xl font-black text-brand-orange mt-0.5">{pendingDrafts.length}</p>
          <p className="text-[11px] text-gray-500">
            {pendingDrafts.length > 0 ? "Ready for 1-click send" : "No pending drafts"}
          </p>
        </div>
      </div>

      {inlineNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            inlineNotice.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {inlineNotice.kind === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{inlineNotice.text}</span>
        </div>
      )}

      {/* Pending Auto-Generated Weekly Newsletter Drafts (1-Click Approve & Send!) */}
      {pendingDrafts.length > 0 && (
        <div className="bg-orange-50/70 rounded-2xl border border-orange-200 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-orange" />
              Auto-Generated Weekly Newsletter Drafts Ready for Approval
            </h3>
          </div>
          <div className="space-y-2.5">
            {pendingDrafts.map((d) => (
              <div
                key={d.id}
                className="bg-white rounded-xl border border-orange-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-black text-gray-900">{d.subject}</p>
                  <p className="text-[11px] text-gray-500 line-clamp-2">{d.intro_text}</p>
                  <p className="text-[10px] font-bold text-gray-400">
                    {Array.isArray(d.selected_ad_ids) ? `${d.selected_ad_ids.length} curated deals` : "Curated deals"} • Created{" "}
                    {new Date(d.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={draftActionId === d.id}
                    onClick={() => void handleDraftAction(d.id, "approve")}
                    className="px-3.5 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {draftActionId === d.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Approve &amp; Send
                  </button>
                  <button
                    type="button"
                    disabled={draftActionId === d.id}
                    onClick={() => void handleDraftAction(d.id, "discard")}
                    className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                    title="Discard draft"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 1: TELEGRAM BOT & INSTANT ADMIN ALERTS */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">
                Telegram Bot &amp; Instant Admin Alerts
              </h3>
              <p className="text-[11px] text-gray-500">
                Get instant phone pings for escrow disputes, KYC, reports, flagged ads &amp; daily briefings.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.telegramEnabled}
                onChange={(e) => patchCfg("telegramEnabled", e.target.checked)}
                className="w-4 h-4 accent-sky-600"
              />
              Enable Telegram
            </label>
            <label
              className="inline-flex items-center gap-2 text-xs font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg cursor-pointer"
              title="Send admin alerts & morning briefings only to Telegram to save email quota (automatically falls back to email if Telegram fails)"
            >
              <input
                type="checkbox"
                checked={cfg.adminAlertsTelegramOnly}
                onChange={(e) => patchCfg("adminAlertsTelegramOnly", e.target.checked)}
                className="w-3.5 h-3.5 accent-sky-600"
              />
              Telegram-Only Admin Alerts
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.instantAlertsEnabled}
                onChange={(e) => patchCfg("instantAlertsEnabled", e.target.checked)}
                className="w-4 h-4 accent-brand-orange"
              />
              Instant Alerts
            </label>
          </div>
        </div>

        {/* Collapsible 2-Minute BotFather Setup Guide */}
        <div className="rounded-xl border border-sky-200 bg-sky-50/50 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowBotGuide((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs font-black text-sky-900 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-sky-600" />
              2-Minute Free Telegram Bot Setup Guide (@BotFather)
            </span>
            {showBotGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showBotGuide && (
            <ol className="px-4 pb-3.5 text-xs text-sky-950 space-y-1.5 list-decimal list-inside border-t border-sky-200/70 pt-2.5">
              <li>
                Open Telegram and message{" "}
                <a
                  href="https://t.me/BotFather"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-black underline text-sky-700 inline-flex items-center gap-0.5"
                >
                  @BotFather <ExternalLink className="w-3 h-3" />
                </a>
                , send <code className="px-1.5 py-0.5 bg-white rounded border text-[11px]">/newbot</code>, and name it e.g.{" "}
                <strong>Ji Africa Ops Bot</strong>.
              </li>
              <li>
                Copy the HTTP API Token BotFather gives you and paste it into{" "}
                <strong>Telegram Bot Token</strong> below.
              </li>
              <li>
                Tap the link BotFather sends for your new bot and press <strong>Start</strong> (or send{" "}
                <code className="px-1.5 py-0.5 bg-white rounded border text-[11px]">/start</code> — you can also add the bot to an Admin Telegram group!).
              </li>
              <li>
                Click <strong>Auto-Detect Chat ID</strong> below, click <strong>Save Changes</strong>, and click{" "}
                <strong>Test Telegram</strong> to verify your phone buzzes!
              </li>
            </ol>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase mb-1">
              <span>Telegram Bot Token</span>
              {cfg.hasTelegramBotToken && (
                <span className="text-[10px] font-black text-emerald-600 normal-case">
                  Saved ({cfg.telegramBotTokenMasked})
                </span>
              )}
            </label>
            <input
              type="password"
              value={newBotToken}
              onChange={(e) => {
                setNewBotToken(e.target.value);
                setDirty(true);
              }}
              placeholder={
                cfg.hasTelegramBotToken
                  ? "Leave blank to keep saved token"
                  : "123456789:AAH..."
              }
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase mb-1">
              <span>Telegram Chat / Group ID</span>
              <button
                type="button"
                disabled={detectingChat}
                onClick={() => void handleDetectChatId()}
                className="text-[10px] font-black text-sky-600 hover:underline normal-case inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {detectingChat && <Loader2 className="w-3 h-3 animate-spin" />}
                Auto-Detect Chat ID
              </button>
            </label>
            <input
              type="text"
              value={cfg.telegramChatId}
              onChange={(e) => patchCfg("telegramChatId", e.target.value)}
              placeholder="e.g. 582910432 or -100123456"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
              Admin Alert Email (Optional Override)
            </label>
            <input
              type="email"
              value={cfg.adminAlertEmail}
              onChange={(e) => patchCfg("adminAlertEmail", e.target.value)}
              placeholder={resolvedAdminEmails[0] || "Defaults to Super Admin email"}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-orange"
            />
          </div>
        </div>

        {detectedBotInfo && (
          <p className="text-xs font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
            {detectedBotInfo}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(testingChannel)}
            onClick={() => void handleTestAlert("telegram")}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {testingChannel === "telegram" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Test Telegram
          </button>
          <button
            type="button"
            disabled={Boolean(testingChannel)}
            onClick={() => void handleTestAlert("email")}
            className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {testingChannel === "email" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
            Test Email
          </button>
          <button
            type="button"
            disabled={Boolean(testingChannel)}
            onClick={() => void handleTestAlert("both")}
            className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-brand-orange text-gray-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Bell className="w-3.5 h-3.5 text-brand-orange" />
            Test Both Channels
          </button>
        </div>

        {/* Per-Event Instant Alert Toggles */}
        <div className="pt-2 border-t border-gray-100">
          <p className="text-[10.5px] font-black uppercase text-gray-400 mb-2">
            Send Instant Alerts When:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {(
              [
                ["alertOnEscrowDispute", "Escrow Dispute Opened"],
                ["alertOnEscrowPayoutReady", "Escrow Payout Ready"],
                ["alertOnFlaggedAd", "Sensitive / Flagged Ad"],
                ["alertOnAdOrChatReport", "Ad or Chat Report"],
                ["alertOnKycSubmission", "New Seller KYC"],
                ["alertOnFeaturedCollab", "Featured Collab Request"],
                ["alertOnContactMessage", "Contact Us Message"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-bold text-gray-800 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={cfg[key]}
                  onChange={(e) => patchCfg(key, e.target.checked)}
                  className="w-3.5 h-3.5 accent-brand-orange"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 1B: EMAIL QUOTA SHIELD & FREE BACKUP PROVIDER (BREVO +300/DAY) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">
                Email Quota Shield &amp; Backup Failover (Resend + Free Brevo)
              </h3>
              <p className="text-[11px] text-gray-500">
                Protects email verification codes, password resets &amp; escrow alerts from ever being blocked by daily limits.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.emailQuotaShieldEnabled}
              onChange={(e) => patchCfg("emailQuotaShieldEnabled", e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            Quota Shield Active
          </label>
        </div>

        {/* Live Daily Usage Progress Bar */}
        {(() => {
          const resendSent = emailUsage?.resend_sent || 0;
          const pct = Math.min(100, Math.round((resendSent / Math.max(1, cfg.emailDailyLimit)) * 100));
          const marketingBudget = Math.max(
            0,
            cfg.emailDailyLimit - Math.ceil((cfg.emailDailyLimit * cfg.emailCriticalReservePct) / 100)
          );
          return (
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-black text-gray-900">
                  Today&apos;s Resend Usage ({emailUsage?.usage_date || "UTC"}): {resendSent} / {cfg.emailDailyLimit} ({pct}%)
                </span>
                <span className="text-[11px] font-bold text-emerald-700">
                  {cfg.emailDailyLimit - marketingBudget} slots strictly reserved for Verification, Password Reset &amp; Escrow
                </span>
              </div>
              <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    pct >= 85 ? "bg-red-500" : pct >= 60 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-600">
                <span>Critical (Auth/Escrow): <strong>{emailUsage?.critical_sent || 0}</strong></span>
                <span>Standard (Chat/Alerts): <strong>{emailUsage?.standard_sent || 0}</strong></span>
                <span>Marketing/Digests: <strong>{emailUsage?.marketing_sent || 0}</strong></span>
                <span>Via Brevo Backup: <strong>{emailUsage?.brevo_sent || 0}</strong></span>
                {(emailUsage?.throttled_count || 0) > 0 && (
                  <span className="text-amber-700 font-bold">
                    Paused by Shield: {emailUsage?.throttled_count}
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
              Resend Daily Limit (Free = 100 | Pro = 50000)
            </label>
            <input
              type="number"
              min={20}
              max={500000}
              value={cfg.emailDailyLimit}
              onChange={(e) => patchCfg("emailDailyLimit", Number(e.target.value) || 100)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
              Reserved for Critical Auth &amp; Escrow (%)
            </label>
            <input
              type="number"
              min={10}
              max={80}
              value={cfg.emailCriticalReservePct}
              onChange={(e) => patchCfg("emailCriticalReservePct", Number(e.target.value) || 40)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Free Brevo Backup Provider (+300 emails/day) */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black text-emerald-950">
                Optional Free Backup Email Provider: Brevo (+300 emails/day Free)
              </p>
              <p className="text-[11px] text-emerald-800/80">
                Sign up free at brevo.com → SMTP &amp; API → API Keys. Automatically catches overflow if Resend hits its daily cap, or handles all marketing newsletters!
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-black text-emerald-900 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={cfg.brevoEnabled}
                onChange={(e) => patchCfg("brevoEnabled", e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              Enable Brevo
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="flex items-center justify-between text-[11px] font-bold text-gray-600 uppercase mb-1">
                <span>Brevo API Key</span>
                {cfg.hasBrevoApiKey && (
                  <span className="text-[10px] font-black text-emerald-700 normal-case">
                    Saved ({cfg.brevoApiKeyMasked})
                  </span>
                )}
              </label>
              <input
                type="password"
                value={newBrevoKey}
                onChange={(e) => {
                  setNewBrevoKey(e.target.value);
                  setDirty(true);
                }}
                placeholder={cfg.hasBrevoApiKey ? "Leave blank to keep saved key" : "xkeysib-..."}
                className="w-full px-3 py-2 border border-gray-200 bg-white rounded-xl text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                Brevo Verified Sender Email
              </label>
              <input
                type="text"
                value={cfg.brevoSenderEmail}
                onChange={(e) => patchCfg("brevoSenderEmail", e.target.value)}
                placeholder="ji.africa <noreply@ji.africa>"
                className="w-full px-3 py-2 border border-gray-200 bg-white rounded-xl text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                Routing Strategy
              </label>
              <select
                value={cfg.brevoRoutingMode}
                onChange={(e) =>
                  patchCfg("brevoRoutingMode", e.target.value as "fallback" | "marketing")
                }
                className="w-full px-3 py-2 border border-gray-200 bg-white rounded-xl text-xs font-bold outline-none focus:border-emerald-500"
              >
                <option value="fallback">Auto-Failover (Backup when Resend hits limit)</option>
                <option value="marketing">Split Marketing to Brevo (400/day combined!)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(testingChannel)}
              onClick={() => void handleTestAlert("brevo")}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {testingChannel === "brevo" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              Test Brevo Backup
            </button>
            <span className="text-[11px] text-emerald-900/75">
              Tip: Signup Welcome &amp; Verification are now combined into 1 email (cuts signup quota usage by 50%).
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 2: PHASE 1 — OPERATIONS & SAFETY AUTO-PILOT */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3">
        <div className="border-b border-gray-100 pb-2.5">
          <h3 className="text-sm font-black text-gray-900">
            Phase 1 — Operations, Trust &amp; Safety Auto-Pilot
          </h3>
          <p className="text-[11px] text-gray-500">
            Keep fraud out, ghost ads clean, escrows moving on time, and scheduled content publishing automatically.
          </p>
        </div>

        <div className="divide-y divide-gray-100">
          {/* Daily Morning Briefing */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.dailyBriefingEnabled}
                onChange={(e) => patchCfg("dailyBriefingEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Daily Morning Briefing (Telegram + Email)</p>
                <p className="text-[11px] text-gray-500">
                  Daily summary of new users, new ads, pending queues, disputes &amp; top zero-result searches.
                </p>
              </div>
            </label>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Hour (WAT):</span>
              <select
                value={cfg.dailyBriefingHourWat}
                onChange={(e) => patchCfg("dailyBriefingHourWat", Number(e.target.value))}
                className="px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold bg-white"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}:00 WAT
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Report Auto-Quarantine */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.reportAutoQuarantineEnabled}
                onChange={(e) => patchCfg("reportAutoQuarantineEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Auto-Quarantine Reported Ads</p>
                <p className="text-[11px] text-gray-500">
                  Automatically hide an ad (`Flagged`) and alert admins once unique buyer reports reach threshold.
                </p>
              </div>
            </label>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Reports:</span>
              <input
                type="number"
                min={2}
                max={20}
                value={cfg.reportAutoQuarantineThreshold}
                onChange={(e) => patchCfg("reportAutoQuarantineThreshold", Number(e.target.value) || 3)}
                className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
            </div>
          </div>

          {/* Repeat-Offender Auto-Hold */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.repeatOffenderHoldEnabled}
                onChange={(e) => patchCfg("repeatOffenderHoldEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Repeat-Offender Auto-Probation</p>
                <p className="text-[11px] text-gray-500">
                  Auto-hold new ads in moderation queue for accounts with prior flagged/rejected ads or reports.
                </p>
              </div>
            </label>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Strikes:</span>
              <input
                type="number"
                min={2}
                max={15}
                value={cfg.repeatOffenderThreshold}
                onChange={(e) => patchCfg("repeatOffenderThreshold", Number(e.target.value) || 3)}
                className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
            </div>
          </div>

          {/* Duplicate Ad Guard */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.duplicateAdBlockEnabled}
                onChange={(e) => patchCfg("duplicateAdBlockEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Duplicate Ad Spam Blocker</p>
                <p className="text-[11px] text-gray-500">
                  Prevent non-staff sellers from reposting the exact same title &amp; price repeatedly.
                </p>
              </div>
            </label>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Window:</span>
              <input
                type="number"
                min={6}
                max={168}
                value={cfg.duplicateAdWindowHours}
                onChange={(e) => patchCfg("duplicateAdWindowHours", Number(e.target.value) || 48)}
                className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
              <span className="text-gray-400">hrs</span>
            </div>
          </div>

          {/* Ghost Ad Auto-Archive */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.ghostAdAutoArchiveEnabled}
                onChange={(e) => patchCfg("ghostAdAutoArchiveEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Ghost-Listing Auto-Pause (1-Click Relist)</p>
                <p className="text-[11px] text-gray-500">
                  Email seller warning before auto-pausing untouched old ads so buyers never call dead numbers.
                </p>
              </div>
            </label>
            <div className="flex items-center gap-2 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Warn:</span>
              <input
                type="number"
                min={30}
                max={180}
                value={cfg.ghostAdRemindDays}
                onChange={(e) => patchCfg("ghostAdRemindDays", Number(e.target.value) || 75)}
                className="w-14 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
              <span className="text-gray-500 font-semibold">Pause:</span>
              <input
                type="number"
                min={45}
                max={365}
                value={cfg.ghostAdArchiveDays}
                onChange={(e) => patchCfg("ghostAdArchiveDays", Number(e.target.value) || 90)}
                className="w-14 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
              <span className="text-gray-400">days</span>
            </div>
          </div>

          {/* Featured Auto-Expiry & Smart Backfill */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1.5">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.featuredAutoExpireEnabled}
                  onChange={(e) => patchCfg("featuredAutoExpireEnabled", e.target.checked)}
                  className="w-4 h-4 accent-brand-orange"
                />
                <span className="text-xs font-black text-gray-900">
                  Featured Ads Auto-Expiry &amp; Seller Wrap-Up Email
                </span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.featuredSmartBackfillEnabled}
                  onChange={(e) => patchCfg("featuredSmartBackfillEnabled", e.target.checked)}
                  className="w-4 h-4 accent-brand-orange"
                />
                <span className="text-xs font-bold text-gray-700">
                  Smart Verified Backfill (auto-fill empty Featured slots with top verified listings)
                </span>
              </label>
            </div>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Min slots:</span>
              <input
                type="number"
                min={4}
                max={20}
                value={cfg.featuredMinCount}
                onChange={(e) => patchCfg("featuredMinCount", Number(e.target.value) || 8)}
                className="w-14 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
            </div>
          </div>

          {/* Escrow SLA Nudges & Scheduled Blog Publishing */}
          <div className="py-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.escrowNudgesEnabled}
                onChange={(e) => patchCfg("escrowNudgesEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">JI Trust Escrow SLA Nudges</p>
                <p className="text-[11px] text-gray-500">
                  Auto-remind sellers at 24h/48h unshipped, buyers at 24h/60h delivered, &amp; escalate 24h+ disputes.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.scheduledBlogPublishEnabled}
                onChange={(e) => patchCfg("scheduledBlogPublishEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Scheduled Blog Auto-Publisher</p>
                <p className="text-[11px] text-gray-500">
                  Automatically publish queued articles when their scheduled date &amp; time arrives.
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* SECTION 3: PHASE 2 — GROWTH & CONVERSION ENGINE */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3">
        <div className="border-b border-gray-100 pb-2.5">
          <h3 className="text-sm font-black text-gray-900">
            Phase 2 — Growth, Retention &amp; Marketing Engine
          </h3>
          <p className="text-[11px] text-gray-500">
            Convert marketing traffic into active sellers and repeat buyers automatically via Resend.
          </p>
        </div>

        <div className="divide-y divide-gray-100">
          {/* Unread Chat Rescue */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.unreadChatRescueEnabled}
                onChange={(e) => patchCfg("unreadChatRescueEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Unread Chat Rescue Emails</p>
                <p className="text-[11px] text-gray-500">
                  Email buyers/sellers when a message sits unread (max 1 rescue per thread every 6h).
                </p>
              </div>
            </label>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">After:</span>
              <input
                type="number"
                min={5}
                max={120}
                value={cfg.unreadChatRescueMinutes}
                onChange={(e) => patchCfg("unreadChatRescueMinutes", Number(e.target.value) || 15)}
                className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold text-center"
              />
              <span className="text-gray-400">mins</span>
            </div>
          </div>

          {/* Buyer Request Auto-Match & Onboarding Drip */}
          <div className="py-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.buyerRequestAutoMatchEnabled}
                onChange={(e) => patchCfg("buyerRequestAutoMatchEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Buyer Request Auto-Matching</p>
                <p className="text-[11px] text-gray-500">
                  Instantly alert matching verified &amp; category sellers whenever a buyer posts a Request Item.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.onboardingDripEnabled}
                onChange={(e) => patchCfg("onboardingDripEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Automated Onboarding Drip (Day 0 / 2 / 7)</p>
                <p className="text-[11px] text-gray-500">
                  Welcome email on signup, Day 2 first-ad/flyer prompt, and Day 7 KYC verification nudge.
                </p>
              </div>
            </label>
          </div>

          {/* Weekly Seller Digest */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.weeklySellerDigestEnabled}
                onChange={(e) => patchCfg("weeklySellerDigestEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Weekly Seller Performance Digest</p>
                <p className="text-[11px] text-gray-500">
                  Email active sellers their views, wishlist saves &amp; a 1-tap WhatsApp Flyer link.
                </p>
              </div>
            </label>
            <div className="flex items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <span className="text-gray-500 font-semibold">Day:</span>
              <select
                value={cfg.weeklySellerDigestDay}
                onChange={(e) => patchCfg("weeklySellerDigestDay", Number(e.target.value))}
                className="px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold bg-white"
              >
                {WEEKDAYS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Weekly Hot Deals Newsletter */}
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.weeklyDealsDigestEnabled}
                onChange={(e) => patchCfg("weeklyDealsDigestEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Weekly &ldquo;Hot Deals&rdquo; Newsletter</p>
                <p className="text-[11px] text-gray-500">
                  Auto-curates top 6 featured/trending ads + latest blog guide every week.
                </p>
              </div>
            </label>
            <div className="flex flex-wrap items-center gap-1.5 text-xs shrink-0 pl-6 sm:pl-0">
              <select
                value={cfg.weeklyDealsDigestDay}
                onChange={(e) => patchCfg("weeklyDealsDigestDay", Number(e.target.value))}
                className="px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold bg-white"
              >
                {WEEKDAYS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
              <select
                value={cfg.weeklyDealsDigestMode}
                onChange={(e) =>
                  patchCfg("weeklyDealsDigestMode", e.target.value as "draft" | "auto_send")
                }
                className="px-2 py-1 border border-gray-200 rounded-lg text-xs font-bold bg-white"
              >
                <option value="draft">Draft for 1-Click Approval</option>
                <option value="auto_send">Auto-Send Automatically</option>
              </select>
            </div>
          </div>
          {/* Abandoned Escrow Rescue & Unanswered Buyer Request 24h Escalation */}
          <div className="py-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.abandonedEscrowRescueEnabled !== false}
                onChange={(e) => patchCfg("abandonedEscrowRescueEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Abandoned JI Trust Checkout Rescue</p>
                <p className="text-[11px] text-gray-500">
                  Send 1 helpful reminder after 30 mins when a buyer starts JI Trust checkout but doesn&apos;t finish payment.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.unansweredBuyerRequestRescueEnabled !== false}
                onChange={(e) => patchCfg("unansweredBuyerRequestRescueEnabled", e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-brand-orange"
              />
              <div>
                <p className="text-xs font-black text-gray-900">Unanswered Buyer Request 24h Rescue</p>
                <p className="text-[11px] text-gray-500">
                  Re-nudge verified sellers &amp; ping Admin Telegram if a Buyer Request has 0 quotes after 24 hours.
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* SECTION 4: MANUAL RUN TRIGGERS + EXTERNAL CRON TIP + RUN LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3">
          <div>
            <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
              <Play className="w-4 h-4 text-brand-orange" /> Run Any Automation Now
            </h3>
            <p className="text-[11px] text-gray-500">
              Test or trigger any job manually right away.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
            {MANUAL_JOBS.map((j) => (
              <button
                key={j.id}
                type="button"
                disabled={Boolean(runningJob)}
                onClick={() => void handleRunJob(j.id)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-gray-200 hover:border-brand-orange hover:bg-orange-50/40 text-left transition cursor-pointer disabled:opacity-50"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-gray-900 truncate">{j.label}</p>
                  <p className="text-[10.5px] text-gray-500 truncate">{j.desc}</p>
                </div>
                {runningJob === j.id ? (
                  <Loader2 className="w-4 h-4 animate-spin text-brand-orange shrink-0" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                )}
              </button>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-[11px] text-gray-600 space-y-1">
            <p className="font-black text-gray-800 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-brand-orange" /> External Free Cron (Optional Reliability Boost)
            </p>
            <p>
              Status:{" "}
              <strong className={cronSecretConfigured ? "text-emerald-700" : "text-amber-700"}>
                {cronSecretConfigured ? "CRON_SECRET configured on Render" : "Add CRON_SECRET env var on Render"}
              </strong>
            </p>
            <p className="text-[10.5px] leading-relaxed">
              Point free <strong>cron-job.org</strong> to{" "}
              <code className="bg-white px-1 py-0.5 rounded border text-[10px]">
                POST {apiUrl}/internal/housekeeping
              </code>{" "}
              with header <code className="bg-white px-1 py-0.5 rounded border text-[10px]">x-cron-secret</code> every 6–24 hours for guaranteed execution across Render restarts without keeping Neon awake.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-gray-900">Recent Automation Runs</h3>
              <p className="text-[11px] text-gray-500">Latest 30 automated &amp; manual executions.</p>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-400">
              No automation runs logged yet. Click &ldquo;Full Housekeeping&rdquo; or &ldquo;Daily Briefing&rdquo; to run your first cycle!
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[480px] overflow-y-auto pr-1">
              {logs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                          log.status === "error"
                            ? "bg-red-100 text-red-700"
                            : log.status === "warning"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="text-xs font-extrabold text-gray-900">{log.job_name}</span>
                      <span className="text-[10px] text-gray-400">
                        ({log.triggered_by} • {log.duration_ms}ms)
                      </span>
                    </div>
                    <p className="text-[11.5px] text-gray-600">{log.summary}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
