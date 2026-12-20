import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

function isValidSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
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

  let body: { slug?: string; slugs?: unknown[] } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const revalidated: string[] = [];

  revalidatePath('/');
  revalidated.push('/');

  revalidatePath('/blog');
  revalidated.push('/blog');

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

  // Expire cached blog fetch entries immediately (not stale-while-revalidate)
  revalidateTag('blog', { expire: 0 });

  for (const slug of uniqueSlugs) {
    revalidatePath(`/blog/${slug}`);
    revalidateTag(`blog:${slug}`, { expire: 0 });
    revalidated.push(`/blog/${slug}`);
  }

  revalidatePath('/sitemap.xml');
  revalidated.push('/sitemap.xml');

  return NextResponse.json({
    ok: true,
    revalidated,
    at: new Date().toISOString(),
  });
}