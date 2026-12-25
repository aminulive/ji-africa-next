"use client";

import { Lock, LogIn, UserPlus, X, ShieldCheck } from 'lucide-react';

export type GatedAdAction =
  | 'show_contact'
  | 'whatsapp'
  | 'start_chat'
  | 'make_offer'
  | 'callback'
  | 'forward'
  | 'share';

export const GATED_ACTION_META: Record<
  GatedAdAction,
  { heading: string; description: string; resumeLabel: string }
> = {
  show_contact: {
    heading: "Sign in to view seller's phone number",
    description:
      'Create a free account or log in to reveal verified seller contact details and help keep ji.africa safe from spam.',
    resumeLabel: 'reveal the contact number',
  },
  whatsapp: {
    heading: 'Sign in to chat on WhatsApp',
    description:
      'Log in or register in seconds to message the seller directly on WhatsApp with the listing details ready.',
    resumeLabel: 'open your WhatsApp chat',
  },
  start_chat: {
    heading: 'Sign in to start chat & custom quote',
    description:
      'In-app chat lets you negotiate prices, save order agreements, and request JI Trust-protected custom quotes.',
    resumeLabel: 'open your chat with the seller',
  },
  make_offer: {
    heading: 'Sign in to make an offer',
    description:
      'Log in or register so the seller can receive, accept, or reply to your offer directly.',
    resumeLabel: 'submit your offer',
  },
  callback: {
    heading: 'Sign in to request a call back',
    description:
      'Log in or create a free account so the seller receives a genuine call back request and can reach you safely.',
    resumeLabel: 'send your call back request',
  },
  forward: {
    heading: 'Sign in to forward this advert',
    description:
      'Log in or create a free account to forward this listing to friends or buyers on WhatsApp.',
    resumeLabel: 'forward this advert',
  },
  share: {
    heading: 'Sign in to share this advert',
    description:
      'Log in or create a free account to copy or share this listing across WhatsApp, X, Facebook, or Telegram.',
    resumeLabel: 'share this advert',
  },
};

interface AuthPromptModalProps {
  open: boolean;
  action: GatedAdAction | null;
  adTitle?: string;
  onClose: () => void;
  onLogin: () => void;
  onRegister: () => void;
}

export default function AuthPromptModal({
  open,
  action,
  adTitle,
  onClose,
  onLogin,
  onRegister,
}: AuthPromptModalProps) {
  if (!open || !action) return null;

  const meta = GATED_ACTION_META[action];

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-900/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-prompt-title"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-gray-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-black">
            <Lock className="w-4 h-4 text-brand-orange shrink-0" />
            <span>Sign In Required</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in prompt"
            className="text-gray-400 hover:text-white transition p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-1.5">
            <h3
              id="auth-prompt-title"
              className="text-lg font-black text-gray-900 dark:text-zinc-100 leading-snug"
            >
              {meta.heading}
            </h3>
            {adTitle && (
              <p className="text-xs font-bold text-brand-orange truncate">{adTitle}</p>
            )}
            <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed pt-0.5">
              {meta.description}
            </p>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 text-[11px] text-emerald-900 dark:text-emerald-200 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Right after you sign in or register, we&apos;ll bring you straight back to this
              listing to <strong>{meta.resumeLabel}</strong>.
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onLogin}
              className="w-full py-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-sm font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" /> Log In to Continue
            </button>

            <button
              type="button"
              onClick={onRegister}
              className="w-full py-3 bg-gray-900 hover:bg-gray-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-brand-orange" /> Create Free Account
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-200 transition cursor-pointer"
          >
            Continue browsing
          </button>
        </div>
      </div>
    </div>
  );
}