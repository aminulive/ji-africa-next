"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  Globe,
  Share2,
  MessageCircle,
  Mail,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useSiteCms } from './SiteCmsProvider';

const API_URL = 'https://ji-africa-backend.onrender.com/api';

const AFRICAN_MARKETS = [
  { code: 'NG', name: 'Nigeria (Live)', flag: '🇳🇬', active: true },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭', active: false },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪', active: false },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', active: false },
  { code: 'UG', name: 'Uganda', flag: '🇺🇬', active: false },
  { code: 'TZ', name: 'Tanzania', flag: '🇹🇿', active: false },
  { code: 'SN', name: 'Senegal', flag: '🇸🇳', active: false },
  { code: 'ET', name: 'Ethiopia', flag: '🇪🇹', active: false },
  { code: 'RW', name: 'Rwanda', flag: '🇷🇼', active: false },
  { code: 'CM', name: 'Cameroon', flag: '🇨🇲', active: false },
  { code: 'CI', name: "Côte d'Ivoire", flag: '🇨🇮', active: false },
];

export default function Footer() {
  const { cms } = useSiteCms();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const customPagesFor = (col: 'about' | 'support' | 'tools' | 'hot_links') =>
    (cms.customFooterPages || []).filter((p) => p.footer_column === col);

  const socialEntries = [
    { key: 'instagram', label: 'Instagram', url: cms.footer.socialLinks?.instagram },
    { key: 'facebook', label: 'Facebook', url: cms.footer.socialLinks?.facebook },
    { key: 'twitter', label: 'X / Twitter', url: cms.footer.socialLinks?.twitter },
    { key: 'tiktok', label: 'TikTok', url: cms.footer.socialLinks?.tiktok },
    { key: 'youtube', label: 'YouTube', url: cms.footer.socialLinks?.youtube },
    { key: 'whatsapp', label: 'WhatsApp', url: cms.footer.socialLinks?.whatsapp },
  ].filter((item) => Boolean(item.url));

  const openFeedbackSurvey = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('ji_open_feedback'));
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean) return;
    setStatus('loading');
    setFeedback('');

    try {
      const res = await fetch(`${API_URL}/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clean, source: 'footer' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus('success');
        setFeedback(data.message || 'Subscribed to weekly Hot Deals!');
        setEmail('');
      } else {
        setStatus('error');
        setFeedback(data.error || 'Please enter a valid email.');
      }
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  };

  return (
    <footer className="relative mt-10 sm:mt-12 text-gray-300">
      {/* Panoramic Nigerian & Pan-African Skyline Rising Seamless Into Page Body */}
      {cms.footer.showSkyline && (
      <div
        className="w-full overflow-hidden pointer-events-none select-none leading-none -mb-px"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMax slice"
          className="w-full h-[70px] sm:h-[98px] md:h-[120px] block"
        >
          <defs>
            <radialGradient id="jiAfricanSunset" cx="50%" cy="92%" r="48%">
              <stop offset="0%" stopColor="#EA580C" stopOpacity="0.24" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#C2410C" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="jiHorizonLayer" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#C2410C" stopOpacity="0.12" />
              <stop offset="50%" stopColor="#EA580C" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#C2410C" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          {/* Subtle Warm African Sunset Aura Behind Central Skyline */}
          <ellipse cx="720" cy="148" rx="460" ry="118" fill="url(#jiAfricanSunset)" />

          {/* Distant Soft Terracotta Horizon Layer (adds depth in both light & dark mode) */}
          <path
            d="M0 160 V142 H90 V132 H135 V142 H220 Q285 112 340 138 H410 V110 H455 V122 H500 V98 H540 V116 H585 V88 H640 V106 H690 V68 H738 V84 H795 V94 H855 V110 H925 Q975 94 1025 112 H1090 V126 H1160 Q1225 96 1295 130 H1365 V138 H1440 V160 Z"
            fill="url(#jiHorizonLayer)"
          />

          {/* Main Crisp Foreground Nigerian & Pan-African Architectural Skyline Silhouette */}
          <g className="fill-[#111827] dark:fill-[#141417]">
            {/* Base ground strip */}
            <rect x="0" y="148" width="1440" height="14" />

            {/* Left: African Savanna Acacia Tree Silhouette */}
            <path d="M124 150 V129 C124 123 118 119 110 116 L114 114 C121 116 125 120 127 124 C129 119 135 115 143 114 L145 116 C137 119 131 124 130 130 V150 Z" />
            <path d="M94 116 C96 106 112 101 129 102 C146 101 162 106 164 115 C154 118 140 118 128 117 C114 118 102 119 94 116 Z" />

            {/* Lekki-Ikoyi Link Bridge (Iconic Lagos Cable-Stayed Pylon & Cables) */}
            <rect x="200" y="139" width="210" height="4.5" />
            <rect x="200" y="144" width="210" height="6" />
            {/* Bridge Pylon */}
            <path d="M294 148 L302 82 L308 82 L316 148 H309 L305 103 L301 148 Z" />
            <rect x="303.5" y="75" width="3" height="9" />
            {/* Stay Cables Left & Right */}
            <g className="stroke-[#111827] dark:stroke-[#141417]" strokeWidth="1.4">
              <line x1="303" y1="88" x2="218" y2="140" />
              <line x1="303" y1="94" x2="234" y2="140" />
              <line x1="303" y1="100" x2="250" y2="140" />
              <line x1="303" y1="106" x2="266" y2="140" />
              <line x1="303" y1="112" x2="281" y2="140" />
              <line x1="307" y1="88" x2="392" y2="140" />
              <line x1="307" y1="94" x2="376" y2="140" />
              <line x1="307" y1="100" x2="360" y2="140" />
              <line x1="307" y1="106" x2="344" y2="140" />
              <line x1="307" y1="112" x2="329" y2="140" />
            </g>

            {/* National Theatre Lagos / Abuja Stadium Iconic Curved Bowl */}
            <path d="M402 150 L394 118 Q442 126 490 118 L482 150 Z" />
            <path d="M407 118 Q442 108 477 118 Q442 123 407 118 Z" />
            <rect x="412" y="114" width="60" height="4" />

            {/* Traditional Northern Nigerian (Kano/Zaria) Heritage Arch & Pinnacles */}
            <path d="M494 150 V106 L499 98 L504 106 V112 H514 V101 L519 93 L524 101 V112 H534 V106 L539 98 L544 106 V150 Z" />

            {/* Lagos Victoria Island & Abuja CBD Skyline + NECOM House Communications Spire */}
            <path d="M554 150 V94 L568 82 L582 94 V150 Z" />
            <rect x="588" y="72" width="38" height="78" />
            <rect x="595" y="66" width="24" height="6" />

            {/* Central Tall NECOM / Lagos Tower with Antenna Spire */}
            <rect x="634" y="42" width="44" height="108" />
            <rect x="642" y="34" width="28" height="8" />
            <rect x="653" y="14" width="6" height="22" />
            <rect x="655" y="4" width="2" height="12" />

            {/* Adjacent Modern Commercial Towers */}
            <rect x="686" y="54" width="42" height="96" />
            <rect x="692" y="48" width="30" height="6" />
            <rect x="735" y="64" width="36" height="86" />
            <rect x="777" y="78" width="38" height="72" />
            <path d="M822 150 V88 L848 76 V150 Z" />

            {/* Abuja National Mosque (Grand Central Dome & Four Slender Minarets) */}
            {/* Left Minarets */}
            <rect x="866" y="84" width="8" height="66" />
            <path d="M866 84 L870 73 L874 84 Z" />
            <rect x="884" y="92" width="7" height="58" />
            <path d="M884 92 L887.5 83 L891 92 Z" />
            {/* Mosque Main Hall & Grand Central Dome */}
            <rect x="893" y="114" width="64" height="36" />
            <path d="M901 115 C901 90 949 90 949 115 Z" />
            <rect x="924" y="82" width="2" height="10" />
            <circle cx="925" cy="80" r="2.2" />
            {/* Right Minarets */}
            <rect x="959" y="92" width="7" height="58" />
            <path d="M959 92 L962.5 83 L966 92 Z" />
            <rect x="976" y="84" width="8" height="66" />
            <path d="M976 84 L980 73 L984 84 Z" />

            {/* Abuja City Stadium / Dome Pavilion */}
            <path d="M1000 150 V120 Q1050 96 1100 120 V150 Z" />
            <rect x="996" y="122" width="108" height="5" />

            {/* Zuma Rock Iconic Monolith Silhouette */}
            <path d="M1118 150 L1132 114 Q1172 90 1216 108 L1234 150 Z" />

            {/* Right: Modern African Market Pavilion & Palm/Acacia Silhouette */}
            <path d="M1248 150 V128 L1278 118 L1308 128 V150 Z" />
            <path d="M1338 150 V128 C1337 121 1331 118 1324 116 L1327 114 C1333 116 1338 120 1340 124 C1342 119 1347 115 1354 114 L1356 116 C1349 119 1344 123 1343 129 V150 Z" />
            <path d="M1312 116 C1314 107 1327 103 1342 104 C1356 103 1368 107 1370 115 C1361 117 1351 117 1341 116 C1329 117 1319 118 1312 116 Z" />
          </g>
        </svg>
      </div>
      )}

      {/* Main Footer Surface */}
      <div className="bg-[#111827] dark:bg-[#141417]">
        {/* Subtle Woven African Kente / Adire Geometric Accent Strip */}
        <div
          className="h-1 w-full opacity-90"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #C2410C 0px, #C2410C 24px, #F59E0B 24px, #F59E0B 34px, #059669 34px, #059669 54px, #1F2937 54px, #1F2937 60px)',
          }}
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-5 lg:px-6 pt-8 pb-7 lg:pt-10 lg:pb-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 lg:gap-7">
            {/* Column 1-2: Brand Identity, Newsletter & Feedback */}
            <div className="col-span-2 sm:col-span-3 lg:col-span-2">
              <Link href="/" className="inline-flex items-center gap-1.5 mb-3" aria-label="Home">
                <BrandLogo placement="footer" surface="dark" />
              </Link>
              <p className="text-xs sm:text-sm text-gray-300 mb-4 leading-relaxed max-w-md">
                {cms.footer.tagline}
              </p>

              {/* Weekly Hot Deals Email Capture */}
              <div className="mb-3 max-w-md bg-gray-800/75 border border-gray-700/80 rounded-2xl p-3.5">
                <p className="text-xs font-black text-white flex items-center gap-1.5 mb-1">
                  <Mail className="w-3.5 h-3.5 text-brand-orange" /> {cms.footer.newsletterTitle}
                </p>
                <p className="text-[11px] text-gray-400 mb-2.5">
                  {cms.footer.newsletterSubtitle}
                </p>
                <form onSubmit={handleSubscribe} className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    aria-label="Email address for weekly Hot Deals"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white placeholder-gray-400 outline-none focus:border-brand-orange"
                  />
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="px-4 py-2 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black transition shrink-0 flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {status === 'loading' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Join Free'}
                  </button>
                </form>
                {feedback && (
                  <p
                    className={`mt-2 text-[11px] font-bold flex items-center gap-1 ${
                      status === 'success' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {status === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    <span>{feedback}</span>
                  </p>
                )}
              </div>

              {/* Calm, Non-Intrusive Feedback Invitation */}
              <div className="mb-4 max-w-md bg-gray-800/45 border border-gray-700/60 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-gray-200 truncate">
                    How did you find ji.africa?
                  </p>
                  <p className="text-[10px] text-gray-400 truncate">
                    Optional 20-second feedback — helps us improve.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openFeedbackSurvey}
                  className="px-3 py-1.5 rounded-lg border border-gray-600 hover:border-brand-orange hover:text-brand-orange text-gray-200 text-[11px] font-bold transition shrink-0 cursor-pointer"
                >
                  Share Feedback
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/about"
                  aria-label="About ji.africa"
                  className="w-9 h-9 rounded-full bg-gray-800/90 border border-gray-700/80 flex items-center justify-center hover:bg-brand-orange hover:border-brand-orange hover:text-white transition"
                >
                  <Globe className="w-4 h-4" />
                </Link>
                <Link
                  href="/blog"
                  aria-label="ji.africa Blog"
                  className="w-9 h-9 rounded-full bg-gray-800/90 border border-gray-700/80 flex items-center justify-center hover:bg-brand-orange hover:border-brand-orange hover:text-white transition"
                >
                  <Share2 className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  aria-label="Contact Support"
                  className="w-9 h-9 rounded-full bg-gray-800/90 border border-gray-700/80 flex items-center justify-center hover:bg-brand-orange hover:border-brand-orange hover:text-white transition"
                >
                  <MessageCircle className="w-4 h-4" />
                </Link>
                {socialEntries.map((s) => (
                  <a
                    key={s.key}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-full bg-gray-800/90 border border-gray-700/80 text-[11px] font-bold text-gray-200 hover:bg-brand-orange hover:border-brand-orange hover:text-white transition"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Column 3: About ji.africa */}
            <div className="col-span-1">
              <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3.5">
                About us
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-[13px] text-gray-300">
                <li>
                  <Link href="/about" className="hover:text-brand-orange transition">
                    About ji.africa
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="hover:text-brand-orange transition">
                    Buying Guides &amp; Blog
                  </Link>
                </li>
                <li>
                  <Link href="/request" className="hover:text-brand-orange transition">
                    Buyer Sourcing Requests
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-brand-orange transition">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-brand-orange transition">
                    Privacy Policy
                  </Link>
                </li>
                {customPagesFor('about').map((cp) => (
                  <li key={cp.slug}>
                    <Link href={`/p/${cp.slug}`} className="hover:text-brand-orange transition">
                      {cp.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Support & Trust */}
            <div className="col-span-1">
              <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3.5">
                Support
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-[13px] text-gray-300">
                <li>
                  <Link href="/contact" className="hover:text-brand-orange transition">
                    Help &amp; Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-brand-orange transition">
                    Safety Tips for Buyers
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openFeedbackSurvey}
                    className="hover:text-brand-orange transition text-left cursor-pointer"
                  >
                    Quick Feedback Survey
                  </button>
                </li>
                <li>
                  <Link href="/dashboard/seller?tab=trust" className="hover:text-brand-orange transition inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>JI Trust Escrow</span>
                  </Link>
                </li>
                {customPagesFor('support').map((cp) => (
                  <li key={cp.slug}>
                    <Link href={`/p/${cp.slug}`} className="hover:text-brand-orange transition">
                      {cp.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 5: Seller & Buyer Tools */}
            <div className="col-span-1">
              <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3.5">
                Our tools
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-[13px] text-gray-300">
                <li>
                  <Link href="/sell" className="hover:text-brand-orange transition font-semibold text-amber-300">
                    Post a Free Advert
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/seller" className="hover:text-brand-orange transition">
                    Seller Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/flyer" className="hover:text-brand-orange transition inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>WhatsApp Flyer Maker</span>
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className="hover:text-brand-orange transition">
                    Saved Wishlist
                  </Link>
                </li>
                <li>
                  <Link href="/messages" className="hover:text-brand-orange transition">
                    Messages &amp; Quotes
                  </Link>
                </li>
                {customPagesFor('tools').map((cp) => (
                  <li key={cp.slug}>
                    <Link href={`/p/${cp.slug}`} className="hover:text-brand-orange transition">
                      {cp.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 6: Hot Categories */}
            <div className="col-span-1">
              <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3.5">
                Hot links
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-[13px] text-gray-300">
                <li>
                  <Link href="/" className="hover:text-brand-orange transition">
                    All Categories &amp; Deals
                  </Link>
                </li>
                <li>
                  <Link href="/category/vehicles" className="hover:text-brand-orange transition">
                    Vehicles in Nigeria
                  </Link>
                </li>
                <li>
                  <Link href="/category/phones-and-tablets" className="hover:text-brand-orange transition">
                    Phones &amp; Tablets
                  </Link>
                </li>
                <li>
                  <Link href="/category/electronics" className="hover:text-brand-orange transition">
                    Electronics &amp; Laptops
                  </Link>
                </li>
                <li>
                  <Link href="/category/fashion" className="hover:text-brand-orange transition">
                    Fashion &amp; Beauty
                  </Link>
                </li>
                <li>
                  <Link href="/category/property" className="hover:text-brand-orange transition">
                    Property &amp; Houses
                  </Link>
                </li>
                {customPagesFor('hot_links').map((cp) => (
                  <li key={cp.slug}>
                    <Link href={`/p/${cp.slug}`} className="hover:text-brand-orange transition">
                      {cp.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Pan-African Flag Medallion Strip (Inspired by classic African marketplace presence) */}
          {cms.footer.showFlags && (
          <div className="mt-9 pt-6 border-t border-gray-800/90 flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              {AFRICAN_MARKETS.map((market) => (
                <span
                  key={market.code}
                  title={market.name}
                  className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-base sm:text-lg transition select-none ${
                    market.active
                      ? 'bg-gray-800 ring-2 ring-brand-orange shadow-md scale-105'
                      : 'bg-gray-800/60 border border-gray-700/70 opacity-75 hover:opacity-100 hover:border-gray-500'
                  }`}
                >
                  {market.flag}
                </span>
              ))}
            </div>
            <p className="text-[11px] font-semibold text-gray-400 text-center">
              Live across all 36 Nigerian States &amp; FCT (774 LGAs) • Expanding across Africa
            </p>
          </div>
          )}

          {/* Bottom Legal & Brand Strip */}
          <div className="mt-6 pt-5 border-t border-gray-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
            <p>{cms.footer.copyrightText}</p>
            <p className="text-gray-300 font-medium">
              {cms.footer.bottomTagline}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
