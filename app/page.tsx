import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import MarketplaceFeed from './components/MarketplaceFeed';
import LatestGuidesStrip from './components/LatestGuidesStrip';
import { getCachedSiteCms } from './lib/cmsServer';
import { getCachedFeaturedAds } from './lib/adServer';

async function getCategories() {
  try {
    const res = await fetch('https://ji-africa-backend.onrender.com/api/categories', {
      next: { revalidate: 900, tags: ['categories'] },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getAds() {
  try {
    const res = await fetch('https://ji-africa-backend.onrender.com/api/ads?page=1&limit=20&sort=trending', {
      next: { revalidate: 1800, tags: ['ads'] },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.ads || [];
  } catch {
    return [];
  }
}

async function getLatestBlogPosts() {
  try {
    const res = await fetch('https://ji-africa-backend.onrender.com/api/blog', {
      next: { revalidate: 3600, tags: ['blog'] },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return [...data]
      .filter((p) => p && p.slug)
      .sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      )
      .slice(0, 4);
  } catch {
    return [];
  }
}

async function HomeFeedLoader() {
  const [categories, ads, featuredData, latestPosts, cms] = await Promise.all([
    getCategories(),
    getAds(),
    getCachedFeaturedAds(24),
    getLatestBlogPosts(),
    getCachedSiteCms(),
  ]);
  return (
    <>
      <MarketplaceFeed
        initialCategories={categories}
        initialAds={ads}
        initialFeaturedAds={featuredData.ads}
      />
      {cms.homepageSections.showLatestGuides && <LatestGuidesStrip posts={latestPosts} />}
    </>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
        </div>
      }
    >
      <HomeFeedLoader />
    </Suspense>
  );
}
