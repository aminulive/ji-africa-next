import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_STATIC_TAGS = new Set(['blog', 'site-branding']);
const SAFE_PATH_RE = /^\/[a-zA-Z0-9/_.-]*$/;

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

  // Keep existing blog revalidation behavior unless this is strictly a branding call
  if (scope !== 'branding') {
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
          .filter((s) => Boolean(s) && /^[a-zA-Z0-9_-]+$/.test(s))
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
    if (tag === 'site-branding' || tag === 'blog') continue;
    if (ALLOWED_STATIC_TAGS.has(tag) || /^blog:[a-zA-Z0-9_-]+$/.test(tag)) {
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