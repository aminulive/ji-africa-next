import type { Metadata } from "next";
import ContactClient from "./ContactClient";
import { getCachedCmsPage } from "../lib/cmsServer";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCachedCmsPage("contact");
  return {
    title: page?.seo_title || "Contact Support — ji.africa",
    description:
      page?.seo_description ||
      page?.subtitle ||
      "Contact ji.africa support for seller verification, JI Trust Escrow, or safety reports.",
  };
}

export default async function ContactPage() {
  const page = await getCachedCmsPage("contact");
  return <ContactClient page={page} />;
}
