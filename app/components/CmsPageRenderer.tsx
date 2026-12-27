import Link from "next/link";
import { CmsPageRecord, sanitizeCmsHtmlClient } from "../lib/cms";

interface CmsPageRendererProps {
  page: CmsPageRecord;
  variant?: "hero" | "document";
  showCta?: boolean;
}

export default function CmsPageRenderer({
  page,
  variant = "document",
  showCta = false,
}: CmsPageRendererProps) {
  const safeHtml = sanitizeCmsHtmlClient(page.content || "");

  if (variant === "hero") {
    return (
      <div className="max-w-4xl mx-auto pb-16 space-y-6">
        <div className="bg-gray-900 text-white rounded-2xl p-7 md:p-10 space-y-3">
          {page.badge && (
            <span className="inline-block bg-brand-orange/20 text-brand-orange px-3 py-1 rounded-full text-xs font-bold">
              {page.badge}
            </span>
          )}
          <h1 className="text-2xl md:text-4xl font-black leading-tight">{page.title}</h1>
          {page.subtitle && (
            <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
              {page.subtitle}
            </p>
          )}
        </div>

        <article
          className="bg-white dark:bg-neutral-900 p-6 md:p-8 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm prose prose-sm max-w-none text-gray-700 dark:text-neutral-200 prose-headings:font-black prose-headings:text-gray-900 dark:prose-headings:text-white prose-a:text-brand-orange [&_h2]:text-lg [&_h2]:font-black [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_p]:mb-3 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />

        {showCta && (
          <div className="bg-orange-50 dark:bg-neutral-900 border border-orange-200 dark:border-orange-500/30 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-black text-gray-900 dark:text-white text-base">
                Ready to start buying or selling?
              </h3>
              <p className="text-xs text-gray-600 dark:text-neutral-400">
                Create your free shop in under 60 seconds.
              </p>
            </div>
            <div className="flex gap-2.5">
              <Link
                href="/sell"
                className="px-5 py-2.5 bg-brand-orange text-white rounded-xl text-xs font-bold hover:bg-orange-700 transition"
              >
                Post an Advert
              </Link>
              <Link
                href="/contact"
                className="px-5 py-2.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-800 dark:text-neutral-100 rounded-xl text-xs font-bold hover:bg-gray-50 transition"
              >
                Contact Us
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-16 space-y-6">
      <div className="bg-white dark:bg-neutral-900 p-6 md:p-8 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm space-y-4">
        <div className="space-y-1.5 pb-3 border-b border-gray-100 dark:border-neutral-800">
          <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white">
            {page.title}
          </h1>
          {page.badge && (
            <p className="text-xs text-gray-400 font-semibold">{page.badge}</p>
          )}
          {page.subtitle && (
            <p className="text-sm text-gray-600 dark:text-neutral-300 pt-1">
              {page.subtitle}
            </p>
          )}
        </div>

        <article
          className="text-sm text-gray-700 dark:text-neutral-200 leading-relaxed [&_h2]:text-base [&_h2]:font-black [&_h2]:text-gray-900 dark:[&_h2]:text-white [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-sm [&_h3]:font-extrabold [&_h3]:text-gray-900 dark:[&_h3]:text-white [&_h3]:mt-4 [&_h3]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_a]:text-brand-orange [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      </div>
    </div>
  );
}
