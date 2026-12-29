import measuredCoverage from "./coverage.json";

/** Shared by the runtime and build scripts: no browser or i18next dependency. */
export const LANGUAGES = {
  fr: { label: "Français", suffix: "", dateLocale: "fr-FR", hreflang: "fr-FR", ogLocale: "fr_FR", decimalComma: true, required: true },
  en: { label: "English", suffix: "En", dateLocale: "en-GB", hreflang: "en-US", ogLocale: "en_US", decimalComma: false, required: true },
  it: { label: "Italiano", suffix: "It", dateLocale: "it-IT", hreflang: "it-IT", ogLocale: "it_IT", decimalComma: true, required: false, translators: ["gabrielestenico"], review: ["terms", "address", "warnings"] },
  de: { label: "Deutsch", suffix: "De", dateLocale: "de-DE", hreflang: "de-DE", ogLocale: "de_DE", decimalComma: true, required: false, translators: ["alarboulletmarin"], review: ["terms"] },
  es: { label: "Español", suffix: "Es", dateLocale: "es-ES", hreflang: "es-ES", ogLocale: "es_ES", decimalComma: true, required: false, translators: ["alarboulletmarin"], review: ["terms"] },
  pt: { label: "Português", suffix: "Pt", dateLocale: "pt-BR", hreflang: "pt-BR", ogLocale: "pt_BR", decimalComma: true, required: false, translators: ["eudeferraz"] },
} as const;

export type SupportedLanguage = keyof typeof LANGUAGES;
/** For an optional language, shown on /contribute. `translators`: GitHub logins thanked.
 *  `review`: points a native speaker has not checked yet, each one a text at
 *  `contribute:translation.nativeReview.<code>.<point>`; remove it once reviewed. */
export type LanguageRegistry = Readonly<Record<string, { readonly suffix: string; readonly dateLocale: string; readonly decimalComma: boolean; readonly label?: string; readonly translators?: readonly string[]; readonly review?: readonly string[] }>>;
export const DEFAULT_LANGUAGE = "fr";
export const LANGUAGE_CODES = Object.keys(LANGUAGES) as SupportedLanguage[];

export function isSupported<R extends LanguageRegistry = typeof LANGUAGES>(raw: unknown, registry?: R): raw is string & keyof R {
  return typeof raw === "string" && Object.hasOwn(registry ?? LANGUAGES, raw);
}

export function parseLanguage(raw: string | null | undefined): SupportedLanguage;
export function parseLanguage<R extends LanguageRegistry>(raw: string | null | undefined, registry: R): string & keyof R;
export function parseLanguage<R extends LanguageRegistry = typeof LANGUAGES>(raw: string | null | undefined, registry?: R): string & keyof R {
  const primary = raw?.toLowerCase().split("-")[0];
  return (isSupported(primary, registry) ? primary : DEFAULT_LANGUAGE) as string & keyof R;
}

export const COVERAGE_AREAS = ["interface", "sessions", "plans", "glossary", "articles"] as const;
export type CoverageArea = (typeof COVERAGE_AREAS)[number];
/** Whole percentages, rounded down, written by `bun run report:i18n --write` at build time. */
export type Coverage = { overall: number } & Record<CoverageArea, number>;
const COMPLETE: Coverage = { overall: 100, interface: 100, sessions: 100, plans: 100, glossary: 100, articles: 100 };

/** French is the source and English is required: both are complete by definition.
 *  An optional language the report has not measured yet has no figure. */
export function languageCoverage(lang: string): Coverage | undefined {
  return isOptional(lang) ? (measuredCoverage as Partial<Record<string, Coverage>>)[lang] : COMPLETE;
}

export function formatCoverage(value: number, lang: string): string {
  const locale = (LANGUAGES as LanguageRegistry)[lang]?.dateLocale ?? lang;
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(Math.floor(value) / 100);
}

/** Every language but French and English, whose text lives in the data itself. */
export function isOptional(lang: string): boolean {
  return lang !== "fr" && lang !== "en";
}

export function fallbackChain<L extends string>(lang: L): (L | "en" | "fr")[] {
  return lang === "fr" ? ["fr", "en"] : lang === "en" ? ["en", "fr"] : [lang, "en", "fr"];
}

export function localePath(path: string, lang: string): string {
  if (lang === DEFAULT_LANGUAGE) return path;
  // Plain string work: URL would percent-encode accented slugs and change the markup.
  const [bare, ...hash] = path.split("#");
  const [pathname, search = ""] = bare.split("?");
  const params = search.split("&").filter((part) => part && !/^lang(=|$)/.test(part));
  return `${pathname}?${[...params, `lang=${lang}`].join("&")}${hash.length ? `#${hash.join("#")}` : ""}`;
}

export function prerenderPrefix(lang: string): string {
  return lang === DEFAULT_LANGUAGE ? "" : `_${lang}`;
}

/** A bare URL stays bare when the user changes their stored preference. */
export function languageUrl(path: string, lang: string): string | null {
  const url = new URL(path, "https://zoned.run");
  if (!url.searchParams.has("lang")) return null;
  if (lang === DEFAULT_LANGUAGE) url.searchParams.delete("lang");
  else url.searchParams.set("lang", lang);
  return `${url.pathname}${url.search}${url.hash}`;
}
