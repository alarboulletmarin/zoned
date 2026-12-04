import { DEFAULT_LANGUAGE } from "../src/i18n/languages";

/** Public content anchors that would leave the rendered language. */
export function unlocalizedContentLinks(html: string, lang: string): string[] {
  if (lang === DEFAULT_LANGUAGE) return [];
  const invalid = new Set<string>();
  for (const match of html.matchAll(/<a\b[^>]*\bhref=["']([^"']*)["']/gi)) {
    const href = match[1].replace(/&(?:amp|#38|#x26);/gi, "&");
    const url = new URL(href, "https://zoned.run");
    if (url.origin !== "https://zoned.run") continue;
    if (!/^\/(?:workout\/[A-Z]+-\d+\/?$|(?:glossary|learn|collections)(?:\/|$))/.test(url.pathname)) continue;
    if (url.searchParams.get("lang") !== lang) invalid.add(href);
  }
  return [...invalid];
}
