import type { Metadata } from "next";
import CmsPageRenderer from "../components/CmsPageRenderer";
import { CmsPageRecord } from "../lib/cms";
import { getCachedCmsPage } from "../lib/cmsServer";

const FALLBACK_ABOUT: CmsPageRecord = {
  slug: "about",
  title: "Nigeria's Fastest Direct Classifieds & Storefront Marketplace",
  badge: "About JI AFRICA LIMITED",
  subtitle:
    "Built to remove friction from local and regional commerce, ji.africa connects verified merchants and everyday sellers directly with buyers across all 36 states and 774 Local Government Areas.",
  content: `<h2>Zero-Commission Direct Deals</h2>
<p>Buyers connect straight with sellers via WhatsApp or phone call—negotiate prices, inspect items in person, and close deals with zero middleman fees.</p>
<h2>Verified Seller Storefronts</h2>
<p>Every merchant receives a custom shareable shop link (e.g. ji.africa/shop/username), buyer review ratings, and KYC verification badges.</p>
<h2>Hyper-Local 774 LGA Search</h2>
<p>Filter listings down to your exact city or Local Government Area across Abuja, Lagos, Kaduna, Kano, Rivers, and beyond.</p>
<h2>JI Trust Physical Goods Escrow &amp; Featured Collaborations</h2>
<p>Shop physical goods remotely with 72-hour inspection protection through JI Trust Escrow, and partner with our team for free editorial Featured Collaborations on the homepage.</p>`,
  status: "published",
  is_system: true,
  footer_column: "about",
};

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getCachedCmsPage("about")) || FALLBACK_ABOUT;
  return {
    title: page.seo_title || `${page.title} — ji.africa`,
    description: page.seo_description || page.subtitle || undefined,
  };
}

export default async function AboutPage() {
  const page = (await getCachedCmsPage("about")) || FALLBACK_ABOUT;
  return <CmsPageRenderer page={page} variant="hero" showCta />;
}
