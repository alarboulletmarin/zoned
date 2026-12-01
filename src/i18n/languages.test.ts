import { expect, test } from "bun:test";
import { LANGUAGES, fallbackChain, isSupported, localePath, parseLanguage, prerenderPrefix, languageUrl } from "./languages";

export const registry = { ...LANGUAGES, it: { ...LANGUAGES.en, label: "Italiano", suffix: "It" } };

test("registry parses primary subtags and clamps unsupported codes", () => {
  expect(parseLanguage("en-GB")).toBe("en");
  expect(parseLanguage("de")).toBe("fr");
  expect(parseLanguage(null)).toBe("fr");
  expect(parseLanguage("it-IT", registry)).toBe("it");
  expect(isSupported("de")).toBe(false);
  expect(isSupported("en")).toBe(true);
});
test("fallback order includes a third language without registering it globally", () => {
  expect(fallbackChain("fr")).toEqual(["fr", "en"]);
  expect(fallbackChain("en")).toEqual(["en", "fr"]);
  expect(fallbackChain("it")).toEqual(["it", "en", "fr"]);
});
test("paths and prerender prefixes", () => {
  expect(localePath("/x", "fr")).toBe("/x");
  expect(localePath("/x", "en")).toBe("/x?lang=en");
  expect(prerenderPrefix("fr")).toBe("");
  expect(prerenderPrefix("it")).toBe("_it");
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
