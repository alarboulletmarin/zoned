const START = "<!-- default-seo:start -->";
const END = "<!-- default-seo:end -->";

/** Replace the metadata inside the generated shell's SEO markers. */
export function replaceDefaultSeo(html: string, metadata: string): string {
  const start = html.indexOf(START);
  const end = html.indexOf(END);
  if (start === -1 || end < start + START.length) {
    throw new Error("Missing static SEO block markers in the HTML shell");
  }
  return html.slice(0, start + START.length) + "\n" + metadata + "\n    " + html.slice(end);
}
