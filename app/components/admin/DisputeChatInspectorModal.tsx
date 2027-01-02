"use client";
import { API_BASE } from "@/app/lib/api";

import { useState } from "react";
import Link from "next/link";
import {
  X,
  ShieldAlert,
  Lock,
  Loader2,
  MessageSquare,
  BadgeCheck,
  ExternalLink,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { getAdPath } from "../../lib/adUrl";

export interface DisputeChatTarget {
  mode: "thread" | "lookup";
  threadId?: number | null;
  adId?: number | null;
  buyerId?: number | null;
  sellerId?: number | null;
  contextType: "escrow_dispute" | "chat_report" | "chat_quote";
  contextRef: string;
  title: string;
  subtitle?: string;
  defaultReason?: string;
}

interface TranscriptThread {
  id: number;
  ad_id: number;
  buyer_id: number;
  seller_id: number;
  ad_title?: string | null;
  ad_slug?: string | null;
  ad_price?: number | string | null;
  buyer_name?: string | null;
  buyer_email?: string | null;
  buyer_phone?: string | null;
  buyer_verified?: boolean;
  seller_name?: string | null;
  seller_shop_name?: string | null;
  seller_email?: string | null;
  seller_phone?: string | null;
  seller_verified?: boolean;
}

interface TranscriptMessage {
  id: number;
  thread_id: number;
  sender_id: number;
  message_type?: string | null;
  body?: string | null;
  attachment_url?: string | null;
  quote_id?: number | null;
  is_read?: boolean;
  created_at: string;
  sender_name?: string | null;
  sender_shop_name?: string | null;
}

interface TranscriptQuote {
  id: number;
  unit_price?: number | string;
  quantity?: number;
  total_amount?: number | string;
  specifications?: string | null;
  description?: string | null;
  status?: string | null;
  escrow_reference?: string | null;
  created_at?: string;
}

interface TranscriptResponse {
  found: boolean;
  read_only?: boolean;
  audit_logged?: boolean;
  inspected_at?: string;
  message?: string;
  error?: string;
  thread?: TranscriptThread;
  messages?: TranscriptMessage[];
  quotes?: TranscriptQuote[];
}

interface DisputeChatInspectorModalProps {
  target: DisputeChatTarget | null;
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  onClose: () => void;
}

const QUICK_REASONS = [
  "JI Trust Escrow dispute mediation",
  "Investigating buyer/seller chat safety report",
  "Verifying agreed custom quote & delivery terms",
  "Investigating suspected scam or policy violation",
];

function resolveAttachmentUrl(url: string | null | undefined): string {
  if (!url) return "";
  return url.startsWith("http")
    ? url
    : `${API_BASE}${url}`;
}

export default function DisputeChatInspectorModal({
  target,
  apiUrl,
  getAuthHeaders,
  onClose,
}: DisputeChatInspectorModalProps) {
  if (!target) return null;
  const modalKey = `${target.contextType}:${target.contextRef}:${target.threadId ?? ""}:${target.buyerId ?? ""}:${target.sellerId ?? ""}`;
  return (
    <DisputeChatInspectorDialog
      key={modalKey}
      target={target}
      apiUrl={apiUrl}
      getAuthHeaders={getAuthHeaders}
      onClose={onClose}
    />
  );
}

function DisputeChatInspectorDialog({
  target,
  apiUrl,
  getAuthHeaders,
  onClose,
}: {
  target: DisputeChatTarget;
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  onClose: () => void;
}) {
  const [reason, setReason] = useState(target.defaultReason || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<TranscriptResponse | null>(null);

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = reason.trim();
    if (cleanReason.length < 6) {
      setError("Please enter a clear investigation reason (at least 6 characters).");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        reason: cleanReason,
        context_type: target.contextType,
        context_ref: target.contextRef,
      });

      let endpoint = "";
      if (target.threadId && Number(target.threadId) > 0) {
        endpoint = `${apiUrl}/chat/admin/threads/${Number(target.threadId)}/transcript?${params.toString()}`;
      } else {
        if (target.adId) params.set("ad_id", String(target.adId));
        if (target.buyerId) params.set("buyer_id", String(target.buyerId));
        if (target.sellerId) params.set("seller_id", String(target.sellerId));
        endpoint = `${apiUrl}/chat/admin/lookup-transcript?${params.toString()}`;
      }

      const res = await fetch(endpoint, { headers: getAuthHeaders() });
      const json = (await res.json().catch(() => ({}))) as TranscriptResponse;
      if (!res.ok) {
        setError(json.error || "Unable to load audited chat transcript.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading chat transcript. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const quoteMap = new Map<number, TranscriptQuote>();
  for (const q of data?.quotes || []) {
    quoteMap.set(Number(q.id), q);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-gray-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-gray-200">
        {/* Top Bar */}
        <div className="px-5 py-4 bg-gray-950 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-black uppercase tracking-wide">
                <Lock className="w-3 h-3" /> Read-Only Audited View
              </span>
              <span className="text-[11px] font-mono text-gray-300 truncate">
                {target.contextRef}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-white mt-1 truncate">
              {target.title}
            </h3>
            {target.subtitle && (
              <p className="text-[11px] text-gray-300 truncate">{target.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispute chat inspector"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Audit Reason Gate */}
        {!data && (
          <form onSubmit={handleInspect} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 space-y-1 leading-relaxed">
                <p className="font-black">Privacy &amp; Audit Accountability Notice</p>
                <p>
                  Only <strong>Super Admin (Tier 1)</strong> and <strong>Operations Admin (Tier 2)</strong> can inspect private buyer–seller chat transcripts for dispute mediation or safety enforcement. Your name, timestamp, thread ID, and reason will be permanently recorded in the <strong>Admin Audit Log</strong>. User read receipts will not be altered.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-black uppercase tracking-wide text-gray-600">
                Quick-Pick Investigation Reason
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      reason === preset
                        ? "bg-brand-orange text-white border-brand-orange"
                        : "bg-gray-50 hover:bg-orange-50 text-gray-700 border-gray-200"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wide text-gray-600 mb-1.5">
                Audit Log Reason (Required) *
              </label>
              <textarea
                rows={2}
                required
                minLength={6}
                maxLength={240}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State why you are opening this conversation (e.g. Reviewing delivery agreement for Escrow dispute #...)"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs outline-none focus:border-brand-orange"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || reason.trim().length < 6}
                className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-brand-orange text-white text-xs font-black inline-flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
                Log Audit &amp; Load Transcript
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Audited Transcript View */}
        {data && !data.found && (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h4 className="font-black text-gray-900 text-sm">
                No In-App Chat Thread Found
              </h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                {data.message ||
                  "No in-app conversation exists between this buyer and seller. They may have negotiated via WhatsApp or completed checkout directly."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        )}

        {data && data.found && data.thread && (
          <>
            {/* Participants & Ad Context Strip */}
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs shrink-0">
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80">
                <p className="text-[10px] font-black uppercase text-blue-700">Buyer</p>
                <p className="font-bold text-gray-900 flex items-center gap-1 truncate mt-0.5">
                  {data.thread.buyer_name || `User #${data.thread.buyer_id}`}
                  {data.thread.buyer_verified && (
                    <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  )}
                </p>
                <p className="text-[11px] text-gray-600 truncate">
                  {data.thread.buyer_phone || data.thread.buyer_email || "—"}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/80">
                <p className="text-[10px] font-black uppercase text-brand-orange">Seller</p>
                <p className="font-bold text-gray-900 flex items-center gap-1 truncate mt-0.5">
                  {data.thread.seller_shop_name ||
                    data.thread.seller_name ||
                    `User #${data.thread.seller_id}`}
                  {data.thread.seller_verified && (
                    <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  )}
                </p>
                <p className="text-[11px] text-gray-600 truncate">
                  {data.thread.seller_phone || data.thread.seller_email || "—"}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-500">
                    Thread #{data.thread.id} • {(data.messages || []).length} msg(s)
                  </p>
                  <p className="font-bold text-gray-900 truncate mt-0.5">
                    {data.thread.ad_title || `Ad #${data.thread.ad_id}`}
                  </p>
                </div>
                {data.thread.ad_id ? (
                  <Link
                    href={getAdPath({
                      id: data.thread.ad_id,
                      slug: data.thread.ad_slug || undefined,
                    })}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-orange hover:underline mt-1"
                  >
                    Open Listing <ExternalLink className="w-3 h-3" />
                  </Link>
                ) : null}
              </div>
            </div>

            {/* Linked Custom Quotes Summary (if any) */}
            {Array.isArray(data.quotes) && data.quotes.length > 0 && (
              <div className="px-5 py-2.5 bg-emerald-50/60 border-b border-emerald-200/80 flex flex-wrap items-center gap-2 text-[11px] shrink-0">
                <span className="font-black text-emerald-900 inline-flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> In-Chat Quotes ({data.quotes.length}):
                </span>
                {data.quotes.map((q) => (
                  <span
                    key={q.id}
                    className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-900 font-bold"
                  >
                    #{q.id} • ₦{Number(q.total_amount || 0).toLocaleString("en-NG")} ({q.status})
                  </span>
                ))}
              </div>
            )}

            {/* Chronological Read-Only Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-gray-50/60">
              {(data.messages || []).length === 0 ? (
                <p className="text-center text-xs text-gray-500 py-8">
                  This conversation thread has no messages yet.
                </p>
              ) : (
                (data.messages || []).map((msg) => {
                  const isSystem = msg.message_type === "system";
                  const isBuyer = Number(msg.sender_id) === Number(data.thread?.buyer_id);
                  const linkedQuote = msg.quote_id ? quoteMap.get(Number(msg.quote_id)) : null;
                  const attachHref = resolveAttachmentUrl(msg.attachment_url);

                  if (isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-md px-3.5 py-1.5 rounded-full bg-gray-200/80 text-gray-700 text-[11px] font-semibold text-center">
                          {msg.body}
                          <span className="ml-2 text-[10px] text-gray-500">
                            • {new Date(msg.created_at).toLocaleString("en-GB")}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isBuyer ? "items-start" : "items-end"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-3.5 border text-xs space-y-2 shadow-2xs ${
                          isBuyer
                            ? "bg-white border-blue-200 text-gray-900 rounded-tl-sm"
                            : "bg-orange-50/80 border-orange-200 text-gray-900 rounded-tr-sm"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`text-[10px] font-black uppercase ${
                              isBuyer ? "text-blue-700" : "text-brand-orange"
                            }`}
                          >
                            {isBuyer ? "BUYER" : "SELLER"} •{" "}
                            {msg.sender_shop_name || msg.sender_name || `User #${msg.sender_id}`}
                          </span>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {new Date(msg.created_at).toLocaleString("en-GB")}
                          </span>
                        </div>

                        {attachHref && (
                          <a
                            href={attachHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={attachHref}
                              alt="Chat attachment"
                              className="max-h-56 rounded-xl object-contain border border-gray-200 bg-white"
                            />
                          </a>
                        )}

                        {msg.body && (
                          <p className="whitespace-pre-wrap leading-relaxed text-gray-800">
                            {msg.body}
                          </p>
                        )}

                        {linkedQuote && (
                          <div className="p-2.5 rounded-xl bg-white border border-orange-200 text-[11px] space-y-0.5">
                            <p className="font-black text-brand-orange">
                              Custom Quote #{linkedQuote.id}: ₦
                              {Number(linkedQuote.total_amount || 0).toLocaleString("en-NG")} (
                              {linkedQuote.quantity || 1} × ₦
                              {Number(linkedQuote.unit_price || 0).toLocaleString("en-NG")})
                            </p>
                            {linkedQuote.specifications && (
                              <p className="text-gray-700">
                                <strong>Specs:</strong> {linkedQuote.specifications}
                              </p>
                            )}
                            {linkedQuote.description && (
                              <p className="text-gray-700">
                                <strong>Terms:</strong> {linkedQuote.description}
                              </p>
                            )}
                            <p className="text-[10px] font-bold uppercase text-gray-500">
                              Status: {linkedQuote.status}
                              {linkedQuote.escrow_reference
                                ? ` • Escrow: ${linkedQuote.escrow_reference}`
                                : ""}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-white border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Access logged to Admin Audit Trail • Read-only mode
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
