import { NextResponse } from "next/server";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://ji-africa-backend.onrender.com/api";

export async function GET() {
  let siteKey = String(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
      process.env.TURNSTILE_SITE_KEY ||
      ""
  ).trim();

  if (!siteKey) {
    try {
      const res = await fetch(`${API_URL}/auth/security-config`, {
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = (await res.json()) as { turnstileSiteKey?: string };
        if (typeof data?.turnstileSiteKey === "string" && data.turnstileSiteKey.trim()) {
          siteKey = data.turnstileSiteKey.trim();
        }
      }
    } catch {}
  }

  return NextResponse.json(
    {
      turnstileSiteKey: siteKey,
      turnstileEnabled: siteKey.length > 0,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
