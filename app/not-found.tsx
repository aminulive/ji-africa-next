import Link from "next/link";
import { Home, Search, Sparkles, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-6">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 text-brand-orange mx-auto">
        <Compass className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-black uppercase tracking-widest text-brand-orange">
          404 • Page Not Found
        </p>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-neutral-100">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm text-gray-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
          The listing may have been sold or removed, or the link might be outdated. Try searching fresh deals across Nigeria below.
        </p>
      </div>

      <form
        action="/"
        method="GET"
        className="flex items-center gap-2 max-w-md mx-auto"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-brand-orange absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="search"
            placeholder="Search iPhone, Toyota, laptops, fashion..."
            className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-neutral-900 border-[1.5px] border-brand-orange rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-orange/20 transition"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-black transition shrink-0 cursor-pointer"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
        <Link
          href="/"
          className="px-4 py-2.5 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition"
        >
          <Home className="w-4 h-4" /> Back to Homepage
        </Link>
        <Link
          href="/featured"
          className="px-4 py-2.5 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 hover:border-brand-orange text-gray-800 dark:text-neutral-100 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition"
        >
          <Sparkles className="w-4 h-4 text-brand-orange" /> Browse Featured Deals
        </Link>
      </div>
    </div>
  );
}
