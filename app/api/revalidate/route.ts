import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_STATIC_TAGS = new Set([
  'blog',
  'site-branding',
  'site-cms',
  'categories',
  'ads',
  'featured-ads',
  'ad-details-all',
]);
const SAFE_PATH_RE = /^\/[a-zA-Z0-9/_.-]*$/;
const SAFE_SLUG_RE = /^[a-zA-Z0-9_-]+$/;

function isValidSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function isSafePath(p: string): boolean {
  return SAFE_PATH_RE.test(p) && !p.includes('..');
}

export async function POST(req: NextRequest) {
  const expected = (process.env.REVALIDATE_SECRET || '').trim();
  if (!expected) {
    return NextResponse.json(
      { error: 'REVALIDATE_SECRET is not configured.' },
      { status: 503 }
    );
  }

  const provided = (req.headers.get('x-revalidate-secret') || '').trim();
  if (!provided || !isValidSecret(provided, expected)) {
    return NextResponse.json({ error: 'Invalid secret.' }, { status: 401 });
  }

  let body: {
    scope?: unknown;
    adId?: unknown;
    adIds?: unknown[];
    purgeAllAds?: unknown;
    slug?: unknown;
    slugs?: unknown[];
    tags?: unknown[];
    paths?: unknown[];
  } = {};

  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const scope = typeof body.scope === 'string' ? body.scope.trim().toLowerCase() : 'blog';
  const rawTags = Array.isArray(body.tags)
    ? body.tags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];
  const rawPaths = Array.isArray(body.paths)
    ? body.paths
        .filter((p): p is string => typeof p === 'string')
        .map((p) => p.trim())
        .filter(isSafePath)
    : [];

  const revalidated: string[] = [];
  const seenPaths = new Set<string>();
  const revalidatePagePath = (p: string) => {
    if (seenPaths.has(p)) return;
    seenPaths.add(p);
    revalidatePath(p);
    revalidated.push(p);
  };

  const wantsBranding = scope === 'branding' || rawTags.includes('site-branding');
  const wantsFeatured = scope === 'featured';
  const wantsCms =
    scope === 'cms' ||
    rawTags.includes('site-cms') ||
    rawTags.includes('categories');
  const wantsAd = scope === 'ad' || scope === 'ads' || rawTags.includes('ads');

  if (wantsFeatured) {
    // Scoped strictly to featured ads — never invalidates site-cms, categories, RootLayout, or sitemap.xml
    revalidateTag('featured-ads', 'max');
    revalidated.push('tag:featured-ads');
    revalidatePagePath('/');
    revalidatePagePath('/featured');

    for (const p of rawPaths) {
      revalidatePagePath(p);
    }
  }

  if (wantsCms) {
    revalidateTag('site-cms', { expire: 0 });
    revalidated.push('tag:site-cms');

    revalidateTag('categories', { expire: 0 });
    revalidated.push('tag:categories');

    if (rawTags.includes('featured-ads')) {
      revalidateTag('featured-ads', 'max');
      revalidated.push('tag:featured-ads');
      revalidatePagePath('/featured');
    }

    revalidatePagePath('/');
    revalidatePagePath('/about');
    revalidatePagePath('/terms');
    revalidatePagePath('/privacy');
    revalidatePagePath('/contact');
    revalidatePath('/p/[slug]', 'page');
    revalidated.push('/p/[slug]');
    revalidatePath('/category/[slug]', 'page');
    revalidated.push('/category/[slug]');
    revalidatePagePath('/sitemap.xml');

    for (const p of rawPaths) {
      revalidatePagePath(p);
    }
  }

  if (wantsBranding) {
    revalidateTag('site-branding', { expire: 0 });
    revalidated.push('tag:site-branding');

    revalidatePath('/', 'layout');
    revalidated.push('layout:/');

    revalidatePagePath('/');
    revalidatePagePath('/login');
    revalidatePagePath('/manifest.webmanifest');

    for (const p of rawPaths) {
      revalidatePagePath(p);
    }
  }

  if (wantsAd) {
    // Use stale-while-revalidate ('max') on broad collection tags to prevent cache stampedes,
    // while immediately expiring ({ expire: 0 }) the specific edited ad's page tags below.
    revalidateTag('ads', 'max');
    revalidated.push('tag:ads');

    const rawAdIds: string[] = [];
    if (typeof body.adId === 'number' || typeof body.adId === 'string') {
      rawAdIds.push(String(body.adId));
    }
    if (Array.isArray(body.adIds)) {
      for (const item of body.adIds) {
        if (typeof item === 'number' || typeof item === 'string') {
          rawAdIds.push(String(item));
        }
      }
    }
    const uniqueAdIds = [
      ...new Set(
        rawAdIds
          .map((id) => id.trim())
          .filter((id) => Boolean(id) && SAFE_SLUG_RE.test(id))
      ),
    ];

    for (const adId of uniqueAdIds) {
      revalidateTag(`ad:${adId}`, { expire: 0 });
      revalidated.push(`tag:ad:${adId}`);
      revalidatePagePath(`/ad/${adId}`);
    }

    const rawAdSlugs: string[] = [];
    if (typeof body.slug === 'string') rawAdSlugs.push(body.slug);
    if (Array.isArray(body.slugs)) {
      for (const item of body.slugs) {
        if (typeof item === 'string') rawAdSlugs.push(item);
      }
    }
    const uniqueAdSlugs = [
      ...new Set(
        rawAdSlugs
          .map((s) => s.trim())
          .filter((s) => Boolean(s) && SAFE_SLUG_RE.test(s))
      ),
    ];

    for (const slug of uniqueAdSlugs) {
      revalidateTag(`ad:${slug}`, { expire: 0 });
      revalidated.push(`tag:ad:${slug}`);
      revalidatePagePath(`/ad/${slug}`);
    }

    // Only invalidate ALL /ad/[id] entries when explicitly requested (prevents accidental mass cache wipes)
    if (body.purgeAllAds === true || rawTags.includes('ad-details-all')) {
      revalidateTag('ad-details-all', { expire: 0 });
      revalidated.push('tag:ad-details-all');
      revalidatePath('/ad/[id]', 'page');
      revalidated.push('/ad/[id]');
    }
    if (rawTags.includes('featured-ads')) {
      revalidateTag('featured-ads', 'max');
      revalidated.push('tag:featured-ads');
      revalidatePagePath('/featured');
    }
    revalidatePagePath('/');

    for (const p of rawPaths) {
      revalidatePagePath(p);
    }
  }

  // Keep existing blog revalidation behavior unless this is strictly a branding, cms, featured, or ad call
  if (
    scope !== 'branding' &&
    scope !== 'cms' &&
    scope !== 'featured' &&
    scope !== 'ad' &&
    scope !== 'ads'
  ) {
    revalidatePagePath('/');
    revalidatePagePath('/blog');

    revalidatePath('/blog/[slug]', 'page');
    revalidated.push('/blog/[slug]');

    const rawList: string[] = [];
    if (typeof body.slug === 'string') rawList.push(body.slug);
    if (Array.isArray(body.slugs)) {
      for (const item of body.slugs) {
        if (typeof item === 'string') rawList.push(item);
      }
    }

    const uniqueSlugs = [
      ...new Set(
        rawList
          .map((s) => s.trim())
          .filter((s) => Boolean(s) && SAFE_SLUG_RE.test(s))
      ),
    ];

    revalidateTag('blog', { expire: 0 });

    for (const slug of uniqueSlugs) {
      revalidatePagePath(`/blog/${slug}`);
      revalidateTag(`blog:${slug}`, { expire: 0 });
    }

    revalidatePagePath('/sitemap.xml');
  }

  // Support any additional explicitly allowlisted tags
  for (const tag of rawTags) {
    if (
      tag === 'site-branding' ||
      tag === 'blog' ||
      tag === 'ads' ||
      tag === 'featured-ads' ||
      tag === 'ad-details-all'
    ) {
      continue;
    }
    if (
      ALLOWED_STATIC_TAGS.has(tag) ||
      /^blog:[a-zA-Z0-9_-]+$/.test(tag) ||
      /^ad:[a-zA-Z0-9_-]+$/.test(tag) ||
      /^shop:[a-zA-Z0-9_-]+$/.test(tag)
    ) {
      revalidateTag(tag, { expire: 0 });
      revalidated.push(`tag:${tag}`);
    }
  }

  return NextResponse.json({
    ok: true,
    scope,
    revalidated,
    at: new Date().toISOString(),
  });
}