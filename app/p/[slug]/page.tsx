import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CmsPageRenderer from "../../components/CmsPageRenderer";
import { getCachedCmsPage } from "../../lib/cmsServer";

interface CustomCmsPageProps {
  params: Promise<{ slug: string }>;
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

export default async function CustomCmsPage({ params }: CustomCmsPageProps) {
  const { slug } = await params;
  const page = await getCachedCmsPage(slug);
  if (!page) {
    notFound();
  }
  return <CmsPageRenderer page={page} variant="hero" showCta />;
}
