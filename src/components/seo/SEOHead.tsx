import { useEffect } from "react";
import { DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_CODES, localePath } from "@/i18n/languages";
import { useLanguage, pickLocaleValue } from "@/lib/i18n-utils";
import { defaultOgImagePath } from "@/lib/seo/og-image";

const SITE_URL = "https://zoned.run";
const SITE_NAME = "Zoned";
const TWITTER_HANDLE = "@zoned_run";

interface SEOHeadProps {
  title?: string;
  description?: string;
  canonical?: string;
  ogImage?: string;
  ogType?: "website" | "article";
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  /** Article-specific metadata. Improves rich-snippet quality on /learn pages. */
  article?: {
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    section?: string;
    tags?: string[];
  };
}

/**
 * SEOHead renders document metadata using React 19's native auto-hoisting:
 * <title>, <meta>, <link>, and <script> rendered anywhere in the tree get
 * lifted into <head>. The big win vs react-helmet-async is that the tags
 * are part of the JSX tree from the very first render, so:
 *   - The prerender pass captures them in page.content() without timing
 *     hacks (no useEffect race).
 *   - Crawlers that execute JS see the real metadata immediately.
 *   - StrictMode double-renders no longer create duplicate/missing tags.
 *
 * The only thing we still touch imperatively is <html lang>, since that
 * attribute can't be expressed as a hoistable head tag.
 */
export function SEOHead({
  title,
  description,
  canonical,
  ogImage,
  ogType = "website",
  noindex = false,
  jsonLd,
  article,
}: SEOHeadProps) {
  const lang = useLanguage();

  // <html lang> can't be hoisted, so we set it imperatively.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const fullTitle = title
    ? `${title} | ${SITE_NAME}`
    : `${SITE_NAME}, ${pickLocaleValue({ en: "Science-Based Running Workouts", fr: "Séances de course scientifiques par zones", it: "Sedute di corsa per zone, basate sulla scienza", de: "Wissenschaftlich fundierte Laufeinheiten nach Zonen", es: "Sesiones de carrera por zonas con base científica" }, lang)}`;

  const baseLoc = canonical || "/";

  // Each locale URL canonicalises to itself. An alternate that points at its
  // counterpart is not an alternate, Google files it under "page with proper
  // canonical tag" and the locale never gets indexed, which is what kept the
  // whole English side out of the index.
  //
  // Derived from the active language rather than location.search on purpose:
  // several pages sync their state into the query string by rebuilding it from
  // scratch (LibraryPage, the calculators), which drops `lang` shortly after
  // mount. i18n.language survives that. The two agree for every crawler
  // anyway, with an empty localStorage the language can only come from the
  // URL, which agrees with the registered language.
  const canonicalUrl = `${SITE_URL}${localePath(baseLoc, lang)}`;

  const locale = LANGUAGES[lang].ogLocale;
  // Pages without an explicit card use their section's card, the same mapping
  // the static route shells are built from (src/lib/seo/og-image.ts).
  const cardImage = ogImage ?? defaultOgImagePath(baseLoc);
  const fullOgImage = cardImage.startsWith("http") ? cardImage : `${SITE_URL}${cardImage}`;
  const desc = description ?? "";

  // Site-wide JSON-LD (WebSite + Organization). Every page gets these for
  // free; route-specific schemas (Article, ExercisePlan, HowTo, etc.) layer
  // on top via the `jsonLd` prop.
  const baseLd: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: LANGUAGE_CODES.map((code) => LANGUAGES[code].hreflang),
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/library?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/pwa-512x512.png`,
      founder: { "@type": "Person", name: "Andrea Larboullet-Marin" },
      sameAs: ["https://github.com/alarboulletmarin/zoned"],
    },
  ];

  const pageLd = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  const allLd = [...baseLd, ...pageLd];

  return (
    <>
      {/* Primary --------------------------------------------------------- */}
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta name="author" content="Andrea Larboullet-Marin" />
      <meta name="publisher" content={SITE_NAME} />
      <meta
        name="robots"
        content={
          noindex
            ? "noindex, nofollow"
            : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
        }
      />
      <link rel="canonical" href={canonicalUrl} />

      {/* Hreflang -------------------------------------------------------- */}
      {LANGUAGE_CODES.map((code) => (
        <link key={code} rel="alternate" hrefLang={LANGUAGES[code].hreflang} href={`${SITE_URL}${localePath(baseLoc, code)}`} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={`${SITE_URL}${localePath(baseLoc, DEFAULT_LANGUAGE)}`} />

      {/* Open Graph ------------------------------------------------------ */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={fullOgImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:alt" content={fullTitle} />
      <meta property="og:locale" content={locale} />
      {LANGUAGE_CODES.filter((code) => code !== lang).map((code) => (
        <meta key={code} property="og:locale:alternate" content={LANGUAGES[code].ogLocale} />
      ))}

      {/* Article-specific OG -------------------------------------------- */}
      {ogType === "article" && article?.publishedTime && (
        <meta property="article:published_time" content={article.publishedTime} />
      )}
      {ogType === "article" && article?.modifiedTime && (
        <meta property="article:modified_time" content={article.modifiedTime} />
      )}
      {ogType === "article" && article?.author && (
        <meta property="article:author" content={article.author} />
      )}
      {ogType === "article" && article?.section && (
        <meta property="article:section" content={article.section} />
      )}
      {ogType === "article" &&
        article?.tags?.map((tag) => (
          <meta key={`tag-${tag}`} property="article:tag" content={tag} />
        ))}

      {/* Twitter Card --------------------------------------------------- */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content={TWITTER_HANDLE} />
      <meta name="twitter:creator" content={TWITTER_HANDLE} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={fullOgImage} />
      <meta name="twitter:image:alt" content={fullTitle} />

      {/* JSON-LD -------------------------------------------------------- */}
      {allLd.map((ld, i) => (
        <script
          key={`ld-${i}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ "@context": "https://schema.org", ...ld }),
          }}
        />
      ))}
    </>
  );
}
