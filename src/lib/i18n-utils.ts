/** Localized catalogue fields, with nullish fallback (empty strings are intentional). */
import i18n from "@/i18n";
import { useTranslation } from "react-i18next";
import { LANGUAGES, fallbackChain, parseLanguage, type LanguageRegistry, type SupportedLanguage } from "@/i18n/languages";

export function getLanguage(): SupportedLanguage {
  return parseLanguage(i18n.language);
}

export function useLanguage(): SupportedLanguage {
  return parseLanguage(useTranslation().i18n.language);
}

/** Copy registered fields without changing the caller's empty-value policy. */
export function copyLanguages(
  from: object | null | undefined, field: string, to = field,
  accept: (value: unknown) => boolean = (value) => value != null,
): Record<string, unknown> {
  const record = from as Record<string, unknown> | null | undefined;
  return Object.fromEntries(Object.values(LANGUAGES).flatMap(({ suffix }) => {
    const value = record?.[`${field}${suffix}`];
    return accept(value) ? [[`${to}${suffix}`, value]] : [];
  }));
}

/** Extra search values only: retain each index's historical French/English fields. */
export function extraLanguages(obj: object | null | undefined, field: string, registry: LanguageRegistry = LANGUAGES): string[] {
  const record = obj as Record<string, unknown> | null | undefined;
  return Object.entries(registry).flatMap(([code, { suffix }]) => {
    if (code === "fr" || code === "en") return [];
    const value = record?.[`${field}${suffix}`];
    return typeof value === "string" ? [value] : Array.isArray(value) ? value.filter((text): text is string => typeof text === "string") : [];
  });
}

/** The registry parameter lets callers exercise optional language data independently. */
export function pickField(
  obj: object | null | undefined, field: string, lang: string,
  registry: LanguageRegistry = LANGUAGES,
): unknown {
  if (!obj) return undefined;
  const record = obj as Record<string, unknown>;
  for (const code of fallbackChain(lang)) {
    const suffix = registry[code]?.suffix;
    if (suffix === undefined) continue;
    const value = record[`${field}${suffix}`] ?? (code === "fr" ? record[`${field}Fr`] : undefined);
    // A step typed by the runner has an empty English twin: another language
    // must reach the typed text. French and English keep their nullish rule.
    if (value === "" && code !== lang && lang !== "fr" && lang !== "en") continue;
    if (value != null) return value;
  }
  return record[`${field}Fr`];
}

export function pickLang<T extends object, K extends string>(obj: T | null | undefined, field: K, fallback = ""): string {
  return (pickField(obj, field, getLanguage()) as string | undefined) ?? fallback;
}

export function usePickLang() {
  const lang = useLanguage();
  return <T extends object, K extends string>(obj: T | null | undefined, field: K, fallback = ""): string =>
    (pickField(obj, field, lang) as string | undefined) ?? fallback;
}

export function pickLangArray<T = unknown>(obj: object | null | undefined, field: string): T[] {
  const value = pickField(obj, field, getLanguage());
  return Array.isArray(value) ? value : [];
}

export function usePickLangArray() {
  const lang = useLanguage();
  return <T = unknown>(obj: object | null | undefined, field: string): T[] => {
    const value = pickField(obj, field, lang);
    return Array.isArray(value) ? value : [];
  };
}

type LocaleText = { fr: string; en: string } & Partial<Record<SupportedLanguage, string>>;

export function pickLocaleValue(obj: Partial<Record<string, string>> | null | undefined, lang: string, fallback = ""): string {
  for (const code of fallbackChain(lang)) {
    const value = obj?.[code];
    if (value != null) return value;
  }
  return fallback;
}

export function pickLocale(obj: LocaleText | null | undefined, fallback = ""): string {
  return pickLocaleValue(obj, getLanguage(), fallback);
}

export function usePickLocale() {
  const lang = useLanguage();
  return (obj: LocaleText | null | undefined, fallback = ""): string => pickLocaleValue(obj, lang, fallback);
}

export function getDateLocale(): string { return LANGUAGES[getLanguage()].dateLocale; }
export function useDateLocale(): string { return LANGUAGES[useLanguage()].dateLocale; }
export function formatDecimal(value: number | string): string {
  const text = String(value);
  return LANGUAGES[getLanguage()].decimalComma ? text.replace(".", ",") : text;
}

export function formatDate(
  date: Date | string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
  const d = typeof date === "string" ? new Date(date + (date.length === 10 ? "T00:00:00" : "")) : date;
  return d.toLocaleDateString(getDateLocale(), options);
}

export function formatDateShort(date: Date | string): string {
  return formatDate(date, { day: "numeric", month: "short" });
}

export function formatDateMedium(date: Date | string): string {
  return formatDate(date, { day: "numeric", month: "long", year: "numeric" });
}

export function formatWeekday(date: Date | string): string {
  return formatDate(date, { weekday: "long" });
}

export function getDateInputLang(): string {
  return getLanguage();
}

/**
 * Text the app or the runner rewrites no longer matches its optional
 * translations: drop them, at every depth, so the fallback shows the new text.
 */
export function dropOptionalLanguages<T>(value: T, registry: LanguageRegistry = LANGUAGES): T {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => dropOptionalLanguages(item, registry)) as T;
  const record = value as Record<string, unknown>;
  const suffixes = Object.entries(registry).filter(([code]) => code !== "fr" && code !== "en").map(([, { suffix }]) => suffix);
  return Object.fromEntries(Object.entries(record)
    .filter(([key]) => !suffixes.some((suffix) => key.endsWith(suffix) && Object.hasOwn(record, key.slice(0, -suffix.length))))
    .map(([key, child]) => [key, dropOptionalLanguages(child, registry)])) as T;
}

/** A name typed by the runner is the same in every language. */
export function everyLanguage(field: string, value: string): Record<string, string> {
  return Object.fromEntries(Object.values(LANGUAGES).map(({ suffix }) => [`${field}${suffix}`, value]));
}
