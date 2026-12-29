import { expect, test } from "bun:test";
import { LANGUAGES, fallbackChain, isSupported, localePath, parseLanguage, prerenderPrefix, languageUrl } from "./languages";

test("registry parses primary subtags and clamps unsupported codes", () => {
  expect(parseLanguage("en-GB")).toBe("en");
  expect(parseLanguage("ja")).toBe("fr");
  expect(parseLanguage(null)).toBe("fr");
  expect(parseLanguage("de-DE")).toBe("de");
  expect(isSupported("ja")).toBe(false);
  expect(isSupported("de")).toBe(true);
});
test("optional languages fall back to English, then French", () => {
  expect(fallbackChain("fr")).toEqual(["fr", "en"]);
  expect(fallbackChain("en")).toEqual(["en", "fr"]);
  expect(fallbackChain("de")).toEqual(["de", "en", "fr"]);
});

test("Spanish uses Spain's locale and the optional-language fallback chain", () => {
  const lang = parseLanguage("es-ES");
  expect(lang).toBe("es");
  expect(LANGUAGES[lang].dateLocale).toBe("es-ES");
  expect(LANGUAGES[lang].decimalComma).toBe(true);
  expect(fallbackChain(lang)).toEqual(["es", "en", "fr"]);
  expect(localePath("/library", lang)).toBe("/library?lang=es");
});
test("Portuguese uses Brazil's locale, and pt-PT reads it too", () => {
  expect(parseLanguage("pt-BR")).toBe("pt");
  expect(parseLanguage("pt-PT")).toBe("pt");
  expect(LANGUAGES.pt.dateLocale).toBe("pt-BR");
  expect(LANGUAGES.pt.decimalComma).toBe(true);
  expect(fallbackChain("pt")).toEqual(["pt", "en", "fr"]);
});
test("paths and prerender prefixes", () => {
  expect(localePath("/x", "fr")).toBe("/x");
  expect(localePath("/x", "en")).toBe("/x?lang=en");
  expect(prerenderPrefix("fr")).toBe("");
  expect(prerenderPrefix("it")).toBe("_it");
  expect(prerenderPrefix("de")).toBe("_de");
  expect(LANGUAGES.de.dateLocale).toBe("de-DE");
  expect(LANGUAGES.de.decimalComma).toBe(true);
});
test("language switches only rewrite URLs already carrying lang", () => {
  expect(languageUrl("/x?foo=1&lang=en#part", "fr")).toBe("/x?foo=1#part");
  expect(languageUrl("/x?lang=fr&foo=1#part", "en")).toBe("/x?lang=en&foo=1#part");
  expect(languageUrl("/x?lang=#part", "it")).toBe("/x?lang=it#part");
  expect(languageUrl("/x?foo=1#part", "en")).toBeNull();
});

test("localePath leaves accented slugs, other parameters and the hash alone", () => {
  expect(localePath("/glossary/entra\u00eenement?a=1#part", "en")).toBe("/glossary/entra\u00eenement?a=1&lang=en#part");
  expect(localePath("/x?language=1&lang=fr", "en")).toBe("/x?language=1&lang=en");
});
test("languageUrl only rewrites a URL that carries lang", () => {
  expect(languageUrl("/x?foo=1#p", "en")).toBeNull();
  expect(languageUrl("/x?lang=en&foo=1#p", "fr")).toBe("/x?foo=1#p");
  expect(languageUrl("/x?foo=1", "fr")).toBeNull();
});
