/** Localized catalogue fields, with nullish fallback (empty strings are intentional). */
import i18n from "@/i18n";
import { isCustomWorkoutId } from "@/lib/customWorkout";
import { useTranslation } from "react-i18next";
import { LANGUAGES, fallbackChain, isOptional, parseLanguage, type LanguageRegistry, type SupportedLanguage } from "@/i18n/languages";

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

/** The value and the language it was found in; `from` is undefined when nothing was. */
export function pickFieldFrom(
  obj: object | null | undefined, field: string, lang: string,
  registry: LanguageRegistry = LANGUAGES,
): { value: unknown; from: string | undefined } {
  if (!obj) return { value: undefined, from: undefined };
  const record = obj as Record<string, unknown>;
  // A runner may only write one translation. Empty catalogue fields remain intentional.
  const customText = (field === "name" || field === "description") && typeof record.id === "string" && isCustomWorkoutId(record.id);
  const chain = fallbackChain(lang);
  const languages = customText ? new Set([...chain, ...Object.keys(registry)]) : chain;
  for (const code of languages) {
    const suffix = registry[code]?.suffix;
    if (suffix === undefined) continue;
    const value = record[`${field}${suffix}`] ?? (code === "fr" ? record[`${field}Fr`] : undefined);
    if (value != null && (!customText || value !== "")) return { value, from: code };
  }
  if (customText) return { value: "", from: undefined };
  const value = record[`${field}Fr`];
  return { value, from: value == null ? undefined : "fr" };
}

/** The language a text fell back to in an optional language, for a `lang`
 *  attribute: undefined in French, English, or when the text is translated. */
export function fallbackLangOf(obj: object | null | undefined, field: string, lang: string): string | undefined {
  if (!isOptional(lang)) return undefined;
  const { from } = pickFieldFrom(obj, field, lang);
  return from && from !== lang ? from : undefined;
}

/** The registry parameter lets callers exercise optional language data independently. */
export function pickField(
  obj: object | null | undefined, field: string, lang: string,
  registry: LanguageRegistry = LANGUAGES,
): unknown {
  return pickFieldFrom(obj, field, lang, registry).value;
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

export function pickLocaleFrom(obj: Partial<Record<string, string>> | null | undefined, lang: string): { value: string | undefined; from: string | undefined } {
  for (const code of fallbackChain(lang)) {
    const value = obj?.[code];
    if (value != null) return { value, from: code };
  }
  return { value: undefined, from: undefined };
}

export function pickLocaleValue(obj: Partial<Record<string, string>> | null | undefined, lang: string, fallback = ""): string {
  return pickLocaleFrom(obj, lang).value ?? fallback;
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
export function formatDecimal(value: number | string, lang: string = getLanguage()): string {
  const text = String(value);
  return LANGUAGES[parseLanguage(lang)].decimalComma ? text.replace(".", ",") : text;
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

/** `{ labelEs: text }` for a Spanish reader: a stored text only their language bundle can give. */
export function inReaderLanguage<F extends string>(field: F, text: string): Record<`${F}${string}`, string> {
  return { [`${field}${LANGUAGES[getLanguage()].suffix}`]: text } as Record<`${F}${string}`, string>;
}

export function everyLanguage(field: string, value: string): Record<string, string> {
  return Object.fromEntries(Object.values(LANGUAGES).map(({ suffix }) => [`${field}${suffix}`, value]));
}
