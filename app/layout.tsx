import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AnnouncementBar from "./components/AnnouncementBar";
import NavigationProgress from "./components/NavigationProgress";
import LazyGlobalWidgets from "./components/LazyGlobalWidgets";
import { SiteBrandingProvider } from "./components/SiteBrandingProvider";
import { SiteCmsProvider } from "./components/SiteCmsProvider";
import { getResolvedFaviconHref } from "./lib/branding";
import { getCachedSiteBranding } from "./lib/brandingServer";
import { getCachedSiteCms } from "./lib/cmsServer";
import { API_BASE } from "./lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const [branding, cms] = await Promise.all([
    getCachedSiteBranding(),
    getCachedSiteCms(),
  ]);
  const siteName = branding.siteName || "ji.africa";
  const faviconHref = getResolvedFaviconHref(branding);
  const hasCustomFavicon = Boolean(branding.faviconUrl);
  const cleanPath = faviconHref.split("?")[0].split("#")[0].toLowerCase();
  const faviconType =
    branding.faviconMime ||
    (cleanPath.endsWith(".ico") ? "image/x-icon" : "image/png");

  const iconEntry = hasCustomFavicon
    ? { url: faviconHref, type: faviconType }
    : { url: "/icon?v=3", type: "image/png", sizes: "64x64" };

  const title =
    cms.global.metaTitle || `${siteName} - Nigeria's Fast Classifieds Marketplace`;
  const description =
    cms.global.metaDescription || "Buy & Sell Clean Used Items Anywhere in Nigeria";
  const ogImage =
    cms.global.ogImageUrl ||
    branding.logoLightUrl ||
    "https://www.ji.africa/icon?v=3";

  return {
    metadataBase: new URL("https://www.ji.africa"),
    title,
    description,
    alternates: {
      canonical: "https://www.ji.africa",
    },
    openGraph: {
      title,
      description,
      url: "https://www.ji.africa",
      siteName,
      type: "website",
      locale: "en_NG",
      images: [{ url: ogImage, alt: siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    icons: {
      icon: [iconEntry],
      shortcut: faviconHref,
      apple: faviconHref,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [branding, cms] = await Promise.all([
    getCachedSiteBranding(),
    getCachedSiteCms(),
  ]);

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: branding.siteName || "ji.africa",
    url: "https://www.ji.africa",
    logo: branding.logoLightUrl || "https://www.ji.africa/icon?v=3",
    sameAs: Object.values(cms.footer.socialLinks || {}).filter(Boolean),
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: branding.siteName || "ji.africa",
    url: "https://www.ji.africa",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://www.ji.africa/?search={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href={API_BASE} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  if (localStorage.getItem('ji_theme') === 'dark') {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-brand-bg text-brand-dark antialiased flex flex-col min-h-screen overflow-x-clip transition-colors duration-200">
        <SiteBrandingProvider initialBranding={branding}>
          <SiteCmsProvider initialCms={cms}>
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <div className="sticky top-0 z-50 w-full">
              <AnnouncementBar />
              <Navbar />
            </div>
            <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-5 lg:px-6 pt-4 pb-20 md:pb-4 min-h-[85vh]">
              {children}
            </main>
            <Footer />
            <LazyGlobalWidgets />
          </SiteCmsProvider>
        </SiteBrandingProvider>
      </body>
    </html>
  );
}
