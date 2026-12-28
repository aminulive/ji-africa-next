import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Loader2, Star } from "lucide-react";
import { getCachedFeaturedAds } from "../lib/adServer";
import ProductCard from "../components/ProductCard";

export const metadata: Metadata = {
  title: "Featured Ads — Handpicked Top Listings | ji.africa",
  description:
    "Browse all handpicked featured listings and priority deals across Nigeria on ji.africa.",
  alternates: {
    canonical: "https://www.ji.africa/featured",
  },
  openGraph: {
    title: "Featured Ads — Handpicked Top Listings | ji.africa",
    description:
      "Browse all handpicked featured listings and priority deals across Nigeria on ji.africa.",
    url: "https://www.ji.africa/featured",
    siteName: "ji.africa",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Featured Ads — Handpicked Top Listings | ji.africa",
    description:
      "Browse all handpicked featured listings and priority deals across Nigeria on ji.africa.",
  },
};

async function FeaturedAdsCatalog() {
  const { ads, total } = await getCachedFeaturedAds(100);

  return (
    <div className="max-w-6xl mx-auto pb-16 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-50 via-white to-orange-50/70 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900 border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-brand-orange transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Marketplace
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-neutral-100 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />
            <span>Featured Ads</span>
          </h1>
          <p className="text-xs text-gray-500 dark:text-neutral-400">
            Handpicked priority listings curated by the ji.africa team.
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-950 border border-amber-200 dark:border-neutral-800 text-right shrink-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
            Live Featured
          </p>
          <p className="text-lg font-black text-brand-orange leading-tight">
            {total} {total === 1 ? "listing" : "listings"}
          </p>
        </div>
      </div>

      {ads.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-12 text-center space-y-3">
          <Star className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-base font-black text-gray-900 dark:text-neutral-100">
            No Featured Ads Yet
          </h2>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Featured items selected by our team will appear here. Meanwhile, explore trending deals on the homepage.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange hover:bg-orange-700 text-white text-xs font-extrabold transition"
          >
            Browse All Listings
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {ads.map((ad) => (
            <ProductCard key={`all-featured-${ad.id}`} ad={ad} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FeaturedAdsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[55vh]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
        </div>
      }
    >
      <FeaturedAdsCatalog />
    </Suspense>
  );
}
