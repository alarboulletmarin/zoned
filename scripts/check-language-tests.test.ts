import { expect, test } from "bun:test";
import { languageTestLines } from "./check-language-tests";

test("catches each binary language selector and reports its line", () => {
  const selectors = [
    "useIsEnglish()", "isEnglish()", "const isEn = true", "const english = true",
    '"en-GB"', '"fr-FR"', '"en-US"', 'language.startsWith("en")',
    'lang === "en"', 'lang === "fr"', 'f.locale === "en-GB"',
    "lang === 'en'", "language.startsWith('en')",
  ];
  for (const selector of selectors) expect(languageTestLines(`const ok = 1;\n${selector}\n`)).toEqual([2]);
});

test("accepts registry lookups and ordinary code", () => {
  expect(languageTestLines([
    "const lang = useLanguage();", 'pickLang(workout, "name")',
    "LANGUAGES[lang].dateLocale", 'value === "enabled"',
    'path.startsWith("entry")', 'const englishExample = "example";',
  ].join("\n"))).toEqual([]);
});

test("negated, loose, reversed and French tests are caught too", () => {
  for (const line of ['lang !== "fr" ? a : b', 'lang == "en" ? a : b', "'en' === lang", 'lang.startsWith("fr")', "lang != 'en'"]) {
    expect(languageTestLines(line)).toEqual([1]);
  }
});
