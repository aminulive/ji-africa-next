"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  X,
  Lock,
  Clock,
  Banknote,
  PlusCircle,
  Megaphone,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { useSiteCms } from "./SiteCmsProvider";
import { CmsShortcutCard } from "../lib/cms";

const HERO_THEME_CLASSES: Record<string, string> = {
  sunset: "bg-gradient-to-r from-brand-orange via-orange-500 to-amber-500",
  emerald: "bg-gradient-to-r from-emerald-700 to-teal-600",
  midnight: "bg-gradient-to-r from-gray-900 via-slate-800 to-gray-900",
  royal: "bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-600",
};

function renderShortcutStyle(icon: CmsShortcutCard["icon"]) {
  switch (icon) {
    case "sparkles":
      return {
        node: <Sparkles className="w-4 h-4" />,
        boxClass: "bg-gradient-to-br from-[#25D366] to-teal-600 text-white shadow-sm shadow-emerald-500/20",
        surfaceClass:
          "bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/50 dark:from-emerald-950/35 dark:via-neutral-900 dark:to-neutral-900 border-emerald-200/80 dark:border-emerald-800/40 hover:border-emerald-400",
      };
    case "megaphone":
      return {
        node: <Megaphone className="w-4 h-4" />,
        boxClass: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20",
        surfaceClass:
          "bg-gradient-to-br from-amber-50/90 via-white to-orange-50/45 dark:from-amber-950/30 dark:via-neutral-900 dark:to-neutral-900 border-amber-200/80 dark:border-amber-800/40 hover:border-amber-400",
      };
    case "shield":
      return {
        node: <ShieldCheck className="w-4 h-4" />,
        boxClass: "bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-sm shadow-teal-600/20",
        surfaceClass:
          "bg-gradient-to-br from-teal-50/85 via-white to-emerald-50/45 dark:from-teal-950/30 dark:via-neutral-900 dark:to-neutral-900 border-teal-200/80 dark:border-teal-800/40 hover:border-teal-500",
      };
    case "star":
      return {
        node: <Star className="w-4 h-4" />,
        boxClass: "bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-sm",
        surfaceClass:
          "bg-gradient-to-br from-violet-50/85 via-white to-purple-50/45 dark:from-violet-950/30 dark:via-neutral-900 dark:to-neutral-900 border-violet-200/80 dark:border-violet-800/40 hover:border-violet-400",
      };
    case "tag":
      return {
        node: <Tag className="w-4 h-4" />,
        boxClass: "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm",
        surfaceClass:
          "bg-gradient-to-br from-sky-50/85 via-white to-blue-50/45 dark:from-sky-950/30 dark:via-neutral-900 dark:to-neutral-900 border-sky-200/80 dark:border-sky-800/40 hover:border-sky-400",
      };
    default:
      return {
        node: <PlusCircle className="w-4 h-4" />,
        boxClass: "bg-gradient-to-br from-brand-orange to-orange-600 text-white shadow-sm shadow-orange-500/25",
        surfaceClass:
          "bg-gradient-to-br from-orange-50/90 via-white to-amber-50/50 dark:from-orange-950/35 dark:via-neutral-900 dark:to-neutral-900 border-orange-200/85 dark:border-orange-800/40 hover:border-brand-orange",
      };
  }
}

