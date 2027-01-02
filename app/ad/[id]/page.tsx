import { API_BASE } from "@/app/lib/api";
import { permanentRedirect } from "next/navigation";
import { getAdPath, getAdUrl } from "../../lib/adUrl";
import { getCategoryPath } from "../../lib/categoryUrl";
import { getCachedSingleAd, getStaticAdParamsList } from "../../lib/adServer";
import { Suspense, cache } from "react";
import type { Metadata } from "next";
import AdDetailsClient from "../../components/AdDetailsClient";
import AdClientFallback from "../../components/AdClientFallback";
import AdLoadingPreview from "../../components/AdLoadingPreview";

function resolvePrimaryImage(rawImg: unknown): string {
  const fallback = "https://www.ji.africa/icon?v=3";
  if (!rawImg) return fallback;
  try {
    const parsed = typeof rawImg === "string" ? JSON.parse(rawImg) : rawImg;
    const first = Array.isArray(parsed) ? parsed[0] : rawImg;
    if (!first || typeof first !== "string") return fallback;
    const full = first.startsWith("http") ? first : `${API_BASE}${first}`;
    if (full.includes("res.cloudinary.com/") && full.includes("/upload/") && !full.includes("/upload/w_")) {
      return full.replace("/upload/", "/upload/w_800,c_limit,q_auto:good,f_jpg/");
    }
    return full;
  } catch {
    if (typeof rawImg === "string" && rawImg.startsWith("http")) return rawImg;
    return fallback;
  }
}

const fetchSingleAd = cache(async (id: string) => {
  return getCachedSingleAd(id);
});

export async function generateStaticParams() {
  return getStaticAdParamsList();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const ad = await fetchSingleAd(id);

  if (!ad) {
    return {
      title: "Listing Not Found | ji.africa",
      description: "Buy & Sell Clean Used Items Anywhere in Nigeria on ji.africa",
    };
  }

  const formattedPrice = `₦${Number(ad.price || 0).toLocaleString("en-NG")}`;
  const location = ad.shop_address || "Nigeria";
  const title = `${ad.title} — ${formattedPrice} in ${location} | ji.africa`;
  const specSummary = [ad.condition, ad.brand, ad.attributes?.model, ad.type]
    .filter(Boolean)
    .join(" • ");
  const description = [specSummary, ad.description]
    .filter(Boolean)
    .join(" — ")
    .slice(0, 180);
  const imageUrl = resolvePrimaryImage(ad.image);
  const canonicalUrl = getAdUrl(ad);

  return {
    title,
    description: description || `Buy ${ad.title} for ${formattedPrice} on ji.africa`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description: description || `Available in ${location} on ji.africa`,
      url: canonicalUrl,
      siteName: "ji.africa",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 800,
          height: 600,
          alt: ad.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description || `Available in ${location} on ji.africa`,
      images: [imageUrl],
    },
  };
}

async function AdLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const ad = await fetchSingleAd(decodedId);

  if (!ad) {
    return <AdClientFallback id={decodedId} />;
  }

  const similarAds: never[] = [];

  const canonicalPath = getAdPath(ad);
  if (canonicalPath !== `/ad/${decodedId}` && canonicalPath !== "/") {
    permanentRedirect(canonicalPath);
  }

  const canonicalUrl = getAdUrl(ad);
  const primaryImage = resolvePrimaryImage(ad.image);
  let allImages: string[] = [primaryImage];
  try {
    const parsed = typeof ad.image === "string" ? JSON.parse(ad.image) : ad.image;
    if (Array.isArray(parsed) && parsed.length > 0) {
      allImages = parsed
        .map((item) => resolvePrimaryImage(item))
        .filter(Boolean);
    }
  } catch {}
  const isAvailable = ad.status === "Available";
  const schemaCondition =
    String(ad.condition || "").toLowerCase().includes("new")
      ? "https://schema.org/NewCondition"
      : "https://schema.org/UsedCondition";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    sku: String(ad.id),
    url: canonicalUrl,
    name: ad.title,
    description: String(ad.description || `${ad.title} available on ji.africa`).slice(0, 500),
    image: allImages,
    brand: ad.brand ? { "@type": "Brand", name: ad.brand } : undefined,
    category: [ad.category_name, ad.subcategory].filter(Boolean).join(" > ") || undefined,
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "NGN",
      price: Number(ad.price || 0),
      itemCondition: schemaCondition,
      availability: isAvailable
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: ad.seller_shop_name || ad.seller_name || "ji.africa Seller",
      },
    },
  };

  const breadcrumbItems: Array<{
    "@type": string;
    position: number;
    name: string;
    item: string;
  }> = [{ "@type": "ListItem", position: 1, name: "Home", item: "https://www.ji.africa" }];

  if (ad.category_name) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: ad.category_name,
      item: `https://www.ji.africa${getCategoryPath({ id: ad.category_id ?? undefined, name: ad.category_name })}`,
    });
  }
  if (ad.category_name && ad.subcategory) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: ad.subcategory,
      item: `https://www.ji.africa${getCategoryPath({ id: ad.category_id ?? undefined, name: ad.category_name }, ad.subcategory)}`,
    });
  }
  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: ad.title,
    item: canonicalUrl,
  });

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <AdDetailsClient ad={ad} similarAds={similarAds} />
    </>
  );
}

export default function AdDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdLoadingPreview />}>
      <AdLoader params={params} />
    </Suspense>
  );
}