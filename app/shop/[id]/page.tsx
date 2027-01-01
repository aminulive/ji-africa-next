import { Suspense, cache } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ShopClient, { type InitialShopPayload } from "./ShopClient";

const API_URL = "https://ji-africa-backend.onrender.com/api";
const SITE_URL = "https://www.ji.africa";

type Props = {
  params: Promise<{ id: string }>;
};

const fetchShopOnServer = cache(async (identifier: string): Promise<InitialShopPayload | null> => {
  if (!identifier) return null;
  const safeShopTag = identifier.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  try {
    const res = await fetch(`${API_URL}/users/${encodeURIComponent(identifier)}/shop`, {
      next: safeShopTag
        ? { revalidate: 1800, tags: [`shop:${safeShopTag}`] }
        : { revalidate: 1800 },
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as InitialShopPayload;
    return data?.user ? data : null;
  } catch {
    return null;
  }
});

function optimizeOgImage(rawImg: string | null | undefined): string | undefined {
  if (!rawImg) return undefined;
  const full = rawImg.startsWith("http")
    ? rawImg
    : `https://ji-africa-backend.onrender.com${rawImg}`;
  if (full.includes("res.cloudinary.com/") && full.includes("/upload/") && !full.includes("/upload/w_")) {
    return full.replace("/upload/", "/upload/w_800,c_limit,q_auto:good,f_jpg/");
  }
  return full;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const identifier = decodeURIComponent(id || "");

  try {
    const data = await fetchShopOnServer(identifier);
    const user = data?.user;
    if (user) {
      const displayName = user.shop_name || user.full_name || "Seller Storefront";
      const verifiedTag = user.is_verified ? " ✓ Verified Seller" : "";
      const title = `${displayName}${user.username ? ` (@${user.username})` : ""}${verifiedTag} | ji.africa`;
      const description =
        user.shop_description ||
        `Browse listings from ${displayName} in ${user.shop_address || "Nigeria"} on ji.africa.`;
      const ogImage = optimizeOgImage(user.shop_image || user.profile_image);
      const canonicalSlug = user.username || String(user.id || identifier);
      const canonicalUrl = `${SITE_URL}/shop/${encodeURIComponent(canonicalSlug)}`;

      return {
        title,
        description,
        alternates: {
          canonical: canonicalUrl,
        },
        openGraph: {
          title,
          description,
          url: canonicalUrl,
          siteName: "ji.africa",
          type: "profile",
          images: ogImage ? [{ url: ogImage, width: 800, height: 400, alt: displayName }] : [],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: ogImage ? [ogImage] : [],
        },
      };
    }
  } catch {}

  return {
    title: "Storefront | ji.africa",
    description: "Shop directly with verified sellers on ji.africa.",
  };
}

async function ShopLoader({ params }: Props) {
  const { id } = await params;
  const identifier = decodeURIComponent(id || "").trim();
  const initialShopData = await fetchShopOnServer(identifier);

  const canonicalHandle = String(initialShopData?.user?.username || "").trim();
  if (
    canonicalHandle &&
    /^[a-zA-Z0-9._-]+$/.test(canonicalHandle) &&
    identifier !== canonicalHandle
  ) {
    redirect(`/shop/${encodeURIComponent(canonicalHandle)}`);
  }

  return <ShopClient initialShopData={initialShopData} initialIdentifier={identifier} />;
}

export default function ShopPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto py-8 px-4 animate-pulse space-y-5">
          <div className="h-44 sm:h-52 rounded-2xl bg-gray-200 dark:bg-neutral-800" />
          <div className="h-24 rounded-2xl bg-gray-100 dark:bg-neutral-900" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-56 rounded-xl bg-gray-100 dark:bg-neutral-900" />
            ))}
          </div>
        </div>
      }
    >
      <ShopLoader params={params} />
    </Suspense>
  );
}
