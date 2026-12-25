"use client";

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import {
  MessageCircle,
  X,
  Star,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Send,
} from 'lucide-react';

const API_URL = 'https://ji-africa-backend.onrender.com/api';

export const REFERRAL_SOURCES = [
  'Google / Internet Search',
  'Social Media',
  'A Friend',
  'Online',
] as const;

export const SOCIAL_SUBSOURCES = [
  'YouTube',
  'TikTok',
  'WhatsApp',
  'Others',
] as const;

export const FEEDBACK_CATEGORIES = [
  'General Feedback',
  'Bug / Technical Issue',
  'Feature Suggestion',
  'Buying / Selling Experience',
  'Trust & Safety',
  'Pricing / Payments',
] as const;

export default function FeedbackWidget() {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [referralSource, setReferralSource] = useState('');
  const [referralSubsource, setReferralSubsource] = useState('');
  const [referralOther, setReferralOther] = useState('');
  const [category, setCategory] = useState<string>('General Feedback');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const hydrateUserFromStorage = () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('ji_user');
      if (!raw) return;
      const u = JSON.parse(raw);
      if (u?.full_name) setName((prev) => prev || String(u.full_name));
      if (u?.email) setEmail((prev) => prev || String(u.email));
    } catch {}
  };

  const resetForm = () => {
    setRating(0);
    setHoverRating(0);
    setReferralSource('');
    setReferralSubsource('');
    setReferralOther('');
    setCategory('General Feedback');
    setMessage('');
    setError('');
  };

  const handleClose = useCallback(() => {
    setOpen(false);
    if (submitted) {
      resetForm();
      setSubmitted(false);
    }
  }, [submitted]);

  useEffect(() => {
    const handleOpen = () => {
      hydrateUserFromStorage();
      setSubmitted(false);
      setError('');
      setOpen(true);
    };
    window.addEventListener('ji_open_feedback', handleOpen);
    return () => window.removeEventListener('ji_open_feedback', handleOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  const handleSelectSource = (source: string) => {
    setReferralSource(source);
    if (source !== 'Social Media') {
      setReferralSubsource('');
      setReferralOther('');
    }
  };

  const handleSelectSubsource = (sub: string) => {
    setReferralSubsource(sub);
    if (sub !== 'Others') {
      setReferralOther('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!referralSource) {
      setError('Please select how you found ji.africa.');
      return;
    }
    if (referralSource === 'Social Media' && !referralSubsource) {
      setError('Please pick which social media platform (YouTube, TikTok, WhatsApp, or Others).');
      return;
    }
    if (
      referralSource === 'Social Media' &&
      referralSubsource === 'Others' &&
      !referralOther.trim()
    ) {
      setError('Please enter which social media platform you found us on.');
      return;
    }
    if (!rating && message.trim().length < 3) {
      setError('Please choose a star rating or write a quick comment.');
      return;
    }

    setSubmitting(true);
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('ji_token') : null;
      const currentPath =
        typeof window !== 'undefined'
          ? `${window.location.pathname}${window.location.search || ''}`
          : pathname;

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          rating: rating || null,
          referral_source: referralSource,
          referral_subsource: referralSource === 'Social Media' ? referralSubsource : '',
          referral_other:
            referralSource === 'Social Media' && referralSubsource === 'Others'
              ? referralOther.trim()
              : '',
          category,
          message: message.trim(),
          name: name.trim(),
          email: email.trim(),
          page_path: currentPath,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubmitted(true);
      } else {
        setError(data.error || 'Could not submit feedback. Please try again.');
      }
    } catch {
      setError('Network error while sending feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-900/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-survey-title"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-gray-900 text-white flex items-center justify-between shrink-0">
          <div>
            <h3
              id="feedback-survey-title"
              className="font-black text-sm flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-brand-orange" />
              Quick Feedback Survey
            </h3>
            <p className="text-[11px] text-gray-300 mt-0.5">
              Takes 20 seconds — helps us improve ji.africa for everyone.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close feedback modal"
            className="text-gray-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-black text-gray-900 dark:text-zinc-100">
                Thank you for your feedback!
              </h4>
              <p className="text-xs text-gray-600 dark:text-zinc-400 max-w-xs mx-auto leading-relaxed">
                Your response has been recorded and sent to the ji.africa team.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black transition cursor-pointer"
            >
              Back to ji.africa
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-5 overflow-y-auto space-y-4 text-gray-900 dark:text-zinc-100"
          >
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Star Rating */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-zinc-400 mb-1.5">
                How is your experience so far?
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          active
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-gray-300 dark:text-zinc-700'
                        }`}
                      />
                    </button>
                  );
                })}
                {rating > 0 && (
                  <span className="ml-2 text-xs font-bold text-gray-600 dark:text-zinc-300">
                    {rating}/5
                  </span>
                )}
              </div>
            </div>

            {/* Discovery Source */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-zinc-400 mb-2">
                How did you find ji.africa? *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {REFERRAL_SOURCES.map((source) => {
                  const selected = referralSource === source;
                  return (
                    <button
                      key={source}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectSource(source)}
                      className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer ${
                        selected
                          ? 'bg-orange-50 dark:bg-orange-950/50 border-brand-orange text-brand-orange ring-1 ring-brand-orange'
                          : 'bg-gray-50 dark:bg-zinc-800/70 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:border-brand-orange/60'
                      }`}
                    >
                      {source}
                    </button>
                  );
                })}
              </div>

              {/* Nested Social Media Sub-Options */}
              {referralSource === 'Social Media' && (
                <div className="mt-3 p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200 dark:border-zinc-700 space-y-2.5">
                  <p className="text-[11px] font-bold text-gray-700 dark:text-zinc-300">
                    Which social media platform? *
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {SOCIAL_SUBSOURCES.map((sub) => {
                      const selected = referralSubsource === sub;
                      return (
                        <button
                          key={sub}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleSelectSubsource(sub)}
                          className={`px-3 py-2 rounded-lg border text-left text-xs font-bold transition cursor-pointer ${
                            selected
                              ? 'bg-orange-50 dark:bg-orange-950/60 border-brand-orange text-brand-orange ring-1 ring-brand-orange'
                              : 'bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:border-brand-orange/60'
                          }`}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>

                  {referralSubsource === 'Others' && (
                    <input
                      type="text"
                      maxLength={200}
                      value={referralOther}
                      onChange={(e) => setReferralOther(e.target.value)}
                      placeholder="Specify platform (e.g., Instagram, Facebook, X, Telegram)..."
                      className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs bg-white dark:bg-zinc-900 outline-none focus:border-brand-orange"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-zinc-400 mb-1.5">
                Feedback Topic
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
              >
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Message */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-zinc-400 mb-1.5">
                Your Feedback or Suggestion
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What do you like, or what should we fix or improve?"
                className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
              />
            </div>

            {/* Optional Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                  Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs bg-gray-50 dark:bg-zinc-800 outline-none focus:border-brand-orange"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs bg-gray-50 dark:bg-zinc-800 outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Submit Feedback
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}