export default function HeroBanner() {
  const { cms } = useSiteCms();
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [showTrustExplainer, setShowTrustExplainer] = useState(false);

  const hero = cms.hero;
  const modals = cms.modals;
  const activeShortcuts = (cms.shortcuts || []).filter((s) => s.enabled);
  const heroBg = HERO_THEME_CLASSES[hero.theme] || HERO_THEME_CLASSES.sunset;

  const stepIcons = [
    <Lock key="lock" className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />,
    <Clock key="clock" className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />,
    <Banknote key="bank" className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />,
  ];

  return (
    <>
      {hero.enabled && (
        <div
          id="ji-hero-section"
          className={`${heroBg} rounded-2xl px-4 py-4 sm:px-6 sm:py-5 md:px-7 md:py-6 min-h-[108px] md:min-h-[124px] text-white mb-3 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4`}
          style={
            hero.backgroundImageUrl
              ? {
                  backgroundImage: `linear-gradient(to right, rgba(17,24,39,0.82), rgba(17,24,39,0.58)), url(${hero.backgroundImageUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          {/* Subtle decorative ambient sheen */}
          <div className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-black/10 blur-2xl" />

          <div className="z-10 max-w-2xl text-center md:text-left">
            {(hero.trustBadge || hero.secondaryBadge) && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mb-2">
                {hero.trustBadge && (
                  <button
                    type="button"
                    onClick={() => setShowTrustExplainer(true)}
                    className="inline-flex items-center gap-1 bg-emerald-950/80 hover:bg-emerald-950 border border-emerald-300/40 text-emerald-200 text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full tracking-wider transition cursor-pointer"
                  >
                    <ShieldCheck className="w-3 h-3 text-emerald-300" /> {hero.trustBadge}
                  </button>
                )}
                {hero.secondaryBadge && (
                  <span className="inline-block bg-white/20 text-white text-[9.5px] uppercase font-bold px-2.5 py-0.5 rounded-full tracking-wider">
                    {hero.secondaryBadge}
                  </span>
                )}
              </div>
            )}

            <h1 className="text-lg sm:text-xl md:text-[22px] font-black tracking-tight leading-snug">
              {hero.headline}
            </h1>

            {hero.subheadline && (
              <p className="text-xs sm:text-[12.5px] text-white/95 leading-relaxed mt-1 max-w-xl">
                {hero.subheadline}
              </p>
            )}
          </div>

          <div className="z-10 flex flex-wrap items-center justify-center gap-2 shrink-0">
            {hero.primaryCtaLabel && (
              <Link
                href={hero.primaryCtaUrl || "/sell"}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-orange-50 text-brand-orange px-4 py-2 rounded-full text-xs font-black shadow-sm transition"
              >
                <PlusCircle className="w-4 h-4" /> {hero.primaryCtaLabel}
              </Link>
            )}
            {hero.secondaryCtaLabel && (
              <button
                type="button"
                onClick={() => setShowSafetyModal(true)}
                className="bg-black/25 hover:bg-black/35 border border-white/35 text-white backdrop-blur-xs px-3.5 py-2 rounded-full text-xs font-bold transition cursor-pointer"
              >
                {hero.secondaryCtaLabel}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Visual Quick-Action Shortcut Cards */}
      {activeShortcuts.length > 0 && (
        <div
          className={`flex md:grid gap-2 mb-3 overflow-x-auto pb-1 md:pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${
            activeShortcuts.length === 1
              ? "md:grid-cols-1"
              : activeShortcuts.length === 2
              ? "md:grid-cols-2"
              : activeShortcuts.length === 3
              ? "md:grid-cols-3"
              : "md:grid-cols-4"
          }`}
        >
          {activeShortcuts.map((card) => {
            const visual = renderShortcutStyle(card.icon);
            const commonClass = `min-w-[176px] md:min-w-0 shrink-0 group text-left border ${visual.surfaceClass} rounded-xl px-2.5 py-2.5 flex items-center gap-2.5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 cursor-pointer`;

            const inner = (
              <>
                <div
                  className={`w-8 h-8 rounded-lg ${visual.boxClass} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-150`}
                >
                  {visual.node}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-black text-gray-900 dark:text-neutral-100 leading-tight">
                    {card.title}
                  </p>
                  <p className="text-[10px] text-gray-500 dark:text-neutral-400 leading-tight mt-0.5">
                    {card.subtitle}
                  </p>
                </div>
              </>
            );

            if (card.action === "trust_modal") {
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setShowTrustExplainer(true)}
                  className={commonClass}
                >
                  {inner}
                </button>
              );
            }
            if (card.action === "safety_modal") {
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setShowSafetyModal(true)}
                  className={commonClass}
                >
                  {inner}
                </button>
              );
            }

            return (
              <Link key={card.id} href={card.url || "/"} className={commonClass}>
                {inner}
              </Link>
            );
          })}
        </div>
      )}

      {/* JI Trust Explainer Modal */}
      {showTrustExplainer && (
        <div
          className="fixed inset-0 bg-gray-900/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowTrustExplainer(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-gray-900 border border-emerald-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close JI Trust explainer"
              onClick={() => setShowTrustExplainer(false)}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-gray-900">{modals.trustTitle}</h3>
                <p className="text-[11px] text-emerald-700 font-bold">{modals.trustSubtitle}</p>
              </div>
            </div>
            <div className="space-y-3 text-xs text-gray-600 leading-relaxed">
              {modals.trustSteps.map((step, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 p-3 rounded-xl ${
                    idx === 0 ? "bg-emerald-50/70" : "bg-gray-50"
                  }`}
                >
                  {stepIcons[idx % stepIcons.length]}
                  <span>
                    <strong>{step.title}</strong> {step.body}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowTrustExplainer(false)}
              className="w-full mt-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Safety Tips Modal */}
      {showSafetyModal && (
        <div
          className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowSafetyModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close safety tips"
              onClick={() => setShowSafetyModal(false)}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">{modals.safetyTitle}</h3>
            </div>
            <ul className="space-y-3 text-xs text-gray-600">
              {modals.safetyTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>{tip.title}</strong> {tip.body}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowSafetyModal(false)}
              className="w-full mt-6 py-2.5 bg-gray-900 hover:bg-gray-800 text-white font-semibold text-xs rounded-lg transition cursor-pointer"
            >
              I Understand
            </button>
          </div>
        </div>
      )}
    </>
  );
}
