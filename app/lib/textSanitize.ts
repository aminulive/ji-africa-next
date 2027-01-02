/**
 * Strips raw HTML tags, MS Word CSS blocks (/* Font Definitions * /, @font-face,
 * p.MsoNormal { ... }), HTML entities, and CJ trailing section headers from ad descriptions
 * so card previews and detail pages always render clean, human-readable text.
 */
export function cleanAdDescription(raw: unknown): string {
  const input = String(raw || "");
  if (!input.trim()) return "";

  return input
    // Remove <style> / <script> / <xml> blocks completely
    .replace(/<(style|script|xml)\b[\s\S]*?<\/\1>/gi, " ")
    // Remove HTML comments including Word conditional comments <!--[if ...]>...<![endif]-->
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Remove CSS block comments like /* Font Definitions */ or /* Style Definitions */
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    // Remove CSS @-rules like @font-face { ... }, @page { ... }, @list ... { ... }
    .replace(/@[a-z-]+[^{;]*\{[^{}]*\}/gi, " ")
    // Remove CSS selector rule blocks like p.MsoNormal, li.MsoNormal { margin: 0; ... }
    .replace(/(?:^|\s)[.#a-z0-9_,\s:>+~-]{1,120}\{[^{}]*:[^{}]*\}/gi, " ")
    // Strip remaining HTML tags
    .replace(/<[^>]+>/g, " ")
    // Decode common HTML entities
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    // Strip trailing boilerplate headers from supplier imports
    .replace(/\b(?:Product\s*Image|Size\s*Information|Packing\s*List)\s*:?\s*$/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
