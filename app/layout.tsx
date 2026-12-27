import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AnnouncementBar from "./components/AnnouncementBar";
import NavigationProgress from "./components/NavigationProgress";
import PwaInstallBanner from "./components/PwaInstallBanner";
import FeedbackWidget from "./components/FeedbackWidget";
import GoogleAuthWrapper from "./components/GoogleAuthWrapper";
import { SiteBrandingProvider } from "./components/SiteBrandingProvider";
import { SiteCmsProvider } from "./components/SiteCmsProvider";
import { getResolvedFaviconHref } from "./lib/branding";
import { getCachedSiteBranding } from "./lib/brandingServer";
import { getCachedSiteCms } from "./lib/cmsServer";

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

  return {
    metadataBase: new URL("https://www.ji.africa"),
    title,
    description,
    openGraph: cms.global.ogImageUrl
      ? {
          title,
          description,
          images: [{ url: cms.global.ogImageUrl }],
        }
      : { title, description },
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

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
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
      <body className="bg-brand-bg text-brand-dark antialiased flex flex-col min-h-screen transition-colors duration-200">
        <SiteBrandingProvider initialBranding={branding}>
          <SiteCmsProvider initialCms={cms}>
            <GoogleAuthWrapper>
              <Suspense fallback={null}>
                <NavigationProgress />
              </Suspense>
              <AnnouncementBar />
              <Navbar />
              <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-5 lg:px-6 py-4 min-h-[85vh]">
                {children}
              </main>
              <Footer />
              <PwaInstallBanner />
              <Suspense fallback={null}>
                <FeedbackWidget />
              </Suspense>
            </GoogleAuthWrapper>
          </SiteCmsProvider>
        </SiteBrandingProvider>
      </body>
    </html>
  );
}
