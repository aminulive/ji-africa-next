import type { Metadata } from "next";
import CmsPageRenderer from "../components/CmsPageRenderer";
import { CmsPageRecord } from "../lib/cms";
import { getCachedCmsPage } from "../lib/cmsServer";

const FALLBACK_TERMS: CmsPageRecord = {
  slug: "terms",
  title: "Terms of Service & Safety Guidelines",
  badge: "Last Updated: December 2026 • JI AFRICA LIMITED",
  subtitle: "Marketplace rules, prohibited items, and buyer safety guidelines.",
  content: `<h2>1. Marketplace Role</h2>
<p>ji.africa operates as an online classifieds and storefront venue enabling buyers and sellers in Nigeria to discover goods and services. Transactions are negotiated and settled directly between buyers and sellers, or via optional JI Trust Escrow protection.</p>
<h2>2. Prohibited Listings</h2>
<p>Users must not list stolen goods, weapons, firearms, ammunition, illicit narcotics, counterfeit currency, adult/escort services, or fraudulent financial schemes. Listings containing prohibited terms are automatically flagged and held for moderation.</p>
<h2>3. Buyer Safety Rules</h2>
<p>Always meet sellers in secure, public daylight locations. Inspect items thoroughly before releasing cash or bank transfers, or use JI Trust Escrow when buying remotely.</p>
<h2>4. JI Trust Physical Goods Escrow &amp; Featured Collaborations</h2>
<p>JI Trust Escrow applies exclusively to physical goods and real-world inspection, holding buyer funds safely until delivery and a 72-hour inspection window are completed. Posting listings and applying for editorial Homepage Featured Collaborations on ji.africa are completely free.</p>`,
  status: "published",
  is_system: true,
  footer_column: "about",
};

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getCachedCmsPage("terms")) || FALLBACK_TERMS;
  return {
    title: page.seo_title || `${page.title} — ji.africa`,
    description: page.seo_description || page.subtitle || undefined,
  };
}

export default async function TermsPage() {
  const page = (await getCachedCmsPage("terms")) || FALLBACK_TERMS;
  return <CmsPageRenderer page={page} variant="document" />;
}
