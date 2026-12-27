import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Loader2 } from "lucide-react";
import CmsPageRenderer from "../../components/CmsPageRenderer";
import { getCachedCmsPage, getCachedPublishedCmsPages } from "../../lib/cmsServer";

interface CustomCmsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const pages = await getCachedPublishedCmsPages();
  const customSlugs = pages
    .filter((p) => p && !p.is_system && String(p.slug || "").trim())
    .map((p) => ({ slug: String(p.slug).trim() }));

  return customSlugs.length > 0 ? customSlugs : [{ slug: "about" }];
}

export async function generateMetadata({ params }: CustomCmsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCachedCmsPage(slug);
  if (!page) {
    return { title: "Page Not Found — ji.africa" };
  }
  return {
    title: page.seo_title || `${page.title} — ji.africa`,
    description: page.seo_description || page.subtitle || undefined,
  };
}

async function CustomCmsPageServer({ params }: CustomCmsPageProps) {
  const { slug } = await params;
  const page = await getCachedCmsPage(slug);
  if (!page) {
    notFound();
  }
  return <CmsPageRenderer page={page} variant="hero" showCta />;
}

export default function CustomCmsPage({ params }: CustomCmsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
        </div>
      }
    >
      <CustomCmsPageServer params={params} />
    </Suspense>
  );
}
