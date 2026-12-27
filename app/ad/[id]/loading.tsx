import { Loader2 } from "lucide-react";

export default function AdDetailsLoading() {
  return (
    <div className="max-w-5xl mx-auto pb-16">
      <div className="flex items-center justify-center gap-2 py-3 mb-2 text-brand-orange">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-xs font-extrabold text-gray-600 dark:text-neutral-300">
          Loading listing...
        </span>
      </div>

      <div className="animate-pulse">
        {/* Breadcrumb skeleton */}
        <div className="h-4 w-56 bg-gray-200 dark:bg-neutral-800 rounded mb-4" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left gallery + details skeleton */}
          <div className="lg:col-span-2 space-y-4">
            <div className="aspect-[4/3] w-full bg-gray-200 dark:bg-neutral-800 rounded-2xl" />
            <div className="flex gap-2">
              <div className="w-16 h-16 bg-gray-200 dark:bg-neutral-800 rounded-lg" />
              <div className="w-16 h-16 bg-gray-200 dark:bg-neutral-800 rounded-lg" />
              <div className="w-16 h-16 bg-gray-200 dark:bg-neutral-800 rounded-lg" />
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="h-6 w-3/4 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="h-4 w-1/2 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="space-y-2 pt-2">
                <div className="h-3 w-full bg-gray-200 dark:bg-neutral-800 rounded" />
                <div className="h-3 w-5/6 bg-gray-200 dark:bg-neutral-800 rounded" />
                <div className="h-3 w-2/3 bg-gray-200 dark:bg-neutral-800 rounded" />
              </div>
            </div>
          </div>

          {/* Right price & seller contact skeleton */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="h-8 w-40 bg-orange-100 dark:bg-neutral-800 rounded" />
              <div className="h-4 w-24 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="h-10 w-full bg-gray-200 dark:bg-neutral-800 rounded-xl" />
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-neutral-800 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-32 bg-gray-200 dark:bg-neutral-800 rounded" />
                  <div className="h-3 w-24 bg-gray-200 dark:bg-neutral-800 rounded" />
                </div>
              </div>
              <div className="h-11 w-full bg-orange-100 dark:bg-neutral-800 rounded-xl" />
              <div className="h-11 w-full bg-emerald-100 dark:bg-neutral-800 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
