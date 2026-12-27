import type { Metadata } from "next";
import CmsPageRenderer from "../components/CmsPageRenderer";
import { CmsPageRecord } from "../lib/cms";
import { getCachedCmsPage } from "../lib/cmsServer";

const FALLBACK_PRIVACY: CmsPageRecord = {
  slug: "privacy",
  title: "Privacy Policy",
  badge: "Effective Date: December 2026 • Compliant with the Nigeria Data Protection Act (NDPA)",
  subtitle: "How JI AFRICA LIMITED collects, safeguards, and uses your data.",
  content: `<h2>1. Information We Collect</h2>
<p>When you create an account or storefront on ji.africa, we collect your name, email address, phone number, shop address, uploaded listing photos, optional KYC verification documents, and device sign-in metadata used to protect your account against unauthorized access.</p>
<h2>2. How We Use Your Data</h2>
<p>Your public shop profile and contact phone number are displayed on your adverts so prospective buyers can call or message you on WhatsApp. We never sell your personal data to third-party data brokers.</p>
<h2>3. Security &amp; Account Control</h2>
<p>Passwords are encrypted using bcrypt hashing, media assets are hosted securely on Cloudinary, and new-device login alerts notify you immediately of unfamiliar sign-ins. You may update your profile or request account deletion anytime via support@ji.africa.</p>`,
  status: "published",
  is_system: true,
  footer_column: "about",
};

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getCachedCmsPage("privacy")) || FALLBACK_PRIVACY;
  return {
    title: page.seo_title || `${page.title} — ji.africa`,
    description: page.seo_description || page.subtitle || undefined,
  };
}

export default async function PrivacyPage() {
  const page = (await getCachedCmsPage("privacy")) || FALLBACK_PRIVACY;
  return <CmsPageRenderer page={page} variant="document" />;
}
