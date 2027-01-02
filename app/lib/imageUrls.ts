import { API_BASE } from "./api";

const DEFAULT_API_BASE = API_BASE;

export function flattenImageUrls(input: unknown, depth = 0): string[] {
  if (!input || depth > 6) return [];

  if (Array.isArray(input)) {
    const out: string[] = [];
    for (const item of input) {
      out.push(...flattenImageUrls(item, depth + 1));
    }
    return Array.from(new Set(out));
  }

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];

    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith('"') && trimmed.endsWith('"'))
    ) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        return flattenImageUrls(parsed, depth + 1);
      } catch {
        const matches = trimmed.match(/https?:\/\/[^"'\s,\]]+/gi);
        return matches && matches.length > 0 ? Array.from(new Set(matches)) : [];
      }
    }

    if (trimmed.startsWith("[")) {
      const matches = trimmed.match(/https?:\/\/[^"'\s,\]]+/gi);
      return matches && matches.length > 0 ? Array.from(new Set(matches)) : [];
    }

    return [trimmed];
  }

  return [];
}

export function resolveImageUrl(pathStr: string, apiBase = DEFAULT_API_BASE): string {
  const clean = String(pathStr || "").trim();
  if (!clean) return "";
  if (
    clean.startsWith("http://") ||
    clean.startsWith("https://") ||
    clean.startsWith("data:") ||
    clean.startsWith("blob:")
  ) {
    return clean;
  }
  if (clean.startsWith("/")) {
    return `${apiBase}${clean}`;
  }
  return "";
}

export function extractResolvedImageUrls(
  input: unknown,
  apiBase = DEFAULT_API_BASE
): string[] {
  return flattenImageUrls(input)
    .map((u) => resolveImageUrl(u, apiBase))
    .filter(Boolean);
}
