"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-orange-600 text-white font-black text-xl flex items-center justify-center mx-auto">
            ji
          </div>
          <h1 className="text-xl font-black text-gray-900">
            Temporary Connection Issue
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            ji.africa encountered an unexpected error while rendering this view. Tap below to reload cleanly.
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={reset}
              className="px-5 py-2.5 bg-orange-700 hover:bg-orange-800 text-white rounded-xl text-xs font-black cursor-pointer"
            >
              Reload Page
            </button>
            <Link
              href="/"
              className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold"
            >
              Homepage
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
