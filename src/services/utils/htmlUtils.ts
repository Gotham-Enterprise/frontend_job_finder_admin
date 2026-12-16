/**
 * Sanitizes job description HTML by removing &nbsp;, empty tags, and excessive whitespace.
 */
export function sanitizeJobDescriptionHtml(html: string): string {
  if (!html || typeof html !== "string") return html;

  return (
    html
      // Replace non-breaking spaces with regular spaces
      .replace(/&nbsp;/gi, " ")
      .replace(/&#160;/g, " ")
      .replace(/\u00A0/g, " ")
      // Remove empty block/inline elements (with optional whitespace inside)
      .replace(/<(p|div|span|li|td|th|h[1-6])\s*>\s*<\/\1>/gi, "")
      // Collapse multiple spaces to single space
      .replace(/[ \t]+/g, " ")
      // Collapse multiple newlines to double newline (preserve paragraph breaks)
      .replace(/\n{3,}/g, "\n\n")
      // Trim whitespace from start/end
      .trim()
  );
}

/**
 * Strips all HTML tags and decodes common HTML entities into clean plain text.
 */
export function stripHtmlToPlainText(html: string | null | undefined): string {
  if (!html || typeof html !== "string") return "";

  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|tr|blockquote)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<\/li>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;|\u00A0/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&bull;/gi, "•")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
