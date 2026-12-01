/** Shared by the runtime and build scripts: no browser or i18next dependency. */
export const LANGUAGES = {
  fr: { label: "Français", suffix: "", dateLocale: "fr-FR", hreflang: "fr-FR", ogLocale: "fr_FR", decimalComma: true, required: true },
  en: { label: "English", suffix: "En", dateLocale: "en-GB", hreflang: "en-US", ogLocale: "en_US", decimalComma: false, required: true },
} as const;

export type SupportedLanguage = keyof typeof LANGUAGES;
export type LanguageRegistry = Readonly<Record<string, { readonly suffix: string; readonly dateLocale: string; readonly decimalComma: boolean }>>;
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
