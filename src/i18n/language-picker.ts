import { LANGUAGES, isSupported, type LanguageRegistry } from "./languages";

export const LANGUAGE_MENU_THRESHOLD = 6;

export function needsLanguageList(registry: LanguageRegistry = LANGUAGES): boolean {
  return Object.keys(registry).length > LANGUAGE_MENU_THRESHOLD;
}

/** Browser preferences are supplied at menu opening, never during hydration. */
export function languageMenu(current: string, browser: readonly string[], registry: LanguageRegistry = LANGUAGES) {
  const codes = Object.keys(registry);
  if (!needsLanguageList(registry)) return { codes, browserCodes: [] as string[] };
  const browserCodes = [...new Set(browser.map((raw) => raw.toLowerCase().split("-")[0]))]
    .filter((code) => code !== current && isSupported(code, registry)).slice(0, 3);
  return { codes: [current, ...browserCodes].filter((code) => isSupported(code, registry)), browserCodes };
}

const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function languageList(locale: string, current: string, query = "", registry: LanguageRegistry = LANGUAGES) {
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const collator = new Intl.Collator(locale);
  const search = normalize(query.trim());
  return Object.keys(registry).map((code) => ({
    code,
    label: registry[code].label ?? code,
    translated: names.of(code) ?? code,
  })).filter(({ label, translated }) => normalize(label).includes(search) || normalize(translated).includes(search))
    .sort((a, b) => a.code === current ? -1 : b.code === current ? 1 : collator.compare(a.label, b.label));
}
