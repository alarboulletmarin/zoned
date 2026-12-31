/** Site-wide share card when a route has no dedicated one. Filename under public/. */
export const DEFAULT_OG_IMAGE_FILE = "og-image.png";

/**
 * Exact route path -> share card filename under public/, shared by the static
 * shells (generate-route-meta.ts) and the runtime fallback in <SEOHead>.
 */
const SECTION_CARDS: Readonly<Record<string, string>> = {
  "/library": "og-library.png",
  "/library/draw": "og-library.png",
  "/calculators": "og-calculators.png",
  "/plan/new/prebuilt": "og-plans.png",
  "/plan/new": "og-plans.png",
  "/plans/methodology": "og-plans.png",
  "/weeks/new/prebuilt": "og-plans.png",
  "/learn": "og-learn.png",
  "/methodology": "og-learn.png",
  "/glossary": "og-learn.png",
  "/guides": "og-learn.png",
  "/guides/race-prep": "og-learn.png",
  "/guides/warmup": "og-learn.png",
  "/race-simulator": "og-race-simulator.png",
  "/collections": "og-library.png",
  "/nutrition": "og-learn.png",
};

/** Detail prefixes whose pages all use their section's card, not a per-item card. */
const SECTION_CARD_PREFIXES: ReadonlyArray<readonly [string, string]> = [
  ["/calculators/", "og-calculators.png"],
  ["/glossary/", "og-learn.png"],
  ["/learn/", "og-learn.png"],
  ["/collections/", "og-library.png"],
  ["/plan/prebuilt/", "og-plans.png"],
  ["/weeks/prebuilt/", "og-plans.png"],
];

/**
 * Share card filename under public/ for a route path (locale and query params
 * are not part of canonical paths; query/hash and trailing slashes are stripped
 * defensively). Workout detail pages pass their per-session ogImage explicitly
 * and are deliberately not mapped here.
 */
export function routeOgImageFile(pathname: string): string {
  const path = (pathname || "/").split(/[?#]/)[0] || "/";
  const bare = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const exact = Object.hasOwn(SECTION_CARDS, bare) ? SECTION_CARDS[bare] : undefined;
  if (exact !== undefined) return exact;
  for (const [prefix, file] of SECTION_CARD_PREFIXES) {
    if (bare.startsWith(prefix)) return file;
  }
  return DEFAULT_OG_IMAGE_FILE;
}

/** Relative ogImage value ("/og-*.png") for SEOHead when a page omits the prop. */
export function defaultOgImagePath(pathname: string): string {
  return `/${routeOgImageFile(pathname)}`;
}
