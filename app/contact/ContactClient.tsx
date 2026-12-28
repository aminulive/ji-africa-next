"use client";

import { useState } from "react";
import {
  Mail,
  MapPin,
  Phone,
  Clock,
  Send,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";
import { useSiteCms } from "../components/SiteCmsProvider";
import { CmsPageRecord, sanitizeCmsHtmlClient } from "../lib/cms";
import TurnstileWidget, { useTurnstileSiteKey } from "../components/TurnstileWidget";

const API_URL = "https://ji-africa-backend.onrender.com/api";

export default function ContactClient({ page }: { page: CmsPageRecord | null }) {
  const { cms } = useSiteCms();
  const topics =
    cms.contact.topics && cms.contact.topics.length > 0
      ? cms.contact.topics
      : [
          "General Support",
          "Seller KYC Verification",
          "Featured Collaborations",
          "JI Trust Escrow Support",
          "Safety & Fraud Report",
        ];

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    subject: topics[0] || "General Support",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const { configured: turnstileConfigured } = useTurnstileSiteKey();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (turnstileConfigured && !turnstileToken) {
      setError("Please complete the quick security check before sending your message.");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmitted(true);
        setTurnstileToken("");
        setTurnstileResetKey((k) => k + 1);
        setForm({
          full_name: "",
          email: "",
          subject: topics[0] || "General Support",
          message: "",
        });
      } else {
        setTurnstileToken("");
        setTurnstileResetKey((k) => k + 1);
        setError(data.error || "Could not send message.");
      }
    } catch {
      setTurnstileToken("");
      setTurnstileResetKey((k) => k + 1);
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-16 space-y-6">
      <div className="bg-gray-900 text-white rounded-2xl p-7 md:p-10">
        <span className="inline-flex items-center gap-1.5 bg-brand-orange/20 text-brand-orange px-3 py-1 rounded-full text-xs font-bold mb-3">
          <ShieldCheck className="w-3.5 h-3.5" /> {page?.badge || "Help & Support Center"}
        </span>
        <h1 className="text-2xl md:text-3xl font-black">
          {page?.title || "Contact ji.africa Support"}
        </h1>
        <p className="text-sm text-gray-300 mt-2 max-w-xl">
          {page?.subtitle ||
            "Have questions about seller verification, JI Trust Escrow, Featured Collaborations, or reporting a suspicious listing? Send us a direct message below."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-4">
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm space-y-3.5">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs text-gray-900 dark:text-white uppercase">Headquarters</p>
                <p className="text-xs text-gray-600 dark:text-neutral-300 mt-0.5">
                  {cms.contact.headquarters}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs text-gray-900 dark:text-white uppercase">Email Support</p>
                <a
                  href={`mailto:${cms.contact.supportEmail}`}
                  className="text-xs text-brand-orange hover:underline mt-0.5 block"
                >
                  {cms.contact.supportEmail}
                </a>
              </div>
            </div>

            {cms.contact.supportPhone && (
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-xs text-gray-900 dark:text-white uppercase">Phone Support</p>
                  <p className="text-xs text-gray-600 dark:text-neutral-300 mt-0.5">
                    {cms.contact.supportPhone}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs text-gray-900 dark:text-white uppercase">Operating Hours</p>
                <p className="text-xs text-gray-600 dark:text-neutral-300 mt-0.5">
                  {cms.contact.operatingHours}
                </p>
              </div>
            </div>

            {cms.contact.whatsappUrl && (
              <a
                href={cms.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#1fb85a] text-white rounded-xl text-xs font-black transition"
              >
                <MessageCircle className="w-4 h-4" /> Chat Support on WhatsApp
              </a>
            )}
          </div>

          {page?.content && (
            <div
              className="bg-orange-50/70 dark:bg-neutral-900 p-4 rounded-2xl border border-orange-200/80 dark:border-neutral-800 text-xs text-gray-700 dark:text-neutral-300 leading-relaxed [&_p]:mb-2 last:[&_p]:mb-0"
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtmlClient(page.content) }}
            />
          )}
        </div>

        <div className="md:col-span-2 bg-white dark:bg-neutral-900 p-6 md:p-7 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-black text-gray-900 dark:text-white">Message Received</h2>
              <p className="text-xs text-gray-600 dark:text-neutral-300 max-w-md mx-auto">
                Thank you for contacting ji.africa. Our support team has logged your ticket and will reply to your email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-black text-gray-900 dark:text-white text-lg">Send Us a Message</h2>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-bold">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-lg text-sm outline-none focus:border-brand-orange"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-lg text-sm outline-none focus:border-brand-orange"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Topic
                </label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm bg-white dark:bg-neutral-950 outline-none focus:border-brand-orange"
                >
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Describe how we can help you..."
                  className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 rounded-lg text-sm outline-none focus:border-brand-orange"
                />
              </div>

              <TurnstileWidget
                action="contact"
                onToken={setTurnstileToken}
                resetKey={turnstileResetKey}
              />

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Submit Support Request
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
