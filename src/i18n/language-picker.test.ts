import { expect, test } from "bun:test";
import { LANGUAGES, type LanguageRegistry } from "./languages";
import { languageMenu, languageList, needsLanguageList } from "./language-picker";

export const pickerRegistry: LanguageRegistry = {
  ...LANGUAGES,
  de: { ...LANGUAGES.en, label: "Deutsch" },
  es: { ...LANGUAGES.en, label: "Español" },
  pt: { ...LANGUAGES.en, label: "Português (Brasil)" },
  nl: { ...LANGUAGES.en, label: "Nederlands" },
  ja: { ...LANGUAGES.en, label: "日本語" },
  ar: { ...LANGUAGES.en, label: "العربية" },
  ca: { ...LANGUAGES.en, label: "Català" },
  da: { ...LANGUAGES.en, label: "Dansk" },
  pl: { ...LANGUAGES.en, label: "Polski" },
  fi: { ...LANGUAGES.en, label: "Suomi" },
  sv: { ...LANGUAGES.en, label: "Svenska" },
  tr: { ...LANGUAGES.en, label: "Türkçe" },
};

for (const size of [3, 6, 7, 15]) {
  test(`${size} languages use the shared threshold and preserve every list entry`, () => {
    const registry = Object.fromEntries(Object.entries(pickerRegistry).slice(0, size));
    expect(needsLanguageList(registry)).toBe(size > 6);
    expect(languageList("fr", "fr", "", registry)).toHaveLength(size);
    const menu = languageMenu("fr", ["de-CH", "en-GB"], registry);
    expect(menu.codes).toEqual(size > 6 ? ["fr", "de", "en"] : Object.keys(registry));
    expect(menu.browserCodes).toEqual(size > 6 ? ["de", "en"] : []);
  });
}

test("browser preferences ignore missing codes, current language and repeated subtags, and stop at three", () => {
  expect(languageMenu("fr", [], pickerRegistry).codes).toEqual(["fr"]);
  expect(languageMenu("fr", ["xx", "fr-FR"], pickerRegistry).browserCodes).toEqual([]);
  expect(languageMenu("fr", ["fr", "de-CH", "de-DE", "EN-gb", "it", "ja"], pickerRegistry).browserCodes).toEqual(["de", "en", "it"]);
});

test("search matches native and translated names regardless of accents or case", () => {
  for (const query of ["alle", "Deu", "deutsch", "ALLEMAND"]) {
    expect(languageList("fr", "fr", query, pickerRegistry).map(({ code }) => code)).toEqual(["de"]);
  }
  expect(languageList("fr", "fr", "portugues", pickerRegistry)[0]?.code).toBe("pt");
  expect(languageList("fr", "fr", "ARABE", pickerRegistry)[0]?.code).toBe("ar");
  expect(languageList("fr", "fr", "日本", pickerRegistry)[0]?.code).toBe("ja");
  expect(languageList("fr", "fr", "zzzz", pickerRegistry)).toEqual([]);
  expect(languageList("fr", "fr", "   ", pickerRegistry)).toHaveLength(15);
  expect(languageList("fr", "de", "german", pickerRegistry)[0]?.code).toBeUndefined();
  expect(languageList("en", "en", "german", pickerRegistry)[0]?.code).toBe("de");
});

test("current language leads the native alphabetical order", () => {
  const list = languageList("fr", "it", "", pickerRegistry);
  expect(list[0].code).toBe("it");
  const labels = list.slice(1).map(({ label }) => label);
  expect(labels).toEqual([...labels].sort(new Intl.Collator("fr").compare));
});
