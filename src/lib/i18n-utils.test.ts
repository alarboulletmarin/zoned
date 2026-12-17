import { expect, mock, test } from "bun:test";
mock.module("@/i18n", () => ({ default: { language: "fr" } }));
import { pickField, pickLocaleValue, pickLang, pickLangArray, pickLocale, getDateLocale, formatDecimal } from "./i18n-utils";
import { LANGUAGES } from "../i18n/languages";
const registry = { ...LANGUAGES, it: { ...LANGUAGES.en, suffix: "It" } };

test("field fallback for French, English and an optional third language", () => {
  const obj = { name: "Fr", nameEn: "En", nameIt: "It" };
  expect(pickField(obj, "name", "it", registry)).toBe("It");
  expect(pickField({ name: "Fr", nameEn: "En" }, "name", "it", registry)).toBe("En");
  expect(pickField({ name: "Fr" }, "name", "it", registry)).toBe("Fr");
  expect(pickField({ nameFr: "Fr" }, "name", "en")).toBe("Fr");
  expect(pickField({ nameFr: "Fr", nameEn: "En" }, "name", "fr")).toBe("Fr");
  expect(pickField({ nameEn: "En" }, "name", "fr")).toBe("En");
  expect(pickField({ nameIt: "", nameEn: "En" }, "name", "it", registry)).toBe("");
  expect(pickField({ nameIt: null, nameEn: "En" }, "name", "it", registry)).toBe("En");
});
test("locale and array pickers preserve intentional empty values", () => {
  expect(pickLocaleValue({ it: "", en: "En", fr: "Fr" }, "it")).toBe("");
  expect(pickLocaleValue({ en: "En", fr: "Fr" }, "it")).toBe("En");
  expect(pickLocaleValue(null, "it", "fallback")).toBe("fallback");
  expect(pickField({ tipsIt: [], tipsEn: ["En"] }, "tips", "it", registry)).toEqual([]);
  expect(pickLang(null, "name", "fallback")).toBe("fallback");
  expect(pickLang({ name: "" }, "name", "fallback")).toBe("");
  expect(pickLangArray({ tips: ["Fr"] }, "tips")).toEqual(["Fr"]);
  expect(pickLangArray({ tips: null }, "tips")).toEqual([]);
  expect(pickLocale({ fr: "Fr", en: "En" })).toBe("Fr");
  expect(getDateLocale()).toBe("fr-FR");
  expect(formatDecimal(1.5)).toBe("1,5");
});

test("decimal displays preserve precision and respect explicit languages", () => {
  for (const lang of ["fr", "de", "it", "de-DE"]) {
    expect(formatDecimal(48.3, lang)).toBe("48,3");
    expect(formatDecimal("4.20", lang)).toBe("4,20");
    expect(formatDecimal(-45.5, lang)).toBe("-45,5");
    expect(formatDecimal(0, lang)).toBe("0");
  }
  expect(formatDecimal("4.20", "en-US")).toBe("4.20");
  expect(formatDecimal(45.5, "en")).toBe("45.5");
});
